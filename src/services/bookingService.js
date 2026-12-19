const { query, withTransaction } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');

function mapBookingRow(row) {
  return {
    bookingId: row.kode_booking,
    dbId: row.booking_id,
    userId: row.wisatawan_id,
    kodeKupon: row.kode_kupon,
    namaPemesan: row.nama_pemesan,
    noWa: row.no_wa_pemesan,
    tanggalKunjungan:
      typeof row.tanggal_kunjungan === 'string'
        ? row.tanggal_kunjungan.slice(0, 10)
        : row.tanggal_kunjungan instanceof Date
          ? `${row.tanggal_kunjungan.getFullYear()}-${String(row.tanggal_kunjungan.getMonth() + 1).padStart(2, '0')}-${String(row.tanggal_kunjungan.getDate()).padStart(2, '0')}`
          : String(row.tanggal_kunjungan).slice(0, 10),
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
    catatan: row.catatan_khusus || '-',
    guide: row.guide_nama
      ? { nama: row.guide_nama, noWa: row.guide_wa, koridor: row.koridor || '', tarifPerSesi: Number(row.guide_tarif || 0) }
      : null,
    fasilitasKupon: row.fasilitas || [],
    stops: row.stops || [],
    createdAt: row.dibuat_pada
  };
}

async function hydrateBookingRows(rows) {
  if (rows.length === 0) return [];

  const [fasRows, stopRows] = await Promise.all([
    query('SELECT paket_id, deskripsi FROM paket_fasilitas ORDER BY paket_id ASC, urutan ASC'),
    query(`
      SELECT prs.paket_id, prs.urutan, prs.waktu_slot, prs.jam_label, dw.kode_wisata, dw.nama_wisata
      FROM paket_rute_stop prs
      JOIN destinasi_wisata dw ON prs.destinasi_id = dw.destinasi_id
      ORDER BY prs.paket_id ASC, prs.urutan ASC
    `)
  ]);

  const fasMap = new Map();
  for (const r of fasRows) {
    if (!fasMap.has(r.paket_id)) fasMap.set(r.paket_id, []);
    fasMap.get(r.paket_id).push(r.deskripsi);
  }
  const stopMap = new Map();
  for (const r of stopRows) {
    if (!stopMap.has(r.paket_id)) stopMap.set(r.paket_id, []);
    stopMap.get(r.paket_id).push({
      urutan: Number(r.urutan),
      waktuSlot: r.waktu_slot,
      jamLabel: r.jam_label,
      wisataId: r.kode_wisata,
      namaWisata: r.nama_wisata
    });
  }

  return rows.map((r) =>
    mapBookingRow({
      ...r,
      fasilitas: fasMap.get(r.paket_id) || [],
      stops: stopMap.get(r.paket_id) || []
    })
  );
}

const BOOKING_SELECT_BASE = `
  SELECT bp.*, pw.kode_paket, pw.nama_paket, pw.koridor, pw.kabupaten, pw.durasi,
         pw.diskon_label, pw.estimasi_makan, pw.rata_diskon_persen, pw.harga_paket, dw.nama_wisata,
         tg.nama AS guide_nama, tg.no_wa AS guide_wa, tg.tarif_per_sesi AS guide_tarif
  FROM booking_paket bp
  JOIN paket_wisata pw ON bp.paket_id = pw.paket_id
  JOIN destinasi_wisata dw ON pw.destinasi_id = dw.destinasi_id
  LEFT JOIN tour_guide tg ON bp.guide_id = tg.guide_id
`;

async function listBookings({ wisatawanId = null } = {}) {
  const whereClause = wisatawanId ? 'WHERE bp.wisatawan_id = ?' : '';
  const params = wisatawanId ? [wisatawanId] : [];

  const rows = await query(
    `${BOOKING_SELECT_BASE}
     ${whereClause}
     ORDER BY bp.dibuat_pada DESC, bp.booking_id DESC`,
    params
  );

  return hydrateBookingRows(rows);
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

  const hydrated = await hydrateBookingRows(rows);
  return hydrated[0];
}

