const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireRole } = require('../middleware/auth');
const authService = require('../services/authService');
const wisataService = require('../services/wisataService');
const umkmService = require('../services/umkmService');
const paketService = require('../services/paketService');
const guideService = require('../services/guideService');
const bookingService = require('../services/bookingService');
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
    res.json({ status: dbOk ? 'ok' : 'degraded', database: 'mysql-laragon', stack: 'vue3-express5-mysql' });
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

// --- AUTH ROUTES ---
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

router.post('/auth/logout', (req, res) => {
  authService.destroySession(req.sessionId);
  res.setHeader('Set-Cookie', 'th_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ message: 'Anda telah keluar.' });
});

// --- PUBLIC CATALOG & CORRIDOR ROUTES ---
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

router.post(
  '/umkm',
  asyncHandler(async (req, res) => {
    const created = await umkmService.registerUmkm(req.body, req.user);
    res.status(201).json({
      message: 'Pendaftaran mitra UMKM berhasil disimpan ke database! Profil gerai langsung tayang di katalog & peta.',
      data: created
    });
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

router.post(
  '/bookings',
  asyncHandler(async (req, res) => {
    const record = await bookingService.createBooking(req.body, req.user);
    res.status(201).json({
      message: 'Reservasi dan e-kupon diskon berhasil diterbitkan.',
      data: record
    });
  })
);

// --- ADMIN OPERATIONAL ROUTES ---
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

module.exports = router;
