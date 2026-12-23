const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireRole } = require('../middleware/auth');
const config = require('../config/env');
const authService = require('../services/authService');
const wisataService = require('../services/wisataService');
const umkmService = require('../services/umkmService');
const paketService = require('../services/paketService');
const guideService = require('../services/guideService');
const bookingService = require('../services/bookingService');
const xenditService = require('../services/xenditService');
const { pingDatabase, query } = require('../db/pool');

const router = express.Router();

function setSessionCookie(res, sid) {
  res.setHeader(
    'Set-Cookie',
    `th_session=${encodeURIComponent(sid)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
  );
}

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const dbOk = await pingDatabase();
    res.json({ status: dbOk ? 'ok' : 'degraded', database: 'mysql', stack: 'vue3-express5-mysql' });
  })
);

router.get(
  '/meta',
  asyncHandler(async (_req, res) => {
    const [kabRows, umkmCount, paketCount, guideCount] = await Promise.all([
      query(`
        SELECT kabupaten, COUNT(*) AS total
        FROM destinasi_wisata
        GROUP BY kabupaten
        ORDER BY FIELD(kabupaten, 'Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo')
      `),
      query("SELECT COUNT(*) AS total FROM umkm WHERE status_mitra = 'verified'"),
      query('SELECT COUNT(*) AS total FROM paket_wisata'),
      query('SELECT COUNT(*) AS total FROM tour_guide')
    ]);

    const kabupaten = kabRows.map((r) => ({
      nama: r.kabupaten,
      totalDestinasi: Number(r.total)
    }));

    res.json({
      totalDestinasi: kabupaten.reduce((acc, k) => acc + k.totalDestinasi, 0),
      totalUmkm: Number(umkmCount[0]?.total || 0),
      totalKoridor: Number(paketCount[0]?.total || 0),
      totalGuide: Number(guideCount[0]?.total || 0),
      kabupaten
    });
  })
);

router.get('/auth/config', (_req, res) => {
  res.json({
    googleEnabled: Boolean(config.googleClientId),
    googleClientId: config.googleClientId
  });
});

router.get(
  '/auth/me',
  asyncHandler(async (req, res) => {
    if (!req.user) {
      return res.json({ authenticated: false, user: null, bookings: [] });
    }
    const bookings = await bookingService.listBookings({ wisatawanId: req.user.id });
    res.json({ authenticated: true, user: req.user, bookings });
  })
);

router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const { user, sid } = await authService.login(req.body);
    setSessionCookie(res, sid);
    res.json({ message: 'Berhasil masuk.', user });
  })
);

router.post(
  '/auth/register',
  asyncHandler(async (req, res) => {
    const { user, sid } = await authService.register(req.body);
    setSessionCookie(res, sid);
    res.status(201).json({ message: 'Akun berhasil dibuat.', user });
  })
);

router.post(
  '/auth/google',
  asyncHandler(async (req, res) => {
    const { user, sid, isNewUser } = await authService.loginWithGoogle(req.body);
    setSessionCookie(res, sid);
    res.status(isNewUser ? 201 : 200).json({
      message: isNewUser ? 'Akun Google berhasil terdaftar dan masuk.' : 'Berhasil masuk dengan Google.',
      user,
      isNewUser
    });
  })
);

router.post(
  '/auth/logout',
  asyncHandler(async (req, res) => {
    await authService.destroySession(req.sessionId);
    res.setHeader('Set-Cookie', 'th_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    res.json({ message: 'Anda telah keluar.' });
  })
);

router.patch(
  '/auth/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await authService.updateProfile(req.user.id, req.body);
    res.json({ message: 'Profil akun berhasil diperbarui.', user });
  })
);

router.patch(
  '/auth/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    await authService.changePassword(req.user.id, req.body, req.sessionId);
    res.json({ message: 'Kata sandi berhasil diperbarui.' });
  })
);

router.get(
  '/wisata',
  asyncHandler(async (req, res) => {
    const data = await wisataService.getAllWisata(req.query);
    res.json(data);
  })
);

router.get(
  '/wisata/:id',
  asyncHandler(async (req, res) => {
    const data = await wisataService.getWisataByKode(req.params.id);
    res.json(data);
  })
);

router.get(
  '/umkm',
  asyncHandler(async (req, res) => {
    const data = await umkmService.listUmkm(req.query);
    res.json(data);
  })
);

router.get(
  '/umkm/:id',
  asyncHandler(async (req, res) => {
    const data = await umkmService.getUmkmDetail(req.params.id);
    res.json(data);
  })
);

router.post(
  '/umkm',
  asyncHandler(async (req, res) => {
    const created = await umkmService.registerUmkm(req.body, req.user);
    res.status(201).json({
      message:
        'Pendaftaran mitra UMKM berhasil dikirim! Profil gerai menunggu persetujuan Admin sebelum tayang di katalog & peta.',
      data: created
    });
  })
);

router.get(
  '/mitra/overview',
  requireRole('Mitra UMKM', 'Admin'),
  asyncHandler(async (req, res) => {
    const [myUmkm, allBookings] = await Promise.all([
      umkmService.listUmkmByOwner(req.user.id),
      bookingService.listBookings()
    ]);

    const kabSet = new Set(myUmkm.map((u) => u.kabupaten));
    const relatedBookings = allBookings
      .filter((b) => kabSet.has(b.kabupaten) && b.statusPembayaran === 'paid')
      .map((b) => ({
        bookingId: b.bookingId,
        kodeKupon: b.kodeKupon,
        namaPaket: b.namaPaket,
        kabupaten: b.kabupaten,
        tanggalKunjungan: b.tanggalKunjungan,
        jumlahOrang: b.jumlahOrang,
        status: b.status,
        statusKupon: b.statusKupon || 'aktif',
        ditukarUmkm: b.ditukarUmkm || null,
        ditukarPada: b.ditukarPada || null
      }));

    res.json({
      stats: {
        totalGerai: myUmkm.length,
        verifiedGerai: myUmkm.filter((u) => u.status === 'verified').length,
        pendingGerai: myUmkm.filter((u) => u.status === 'pending').length,
        rejectedGerai: myUmkm.filter((u) => u.status === 'rejected').length,
        avgDiskon:
          myUmkm.length > 0
            ? Math.round(myUmkm.reduce((acc, u) => acc + Number(u.diskonPersen || 15), 0) / myUmkm.length)
            : 0,
        relatedBookingsCount: relatedBookings.length
      },
      umkm: myUmkm,
      relatedBookings: relatedBookings.slice(0, 8)
    });
  })
);

router.patch(
  '/mitra/umkm/:id',
  requireRole('Mitra UMKM', 'Admin'),
  asyncHandler(async (req, res) => {
    const updated = await umkmService.updateUmkmByOwner(req.params.id, req.body, req.user);
    res.json({ message: 'Profil gerai UMKM berhasil diperbarui.', data: updated });
  })
);

router.get(
  '/paket',
  asyncHandler(async (req, res) => {
    const data = await paketService.listPaket(req.query);
    res.json(data);
  })
);

router.get(
  '/paket/:id',
  asyncHandler(async (req, res) => {
    const data = await paketService.getPaketByKode(req.params.id);
    res.json(data);
  })
);

router.get(
  '/koridor',
  asyncHandler(async (req, res) => {
    const data = await paketService.listPaket(req.query);
    res.json(data);
  })
);

router.get(
  '/guides',
  asyncHandler(async (req, res) => {
    const data = await guideService.listGuides(req.query);
    res.json(data);
  })
);

router.get(
  '/bookings/track',
  asyncHandler(async (req, res) => {
    const code = req.query.code || req.query.kode || '';
    const record = await bookingService.findBookingByCode(code);
    res.json({ data: record });
  })
);

router.post(
  '/bookings/:code/redeem',
  requireRole('Mitra UMKM', 'Admin'),
  asyncHandler(async (req, res) => {
    const updated = await bookingService.redeemVoucher(
      req.params.code,
      { umkmKode: req.body?.umkmId || req.body?.umkmKode },
      req.user
    );
    res.json({
      message: 'Voucher berhasil ditukarkan (1× pakai). Kode ini sekarang sudah nonaktif dan tidak dapat digunakan lagi.',
      data: updated
    });
  })
);

router.get('/payments/config', (_req, res) => {
  const configured = xenditService.isXenditConfigured();
  res.json({
    xenditEnabled: configured,
    mode: !configured ? 'unconfigured' : xenditService.isXenditTestMode() ? 'sandbox' : 'live',
    method: 'QRIS'
  });
});

router.post(
  '/payments/xendit/webhook',
  asyncHandler(async (req, res) => {
    const token = req.headers['x-callback-token'];
    if (!xenditService.verifyCallbackToken(token)) {
      return res.status(401).json({ message: 'Callback token Xendit tidak valid.' });
    }
    const result = await bookingService.handleXenditWebhook(req.body || {});
    res.json({ received: true, ...result });
  })
);

router.post(
  '/bookings',
  requireAuth,
  asyncHandler(async (req, res) => {
    const record = await bookingService.createBooking(req.body, req.user);
    res.status(201).json({
      message: 'Tagihan QRIS Xendit dibuat. Selesaikan pembayaran untuk menerbitkan Travel Pass & E-Kupon.',
      data: record
    });
  })
);

router.post(
  '/bookings/:code/payment/sync',
  requireAuth,
  asyncHandler(async (req, res) => {
    const updated = await bookingService.syncBookingPayment(req.params.code, req.user);
    const paid = updated.statusPembayaran === 'paid';
    res.json({
      message: paid
        ? 'Pembayaran QRIS terkonfirmasi! Travel Pass & E-Kupon resmi diterbitkan.'
        : 'Pembayaran belum diterima. Silakan selesaikan scan QRIS.',
      data: updated
    });
  })
);

router.post(
  '/bookings/:code/payment/simulate',
  requireAuth,
  asyncHandler(async (req, res) => {
    const updated = await bookingService.simulateBookingPayment(req.params.code, req.user);
    res.json({
      message: 'Pembayaran Sandbox Xendit berhasil! Travel Pass & E-Kupon resmi diterbitkan.',
      data: updated
    });
  })
);

router.get(
  '/admin/overview',
  requireRole('Admin'),
  asyncHandler(async (_req, res) => {
    const [wisata, umkm, bookings, paket] = await Promise.all([
      wisataService.getAllWisata(),
      umkmService.listUmkm({ includePending: true }),
      bookingService.listBookings(),
      paketService.listPaket()
    ]);

    const kabupatenMap = {};
    for (const w of wisata) {
      kabupatenMap[w.kabupaten] = (kabupatenMap[w.kabupaten] || 0) + 1;
    }

    res.json({
      stats: {
        totalWisata: wisata.length,
        totalUmkm: umkm.length,
        verifiedUmkm: umkm.filter((u) => u.status === 'verified').length,
        pendingUmkm: umkm.filter((u) => u.status === 'pending').length,
        rejectedUmkm: umkm.filter((u) => u.status === 'rejected').length,
        totalBookings: bookings.length,
        totalPaket: paket.length,
        byKabupaten: kabupatenMap
      },
      umkm,
      bookings
    });
  })
);

router.patch(
  '/admin/umkm/:id/status',
  requireRole('Admin'),
  asyncHandler(async (req, res) => {
    const updated = await umkmService.updateUmkmStatus(req.params.id, req.body.status);
    res.json({ message: 'Status verifikasi UMKM diperbarui.', data: updated });
  })
);

router.patch(
  '/admin/bookings/:id/status',
  requireRole('Admin'),
  asyncHandler(async (req, res) => {
    const updated = await bookingService.updateBookingStatus(req.params.id, req.body.status);
    res.json({ message: 'Status reservasi diperbarui.', data: updated });
  })
);

router.get(
  '/admin/users',
  requireRole('Admin'),
  asyncHandler(async (req, res) => {
    const users = await authService.listUsers(req.query);
    res.json(users);
  })
);

router.patch(
  '/admin/users/:id/role',
  requireRole('Admin'),
  asyncHandler(async (req, res) => {
    const updated = await authService.updateUserRole(req.params.id, req.body?.role || req.body?.peran, req.user.id);
    res.json({ message: 'Peran akun berhasil diperbarui.', data: updated });
  })
);

router.delete(
  '/admin/users/:id',
  requireRole('Admin'),
  asyncHandler(async (req, res) => {
    const deleted = await authService.deleteUser(req.params.id, req.user.id);
    res.json({ message: `Akun "${deleted.nama}" berhasil dihapus.`, data: deleted });
  })
);

module.exports = router;