async function createBooking(payload, sessionUser = null) {
  const { namaPemesan, noWa, tanggalKunjungan, jumlahOrang, paketId, catatan, includeGuide = false } = payload;

  if (!namaPemesan || !noWa || !tanggalKunjungan || !jumlahOrang || !paketId) {
    throw new AppError(400, 'Lengkapi nama, nomor WhatsApp, tanggal kunjungan, jumlah peserta, dan paket wisata.');
  }

  const normalizedWa = String(noWa).replace(/[^0-9]/g, '');
  if (normalizedWa.length < 10 || normalizedWa.length > 15) {
    throw new AppError(400, 'Nomor WhatsApp harus terdiri dari 10 hingga 15 digit angka.');
  }
  const formattedWa = normalizedWa.startsWith('0') ? `62${normalizedWa.slice(1)}` : normalizedWa;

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
        `SELECT prs.urutan, prs.waktu_slot, prs.jam_label, dw.kode_wisata, dw.nama_wisata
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
    const stops = stopRows.map((s) => ({
      urutan: Number(s.urutan),
      waktuSlot: s.waktu_slot,
      jamLabel: s.jam_label,
      wisataId: s.kode_wisata,
      namaWisata: s.nama_wisata
    }));
    const assignedGuide = guideRows[0] || null;

    let wisatawanId = sessionUser ? sessionUser.id : null;
    if (!wisatawanId) {
      const [guestRows] = await conn.execute(
        "SELECT wisatawan_id FROM wisatawan WHERE no_wa = ? AND password_hash = 'guest-account' LIMIT 1",
        [formattedWa]
      );
      if (guestRows[0]) {
        wisatawanId = guestRows[0].wisatawan_id;
      } else {
        const guestEmail = `tamu.${Date.now()}.${Math.floor(100 + Math.random() * 900)}@guest.texasholdem.local`;
        const [insUser] = await conn.execute(
          `INSERT INTO wisatawan (nama, email, password_hash, peran, no_wa, kota_asal)
           VALUES (?, ?, 'guest-account', 'Wisatawan', ?, 'Yogyakarta')`,
          [String(namaPemesan).trim(), guestEmail, formattedWa]
        );
        wisatawanId = insUser.insertId;
      }
    }

    const qty = Math.max(1, Math.min(50, parseInt(jumlahOrang, 10) || 1));
    const withGuide = Boolean(includeGuide && assignedGuide);
    const guideFee = withGuide ? Number(assignedGuide.tarif_per_sesi || 0) : 0;
    const totalEstimasi = Number(selectedPaket.harga_paket) * qty + guideFee;
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const prefixClean = String(selectedPaket.kupon_prefix || 'COR').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4);
    const kodeKupon = `TH-YOG-${prefixClean}-${randomDigits}`;
    const bookingId = `RES-${Date.now().toString().slice(-6)}`;

    await conn.execute(
      `INSERT INTO booking_paket
        (kode_booking, kode_kupon, wisatawan_id, paket_id, guide_id, nama_pemesan, no_wa_pemesan,
         tanggal_kunjungan, jumlah_orang, termasuk_guide, biaya_guide, total_bayar, status_booking, catatan_khusus)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`,
      [
        bookingId,
        kodeKupon,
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
        catatan && String(catatan).trim() ? String(catatan).trim() : null
      ]
    );

    return {
      bookingId,
      userId: wisatawanId,
      kodeKupon,
      namaPemesan: String(namaPemesan).trim(),
      noWa: formattedWa,
      tanggalKunjungan,
      jumlahOrang: qty,
      paketId: selectedPaket.kode_paket,
      namaPaket: selectedPaket.nama_paket,
      koridor: selectedPaket.koridor,
      kabupaten: selectedPaket.kabupaten,
      durasi: selectedPaket.durasi,
      diskonLabel: selectedPaket.diskon_label,
      estimasiMakan: Number(selectedPaket.estimasi_makan || 45000),
      rataDiskonPersen: Number(selectedPaket.rata_diskon_persen || 15),
      wisataUtama: selectedPaket.nama_wisata,
      hargaSatuan: Number(selectedPaket.harga_paket),
      includeGuide: withGuide,
      guideFee,
      totalEstimasi,
      status: 'confirmed',
      fasilitasKupon: fasilitas,
      stops,
      guide: assignedGuide
        ? {
            nama: assignedGuide.nama,
            noWa: assignedGuide.no_wa,
            koridor: assignedGuide.koridor,
            tarifPerSesi: Number(assignedGuide.tarif_per_sesi || 0)
          }
        : null,
      catatan: catatan && String(catatan).trim() ? String(catatan).trim() : '-'
    };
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
  updateBookingStatus
};
