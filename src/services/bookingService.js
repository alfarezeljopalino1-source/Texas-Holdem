const { query, withTransaction } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');
const { formatWaNumber, toDateOnly } = require('../utils/helpers');
const xenditService = require('./xenditService');

function formatDateTime(value) {
  if (!value) return null;
  if (typeof value === 'string') return value.slice(0, 16).replace('T', ' ');
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    const hh = String(value.getHours()).padStart(2, '0');
    const mm = String(value.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d} ${hh}:${mm}`;
  }
  return String(value).slice(0, 16);
}

function toIsoString(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function mapBookingRow(row, { includeQr = false } = {}) {
  const statusPembayaran = row.status_pembayaran || (row.kode_kupon ? 'paid' : 'unpaid');
  return {
    bookingId: row.kode_booking,
    dbId: row.booking_id,
    userId: row.wisatawan_id,
    kodeKupon: statusPembayaran === 'paid' ? row.kode_kupon : null,
    namaPemesan: row.nama_pemesan,
    noWa: row.no_wa_pemesan,
    tanggalKunjungan: toDateOnly(row.tanggal_kunjungan),
    jumlahOrang: Number(row.jumlah_orang),
    paketId: row.kode_paket,
    namaPaket: row.nama_paket,
    koridor: row.koridor || '',
    kabupaten: row.kabupaten || 'Yogyakarta',
    durasi: row.durasi || 'Fullday',
    diskonLabel: row.diskon_label || 'Diskon hingga 20% UMKM Ring-1',
    estimasiMakan: Number(row.estimasi_makan || 45000),
    rataDiskonPersen: Number(row.rata_diskon_persen || 15),
    wisataUtama: row.nama_wisata,
    hargaSatuan: Number(row.harga_paket),
    includeGuide: Boolean(row.termasuk_guide),
    guideFee: Number(row.biaya_guide || 0),
    totalEstimasi: Number(row.total_bayar),
    status: row.status_booking,
    statusPembayaran,
    payment: {
      provider: 'xendit_qris',
      status: statusPembayaran,
      qrId: row.xendit_qr_id || null,
      referenceId: row.xendit_reference_id || row.kode_booking,
      qrString: includeQr && statusPembayaran === 'unpaid' ? row.xendit_qr_string || null : null,
      expiresAt: toIsoString(row.xendit_expires_at),
      paidAt: formatDateTime(row.dibayar_pada),
      isTestMode: xenditService.isXenditTestMode()
    },
    statusKupon: statusPembayaran === 'paid' ? row.status_kupon || 'aktif' : 'terkunci',
    ditukarUmkm: row.ditukar_umkm_nama
      ? { id: row.ditukar_umkm_kode || '', nama: row.ditukar_umkm_nama }
      : null,
    ditukarWisata: row.ditukar_wisata_nama
      ? { id: row.ditukar_wisata_kode || '', nama: row.ditukar_wisata_nama }
      : null,
    ditukarPada: formatDateTime(row.ditukar_pada),
    catatan: row.catatan_khusus || '-',
    guide: row.guide_nama
      ? { nama: row.guide_nama, noWa: row.guide_wa, koridor: row.koridor || '', tarifPerSesi: Number(row.guide_tarif || 0) }
      : null,
    fasilitasKupon: row.fasilitas || [],
    stops: row.stops || [],
    eligibleUmkm: row.eligibleUmkm || [],
    createdAt: row.dibuat_pada
  };
}

async function hydrateBookingRows(rows, options = {}) {
  if (rows.length === 0) return [];

  const [fasRows, stopRows, stopUmkmRows] = await Promise.all([
    query('SELECT paket_id, deskripsi FROM paket_fasilitas ORDER BY paket_id ASC, urutan ASC'),
    query(`
      SELECT prs.paket_id, prs.destinasi_id, prs.urutan, prs.waktu_slot, prs.jam_label, dw.kode_wisata, dw.nama_wisata
      FROM paket_rute_stop prs
      JOIN destinasi_wisata dw ON prs.destinasi_id = dw.destinasi_id
      ORDER BY prs.paket_id ASC, prs.urutan ASC
    `),
    query(`
      SELECT wus.destinasi_id, wus.jarak_meter, u.kode_umkm, u.nama_usaha, u.jenis_usaha, u.diskon_persen
      FROM wisata_umkm_sekitar wus
      JOIN umkm u ON wus.umkm_id = u.umkm_id
      WHERE u.status_mitra = 'verified'
      ORDER BY wus.destinasi_id ASC, wus.jarak_meter ASC
    `)
  ]);

  const umkmByDest = new Map();
  for (const r of stopUmkmRows) {
    if (!umkmByDest.has(r.destinasi_id)) umkmByDest.set(r.destinasi_id, []);
    umkmByDest.get(r.destinasi_id).push({
      id: r.kode_umkm,
      nama: r.nama_usaha,
      kategori: r.jenis_usaha,
      diskonPersen: Number(r.diskon_persen || 15),
      diskonKupon: `${r.diskon_persen || 15}%`,
      jarakMeter: Number(r.jarak_meter || 400)
    });
  }

  const fasMap = new Map();
  for (const r of fasRows) {
    if (!fasMap.has(r.paket_id)) fasMap.set(r.paket_id, []);
    fasMap.get(r.paket_id).push(r.deskripsi);
  }
  const stopMap = new Map();
  const eligibleMap = new Map();
  const eligibleSeen = new Map();
  for (const r of stopRows) {
    if (!stopMap.has(r.paket_id)) stopMap.set(r.paket_id, []);
    if (!eligibleMap.has(r.paket_id)) {
      eligibleMap.set(r.paket_id, []);
      eligibleSeen.set(r.paket_id, new Set());
    }
    const list = umkmByDest.get(r.destinasi_id) || [];
    stopMap.get(r.paket_id).push({
      urutan: Number(r.urutan),
      waktuSlot: r.waktu_slot,
      jamLabel: r.jam_label,
      wisataId: r.kode_wisata,
      namaWisata: r.nama_wisata,
      umkmList: list
    });
    const seen = eligibleSeen.get(r.paket_id);
    for (const u of list) {
      if (!seen.has(u.id)) {
        seen.add(u.id);
        eligibleMap.get(r.paket_id).push({ ...u, wisataId: r.kode_wisata, namaWisata: r.nama_wisata });
      }
    }
  }

  return rows.map((r) =>
    mapBookingRow(
      {
        ...r,
        fasilitas: fasMap.get(r.paket_id) || [],
        stops: stopMap.get(r.paket_id) || [],
        eligibleUmkm: eligibleMap.get(r.paket_id) || []
      },
      options
    )
  );
}

const BOOKING_SELECT_BASE = `
  SELECT bp.*, pw.kode_paket, pw.nama_paket, pw.koridor, pw.kabupaten, pw.durasi,
         pw.diskon_label, pw.estimasi_makan, pw.rata_diskon_persen, pw.harga_paket,
         pw.kupon_prefix, dw.nama_wisata,
         tg.nama AS guide_nama, tg.no_wa AS guide_wa, tg.tarif_per_sesi AS guide_tarif,
         du.kode_umkm AS ditukar_umkm_kode, du.nama_usaha AS ditukar_umkm_nama,
         dw2.kode_wisata AS ditukar_wisata_kode, dw2.nama_wisata AS ditukar_wisata_nama
  FROM booking_paket bp
  JOIN paket_wisata pw ON bp.paket_id = pw.paket_id
  JOIN destinasi_wisata dw ON pw.destinasi_id = dw.destinasi_id
  LEFT JOIN tour_guide tg ON bp.guide_id = tg.guide_id
  LEFT JOIN umkm du ON bp.ditukar_umkm_id = du.umkm_id
  LEFT JOIN destinasi_wisata dw2 ON bp.ditukar_wisata_id = dw2.destinasi_id
`;

function canManageBooking(bookingRow, sessionUser) {
  if (!sessionUser) return false;
  const isAdmin = sessionUser.role === 'Admin' || sessionUser.peran === 'Admin';
  if (isAdmin) return true;
  return bookingRow.wisatawan_id && Number(bookingRow.wisatawan_id) === Number(sessionUser.id);
}

async function listBookings({ wisatawanId = null } = {}) {
  const whereClause = wisatawanId ? 'WHERE bp.wisatawan_id = ?' : '';
  const params = wisatawanId ? [wisatawanId] : [];

  const rows = await query(
    `${BOOKING_SELECT_BASE}
     ${whereClause}
     ORDER BY bp.dibuat_pada DESC, bp.booking_id DESC`,
    params
  );

  return hydrateBookingRows(rows, { includeQr: Boolean(wisatawanId) });
}

async function findBookingByCode(code) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 5) {
    throw new AppError(400, 'Masukkan kode reservasi (RES-...) atau kode E-Kupon (TH-YOG-...) yang valid.');
  }

  const rows = await query(
    `${BOOKING_SELECT_BASE}
     WHERE UPPER(bp.kode_booking) = ? OR UPPER(bp.kode_kupon) = ?
     LIMIT 1`,
    [cleanCode, cleanCode]
  );

  if (!rows[0]) {
    throw new AppError(404, 'Reservasi atau kode E-Kupon tidak ditemukan.');
  }

  const hydrated = await hydrateBookingRows(rows, { includeQr: false });
  return hydrated[0];
}

function generateCouponCode(kuponPrefix) {
  const prefixClean = String(kuponPrefix || 'COR').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4) || 'COR';
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `TH-YOG-${prefixClean}-${randomDigits}`;
}

async function markBookingPaid(bookingId) {
  await withTransaction(async (conn) => {
    const [rows] = await conn.execute(
      `SELECT bp.booking_id, bp.status_pembayaran, bp.kode_kupon, pw.kupon_prefix
       FROM booking_paket bp
       JOIN paket_wisata pw ON bp.paket_id = pw.paket_id
       WHERE bp.booking_id = ?
       LIMIT 1
       FOR UPDATE`,
      [bookingId]
    );
    const row = rows[0];
    if (!row) {
      throw new AppError(404, 'Data reservasi tidak ditemukan.');
    }
    if (row.status_pembayaran === 'paid' && row.kode_kupon) {
      return;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const nextCoupon = row.kode_kupon || generateCouponCode(row.kupon_prefix);
      try {
        await conn.execute(
          `UPDATE booking_paket
           SET status_pembayaran = 'paid',
               status_booking = CASE WHEN status_booking = 'pending' THEN 'confirmed' ELSE status_booking END,
               kode_kupon = ?,
               status_kupon = 'aktif',
               dibayar_pada = COALESCE(dibayar_pada, NOW())
           WHERE booking_id = ?`,
          [nextCoupon, bookingId]
        );
        return;
      } catch (err) {
        if (err?.code === 'ER_DUP_ENTRY' && attempt < 4 && !row.kode_kupon) {
          continue;
        }
        throw err;
      }
    }
  });

  const rows = await query(`${BOOKING_SELECT_BASE} WHERE bp.booking_id = ? LIMIT 1`, [bookingId]);
  return (await hydrateBookingRows(rows, { includeQr: false }))[0];
}

async function createBooking(payload, sessionUser = null) {
  const { namaPemesan, noWa, tanggalKunjungan, jumlahOrang, paketId, catatan, includeGuide = false } = payload;

  if (!namaPemesan || !noWa || !tanggalKunjungan || !jumlahOrang || !paketId) {
    throw new AppError(400, 'Lengkapi nama, nomor WhatsApp, tanggal kunjungan, jumlah peserta, dan paket wisata.');
  }

  if (!xenditService.isXenditConfigured()) {
    throw new AppError(
      503,
      'Pembayaran Xendit QRIS belum aktif. Isi XENDIT_SECRET_KEY di file .env.docker lalu restart aplikasi.'
    );
  }

  const formattedWa = formatWaNumber(noWa, true);

  return withTransaction(async (conn) => {
    const [paketRows] = await conn.execute(
      `SELECT pw.*, dw.nama_wisata
       FROM paket_wisata pw
       JOIN destinasi_wisata dw ON pw.destinasi_id = dw.destinasi_id
       WHERE pw.kode_paket = ?
       LIMIT 1`,
      [paketId]
    );

    const selectedPaket = paketRows[0];
    if (!selectedPaket) {
      throw new AppError(404, 'Paket wisata yang dipilih tidak ditemukan.');
    }

    const [[fasilitasRows], [stopRows], [guideRows]] = await Promise.all([
      conn.execute('SELECT deskripsi FROM paket_fasilitas WHERE paket_id = ? ORDER BY urutan ASC', [
        selectedPaket.paket_id
      ]),
      conn.execute(
        `SELECT prs.destinasi_id, prs.urutan, prs.waktu_slot, prs.jam_label, dw.kode_wisata, dw.nama_wisata
         FROM paket_rute_stop prs
         JOIN destinasi_wisata dw ON prs.destinasi_id = dw.destinasi_id
         WHERE prs.paket_id = ?
         ORDER BY prs.urutan ASC`,
        [selectedPaket.paket_id]
      ),
      conn.execute('SELECT guide_id, nama, no_wa, koridor, tarif_per_sesi FROM tour_guide WHERE koridor = ? LIMIT 1', [
        selectedPaket.koridor
      ])
    ]);

    const fasilitas = fasilitasRows.map((f) => f.deskripsi);
    const destIds = stopRows.map((s) => s.destinasi_id);
    const umkmByDest = new Map();
    if (destIds.length > 0) {
      const ph = destIds.map(() => '?').join(',');
      const [uRows] = await conn.execute(
        `SELECT wus.destinasi_id, wus.jarak_meter, u.kode_umkm, u.nama_usaha, u.jenis_usaha, u.diskon_persen
         FROM wisata_umkm_sekitar wus
         JOIN umkm u ON wus.umkm_id = u.umkm_id
         WHERE u.status_mitra = 'verified' AND wus.destinasi_id IN (${ph})
         ORDER BY wus.jarak_meter ASC`,
        destIds
      );
      for (const r of uRows) {
        if (!umkmByDest.has(r.destinasi_id)) umkmByDest.set(r.destinasi_id, []);
        umkmByDest.get(r.destinasi_id).push({
          id: r.kode_umkm,
          nama: r.nama_usaha,
          kategori: r.jenis_usaha,
          diskonPersen: Number(r.diskon_persen || 15),
          diskonKupon: `${r.diskon_persen || 15}%`,
          jarakMeter: Number(r.jarak_meter || 400)
        });
      }
    }
    const eligibleUmkm = [];
    const seenUmkm = new Set();
    const stops = stopRows.map((s) => {
      const list = umkmByDest.get(s.destinasi_id) || [];
      for (const u of list) {
        if (!seenUmkm.has(u.id)) {
          seenUmkm.add(u.id);
          eligibleUmkm.push({ ...u, wisataId: s.kode_wisata, namaWisata: s.nama_wisata });
        }
      }
      return {
        urutan: Number(s.urutan),
        waktuSlot: s.waktu_slot,
        jamLabel: s.jam_label,
        wisataId: s.kode_wisata,
        namaWisata: s.nama_wisata,
        umkmList: list
      };
    });
    const assignedGuide = guideRows[0] || null;

    let wisatawanId = sessionUser ? sessionUser.id : null;
    if (!wisatawanId) {
      throw new AppError(401, 'Silakan masuk akun terlebih dahulu untuk membuat reservasi.');
    }

    const qty = Math.max(1, Math.min(50, parseInt(jumlahOrang, 10) || 1));
    const withGuide = Boolean(includeGuide && assignedGuide);
    const guideFee = withGuide ? Number(assignedGuide.tarif_per_sesi || 0) : 0;
    const totalEstimasi = Number(selectedPaket.harga_paket) * qty + guideFee;
    const bookingId = `RES-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 90)}`;
    const referenceId = bookingId;

    const qr = await xenditService.createDynamicQris({
      referenceId,
      amount: totalEstimasi,
      expiresMinutes: 30
    });

    const [ins] = await conn.execute(
      `INSERT INTO booking_paket
        (kode_booking, kode_kupon, wisatawan_id, paket_id, guide_id, nama_pemesan, no_wa_pemesan,
         tanggal_kunjungan, jumlah_orang, termasuk_guide, biaya_guide, total_bayar,
         status_booking, status_pembayaran, xendit_qr_id, xendit_reference_id, xendit_qr_string, xendit_expires_at,
         catatan_khusus)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'unpaid', ?, ?, ?, ?, ?)`,
      [
        bookingId,
        wisatawanId,
        selectedPaket.paket_id,
        assignedGuide ? assignedGuide.guide_id : null,
        String(namaPemesan).trim(),
        formattedWa,
        tanggalKunjungan,
        qty,
        withGuide ? 1 : 0,
        guideFee,
        totalEstimasi,
        qr.qrId,
        qr.referenceId,
        qr.qrString,
        qr.expiresAt,
        catatan && String(catatan).trim() ? String(catatan).trim() : null
      ]
    );

    return mapBookingRow(
      {
        booking_id: ins.insertId,
        kode_booking: bookingId,
        kode_kupon: null,
        wisatawan_id: wisatawanId,
        nama_pemesan: String(namaPemesan).trim(),
        no_wa_pemesan: formattedWa,
        tanggal_kunjungan: tanggalKunjungan,
        jumlah_orang: qty,
        kode_paket: selectedPaket.kode_paket,
        nama_paket: selectedPaket.nama_paket,
        koridor: selectedPaket.koridor,
        kabupaten: selectedPaket.kabupaten,
        durasi: selectedPaket.durasi,
        diskon_label: selectedPaket.diskon_label,
        estimasi_makan: selectedPaket.estimasi_makan,
        rata_diskon_persen: selectedPaket.rata_diskon_persen,
        nama_wisata: selectedPaket.nama_wisata,
        harga_paket: selectedPaket.harga_paket,
        termasuk_guide: withGuide,
        biaya_guide: guideFee,
        total_bayar: totalEstimasi,
        status_booking: 'pending',
        status_pembayaran: 'unpaid',
        xendit_qr_id: qr.qrId,
        xendit_reference_id: qr.referenceId,
        xendit_qr_string: qr.qrString,
        xendit_expires_at: qr.expiresAt,
        dibayar_pada: null,
        status_kupon: 'aktif',
        ditukar_umkm_id: null,
        ditukar_wisata_id: null,
        ditukar_pada: null,
        catatan_khusus: catatan && String(catatan).trim() ? String(catatan).trim() : null,
        guide_nama: assignedGuide?.nama || null,
        guide_wa: assignedGuide?.no_wa || null,
        guide_tarif: assignedGuide?.tarif_per_sesi || 0,
        fasilitas,
        stops,
        eligibleUmkm
      },
      { includeQr: true }
    );
  });
}

async function syncBookingPayment(kodeBooking, sessionUser) {
  const cleanCode = String(kodeBooking || '').trim().toUpperCase();
  const rows = await query(
    `${BOOKING_SELECT_BASE} WHERE UPPER(bp.kode_booking) = ? LIMIT 1`,
    [cleanCode]
  );
  const row = rows[0];
  if (!row) {
    throw new AppError(404, 'Reservasi tidak ditemukan.');
  }
  if (!canManageBooking(row, sessionUser)) {
    throw new AppError(403, 'Anda tidak memiliki akses ke pembayaran reservasi ini.');
  }

  if (row.status_pembayaran === 'paid' && row.kode_kupon) {
    return (await hydrateBookingRows([row], { includeQr: false }))[0];
  }
  if (!row.xendit_qr_id) {
    throw new AppError(400, 'Reservasi ini belum memiliki kode QRIS Xendit.');
  }

  const [qrData, payments] = await Promise.all([
    xenditService.getQrCodeById(row.xendit_qr_id).catch(() => null),
    xenditService.getQrPayments(row.xendit_qr_id, row.xendit_reference_id || row.kode_booking)
  ]);

  const paid =
    payments.some((p) => String(p?.status || '').toUpperCase() === 'SUCCEEDED') ||
    String(qrData?.status || '').toUpperCase() === 'SUCCEEDED';

  if (paid) {
    return markBookingPaid(row.booking_id);
  }

  const isExpired =
    String(qrData?.status || '').toUpperCase() === 'INACTIVE' ||
    (row.xendit_expires_at && new Date(row.xendit_expires_at).getTime() < Date.now());

  if (isExpired && row.status_pembayaran === 'unpaid') {
    await query("UPDATE booking_paket SET status_pembayaran = 'expired' WHERE booking_id = ? AND status_pembayaran = 'unpaid'", [
      row.booking_id
    ]);
  }

  const refreshed = await query(`${BOOKING_SELECT_BASE} WHERE bp.booking_id = ? LIMIT 1`, [row.booking_id]);
  return (await hydrateBookingRows(refreshed, { includeQr: true }))[0];
}

async function simulateBookingPayment(kodeBooking, sessionUser) {
  if (!xenditService.isXenditTestMode()) {
    throw new AppError(403, 'Simulasi pembayaran hanya tersedia di mode Xendit Sandbox (xnd_development_).');
  }
  const cleanCode = String(kodeBooking || '').trim().toUpperCase();
  const rows = await query(
    `${BOOKING_SELECT_BASE} WHERE UPPER(bp.kode_booking) = ? LIMIT 1`,
    [cleanCode]
  );
  const row = rows[0];
  if (!row) {
    throw new AppError(404, 'Reservasi tidak ditemukan.');
  }
  if (!canManageBooking(row, sessionUser)) {
    throw new AppError(403, 'Anda tidak memiliki akses ke pembayaran reservasi ini.');
  }
  if (row.status_pembayaran === 'paid' && row.kode_kupon) {
    return (await hydrateBookingRows([row], { includeQr: false }))[0];
  }
  if (!row.xendit_qr_id) {
    throw new AppError(400, 'Reservasi ini belum memiliki kode QRIS Xendit.');
  }

  const simRes = await xenditService.simulateQrPayment({
    qrId: row.xendit_qr_id,
    amount: row.total_bayar
  });

  if (String(simRes?.status || '').toUpperCase() === 'SUCCEEDED') {
    return markBookingPaid(row.booking_id);
  }

  return syncBookingPayment(cleanCode, sessionUser);
}

async function handleXenditWebhook(payload = {}) {
  const inner = payload.data && typeof payload.data === 'object' ? payload.data : payload;
  const status = String(inner.status || '').toUpperCase();
  const referenceId = String(inner.reference_id || payload.reference_id || '').trim();
  const qrId = String(inner.qr_id || inner.id || '').trim();

  if (status !== 'SUCCEEDED') {
    return { handled: false, reason: `status=${status || 'unknown'}` };
  }

  const rows = await query(
    `SELECT booking_id FROM booking_paket
     WHERE (xendit_qr_id = ? AND ? <> '') OR (xendit_reference_id = ? AND ? <> '') OR (kode_booking = ? AND ? <> '')
     LIMIT 1`,
    [qrId, qrId, referenceId, referenceId, referenceId, referenceId]
  );

  if (!rows[0]) {
    return { handled: false, reason: 'booking_not_found' };
  }

  const booking = await markBookingPaid(rows[0].booking_id);
  return { handled: true, bookingId: booking?.bookingId, kodeKupon: booking?.kodeKupon };
}

async function redeemVoucher(code, { umkmKode } = {}, sessionUser = null) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 5) {
    throw new AppError(400, 'Masukkan kode E-Kupon atau kode reservasi yang valid.');
  }
  const cleanUmkmKode = String(umkmKode || '').trim();
  if (!cleanUmkmKode) {
    throw new AppError(400, 'Pilih gerai UMKM tempat voucher ditukarkan.');
  }

  return withTransaction(async (conn) => {
    const [bRows] = await conn.execute(
      `SELECT bp.booking_id, bp.kode_booking, bp.kode_kupon, bp.paket_id, bp.status_pembayaran,
              bp.status_kupon, bp.ditukar_pada,
              du.nama_usaha AS ditukar_umkm_nama, dw2.nama_wisata AS ditukar_wisata_nama
       FROM booking_paket bp
       LEFT JOIN umkm du ON bp.ditukar_umkm_id = du.umkm_id
       LEFT JOIN destinasi_wisata dw2 ON bp.ditukar_wisata_id = dw2.destinasi_id
       WHERE UPPER(bp.kode_kupon) = ? OR UPPER(bp.kode_booking) = ?
       LIMIT 1
       FOR UPDATE`,
      [cleanCode, cleanCode]
    );

    const booking = bRows[0];
    if (!booking) {
      throw new AppError(404, 'Kode E-Kupon atau reservasi tidak ditemukan.');
    }

    if (booking.status_pembayaran !== 'paid' || !booking.kode_kupon) {
      throw new AppError(
        409,
        'Pembayaran tiket paket ini belum lunas sehingga Travel Pass & E-Kupon belum aktif.'
      );
    }

    if (booking.status_kupon === 'terpakai') {
      const tempat = booking.ditukar_umkm_nama || 'mitra UMKM';
      const lokasi = booking.ditukar_wisata_nama ? ` (${booking.ditukar_wisata_nama})` : '';
      const waktu = booking.ditukar_pada ? ` pada ${formatDateTime(booking.ditukar_pada)}` : '';
      throw new AppError(
        409,
        `Voucher ${booking.kode_kupon} sudah pernah ditukarkan di ${tempat}${lokasi}${waktu} dan tidak dapat digunakan lagi.`
      );
    }

    const [uRows] = await conn.execute(
      `SELECT u.umkm_id, u.kode_umkm, u.nama_usaha, u.pemilik_id, u.status_mitra,
              prs.destinasi_id, dw.nama_wisata
       FROM umkm u
       JOIN wisata_umkm_sekitar wus ON u.umkm_id = wus.umkm_id
       JOIN paket_rute_stop prs ON prs.destinasi_id = wus.destinasi_id AND prs.paket_id = ?
       JOIN destinasi_wisata dw ON prs.destinasi_id = dw.destinasi_id
       WHERE u.kode_umkm = ? AND u.status_mitra = 'verified'
       ORDER BY wus.jarak_meter ASC
       LIMIT 1`,
      [booking.paket_id, cleanUmkmKode]
    );

    const target = uRows[0];
    if (!target) {
      throw new AppError(
        400,
        'Gerai UMKM tersebut tidak berada di rute pemberhentian paket wisata ini atau belum disetujui Admin.'
      );
    }

    const isAdmin = sessionUser && (sessionUser.role === 'Admin' || sessionUser.peran === 'Admin');
    const isOwner = sessionUser && target.pemilik_id && Number(target.pemilik_id) === Number(sessionUser.id);
    if (!isAdmin && !isOwner) {
      throw new AppError(403, 'Anda hanya dapat menukarkan voucher untuk gerai UMKM milik akun Anda.');
    }

    const [upd] = await conn.execute(
      `UPDATE booking_paket
       SET status_kupon = 'terpakai', ditukar_umkm_id = ?, ditukar_wisata_id = ?, ditukar_pada = NOW()
       WHERE booking_id = ? AND status_kupon = 'aktif'`,
      [target.umkm_id, target.destinasi_id, booking.booking_id]
    );

    if (upd.affectedRows === 0) {
      throw new AppError(409, 'Voucher ini sudah ditukarkan dan tidak dapat digunakan lagi.');
    }

    const [fullRows] = await conn.execute(
      `${BOOKING_SELECT_BASE} WHERE bp.booking_id = ? LIMIT 1`,
      [booking.booking_id]
    );
    return (await hydrateBookingRows(fullRows, { includeQr: false }))[0];
  });
}

async function updateBookingStatus(kodeBooking, nextStatus) {
  if (!['pending', 'confirmed', 'selesai'].includes(nextStatus)) {
    throw new AppError(400, 'Status booking tidak valid.');
  }

  const res = await query('UPDATE booking_paket SET status_booking = ? WHERE kode_booking = ?', [
    nextStatus,
    kodeBooking
  ]);
  if (res.affectedRows === 0) {
    throw new AppError(404, 'Data reservasi tidak ditemukan.');
  }
  return { bookingId: kodeBooking, status: nextStatus };
}

module.exports = {
  listBookings,
  findBookingByCode,
  createBooking,
  syncBookingPayment,
  simulateBookingPayment,
  handleXenditWebhook,
  redeemVoucher,
  updateBookingStatus
};
