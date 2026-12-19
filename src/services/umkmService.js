const { query, withTransaction } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');

const FALLBACK_IMAGES = {
  Kuliner: '/assets/images/umkm-gudeg.jpg',
  Kerajinan: '/assets/images/umkm-batik.jpg',
  'Oleh-oleh': '/assets/images/umkm-bakpia.jpg'
};

function calcWalkingMinutes(jarakMeter) {
  const meters = Number(jarakMeter || 450);
  return Math.max(2, Math.round(meters / 80));
}

function mapUmkmRow(row) {
  const jarakMeter = Number(row.jarak_meter || 450);
  return {
    id: row.kode_umkm,
    dbId: row.umkm_id,
    wisataId: row.kode_wisata || 'wisata-01',
    namaWisata: row.nama_wisata || 'Yogyakarta',
    kabupaten: row.kabupaten || 'Kota Yogyakarta',
    nama: row.nama_usaha,
    kategori: row.jenis_usaha,
    jarakMeter,
    jarakKm: Number((jarakMeter / 1000).toFixed(2)),
    walkingMinutes: calcWalkingMinutes(jarakMeter),
    alamat: row.alamat,
    koordinat: [Number(row.latitude), Number(row.longitude)],
    menuAndalan: row.menu_unggulan,
    hargaRataRata: Number(row.harga_rata_rata),
    diskonPersen: Number(row.diskon_persen || 15),
    diskonKupon: `${row.diskon_persen}%`,
    kodePromo: row.kode_promo,
    jamBuka: row.jam_buka,
    noWa: row.no_wa,
    gambar: row.gambar_url,
    googleMapsUrl:
      row.tautan_maps || `https://www.google.com/maps/search/?api=1&query=${row.latitude},${row.longitude}`,
    status: row.status_mitra,
    pemilikId: row.pemilik_id || null,
    createdAt: row.dibuat_pada
  };
}

async function listUmkm({ q, kategori, kabupaten, wisataId, includePending = false } = {}) {
  const conditions = [];
  const params = [];

  if (!includePending) {
    conditions.push("u.status_mitra = 'verified'");
  }
  if (wisataId) {
    conditions.push('dw.kode_wisata = ?');
    params.push(wisataId);
  }
  if (kabupaten && kabupaten !== 'Semua') {
    conditions.push('u.kabupaten = ?');
    params.push(kabupaten);
  }
  if (kategori && kategori !== 'Semua') {
    conditions.push('LOWER(u.jenis_usaha) = LOWER(?)');
    params.push(kategori);
  }
  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(u.nama_usaha) LIKE ? OR LOWER(u.menu_unggulan) LIKE ? OR LOWER(u.alamat) LIKE ? OR LOWER(u.kabupaten) LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await query(
    `SELECT u.*,
            MIN(wus.jarak_meter) AS jarak_meter,
            MIN(dw.kode_wisata) AS kode_wisata,
            MIN(dw.nama_wisata) AS nama_wisata
     FROM umkm u
     LEFT JOIN wisata_umkm_sekitar wus ON u.umkm_id = wus.umkm_id
     LEFT JOIN destinasi_wisata dw ON wus.destinasi_id = dw.destinasi_id
     ${whereClause}
     GROUP BY u.umkm_id
     ORDER BY u.status_mitra DESC, u.umkm_id ASC`,
    params
  );

  return rows.map(mapUmkmRow);
}

function getOffsetCoords(baseLat, baseLng) {
  const latOffset = (Math.random() - 0.5) * 0.007;
  const lngOffset = (Math.random() - 0.5) * 0.007;
  return [
    Number((Number(baseLat) + latOffset).toFixed(6)),
    Number((Number(baseLng) + lngOffset).toFixed(6))
  ];
}

async function registerUmkm(payload, sessionUser = null) {
  const {
    nama,
    kategori,
    wisataId,
    alamat,
    menuAndalan,
    hargaRataRata,
    diskonKupon,
    jamBuka,
    noWa,
    googleMapsUrl,
    gambar
  } = payload;

  if (!nama || !kategori || !wisataId || !alamat || !menuAndalan || !noWa || !googleMapsUrl) {
    throw new AppError(400, 'Semua kolom wajib harus diisi dengan lengkap.');
  }

  const allowedTypes = ['Kuliner', 'Kerajinan', 'Oleh-oleh'];
  if (!allowedTypes.includes(kategori)) {
    throw new AppError(400, 'Kategori usaha tidak valid.');
  }

  const normalizedWa = String(noWa).replace(/[^0-9]/g, '');
  if (normalizedWa.length < 10 || normalizedWa.length > 15) {
    throw new AppError(400, 'Nomor WhatsApp tidak valid. Gunakan 10–15 digit angka.');
  }
  const formattedWa = normalizedWa.startsWith('0') ? `62${normalizedWa.slice(1)}` : normalizedWa;

  if (!/^https?:\/\//i.test(String(googleMapsUrl).trim())) {
    throw new AppError(400, 'Tautan Google Maps harus diawali http:// atau https://.');
  }

  const diskonNum = Math.min(50, Math.max(5, parseInt(String(diskonKupon || '15').replace(/[^0-9]/g, ''), 10) || 15));
  const promoCode = `${String(nama).replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA'}${diskonNum}`;
  const rawGambar = gambar && String(gambar).trim() ? String(gambar).trim() : '';
  const isSafeGambar = rawGambar && (/^https?:\/\//i.test(rawGambar) || rawGambar.startsWith('/assets/'));
  const imgUrl = isSafeGambar ? rawGambar : FALLBACK_IMAGES[kategori];
  const openHours = jamBuka && String(jamBuka).trim() ? String(jamBuka).trim() : '08.00 - 20.00 WIB';

  return withTransaction(async (conn) => {
    const [destRows] = await conn.execute(
      'SELECT destinasi_id, kode_wisata, nama_wisata, kabupaten, latitude, longitude FROM destinasi_wisata WHERE kode_wisata = ? LIMIT 1',
      [wisataId]
    );
    const parentWisata = destRows[0];
    if (!parentWisata) {
      throw new AppError(404, 'Destinasi wisata rujukan tidak ditemukan.');
    }

    const [countRows] = await conn.execute('SELECT COALESCE(MAX(umkm_id), 0) + 1 AS next_num FROM umkm FOR UPDATE');
    let nextNum = Number(countRows[0].next_num);
    let kodeUmkm = `umkm-${String(nextNum).padStart(2, '0')}`;
    const [dupCheck] = await conn.execute('SELECT umkm_id FROM umkm WHERE kode_umkm = ? LIMIT 1', [kodeUmkm]);
    if (dupCheck.length > 0) {
      kodeUmkm = `umkm-${String(nextNum).padStart(2, '0')}-${Math.floor(10 + Math.random() * 89)}`;
    }
    const [lat, lng] = getOffsetCoords(parentWisata.latitude, parentWisata.longitude);
    const jarakMeter = Math.round(250 + Math.random() * 550);

    const [insertRes] = await conn.execute(
      `INSERT INTO umkm
        (kode_umkm, nama_usaha, jenis_usaha, kabupaten, alamat, latitude, longitude, menu_unggulan,
         harga_rata_rata, diskon_persen, kode_promo, jam_buka, no_wa, tautan_maps, gambar_url, status_mitra, pemilik_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        kodeUmkm,
        String(nama).trim(),
        kategori,
        parentWisata.kabupaten,
        String(alamat).trim(),
        lat,
        lng,
        String(menuAndalan).trim(),
        Number(hargaRataRata) || 25000,
        diskonNum,
        promoCode,
        openHours,
        formattedWa,
        String(googleMapsUrl).trim(),
        imgUrl,
        sessionUser ? sessionUser.id : null
      ]
    );

    await conn.execute(
      `INSERT INTO wisata_umkm_sekitar (destinasi_id, umkm_id, jarak_meter, rute_catatan)
       VALUES (?, ?, ?, ?)`,
      [parentWisata.destinasi_id, insertRes.insertId, jarakMeter, `Mitra baru di Ring-1 ${parentWisata.nama_wisata}`]
    );

    return {
      id: kodeUmkm,
      dbId: insertRes.insertId,
      wisataId: parentWisata.kode_wisata,
      namaWisata: parentWisata.nama_wisata,
      kabupaten: parentWisata.kabupaten,
      nama: String(nama).trim(),
      kategori,
      jarakMeter,
      jarakKm: Number((jarakMeter / 1000).toFixed(2)),
      walkingMinutes: calcWalkingMinutes(jarakMeter),
      alamat: String(alamat).trim(),
      koordinat: [lat, lng],
      menuAndalan: String(menuAndalan).trim(),
      hargaRataRata: Number(hargaRataRata) || 25000,
      diskonPersen: diskonNum,
      diskonKupon: `${diskonNum}%`,
      kodePromo: promoCode,
      jamBuka: openHours,
      noWa: formattedWa,
      gambar: imgUrl,
      googleMapsUrl: String(googleMapsUrl).trim(),
      status: 'pending'
    };
  });
}

async function listUmkmByOwner(ownerId) {
  const rows = await query(
    `SELECT u.*,
            MIN(wus.jarak_meter) AS jarak_meter,
            MIN(dw.kode_wisata) AS kode_wisata,
            MIN(dw.nama_wisata) AS nama_wisata
     FROM umkm u
     LEFT JOIN wisata_umkm_sekitar wus ON u.umkm_id = wus.umkm_id
     LEFT JOIN destinasi_wisata dw ON wus.destinasi_id = dw.destinasi_id
     WHERE u.pemilik_id = ?
     GROUP BY u.umkm_id
     ORDER BY u.dibuat_pada DESC, u.umkm_id ASC`,
    [ownerId]
  );
  return rows.map(mapUmkmRow);
}

async function updateUmkmByOwner(kodeUmkm, payload, sessionUser) {
  const rows = await query(
    'SELECT umkm_id, kode_umkm, pemilik_id, nama_usaha, status_mitra FROM umkm WHERE kode_umkm = ? LIMIT 1',
    [kodeUmkm]
  );
  const existing = rows[0];
  if (!existing) {
    throw new AppError(404, 'Gerai UMKM tidak ditemukan.');
  }
  const isOwner = existing.pemilik_id && Number(existing.pemilik_id) === Number(sessionUser.id);
  const isAdmin = (sessionUser.role || sessionUser.peran) === 'Admin';
  if (!isOwner && !isAdmin) {
    throw new AppError(403, 'Anda tidak memiliki akses untuk mengubah gerai ini.');
  }

  const {
    nama,
    kategori,
    alamat,
    menuAndalan,
    hargaRataRata,
    diskonKupon,
    jamBuka,
    noWa,
    googleMapsUrl
  } = payload;

  if (!nama || !alamat || !menuAndalan || !noWa) {
    throw new AppError(400, 'Nama usaha, alamat, menu andalan, dan nomor WhatsApp wajib diisi.');
  }

  const allowedTypes = ['Kuliner', 'Kerajinan', 'Oleh-oleh'];
  const nextKategori = allowedTypes.includes(kategori) ? kategori : 'Kuliner';
  const normalizedWa = String(noWa).replace(/[^0-9]/g, '');
  if (normalizedWa.length < 10 || normalizedWa.length > 15) {
    throw new AppError(400, 'Nomor WhatsApp tidak valid. Gunakan 10–15 digit angka.');
  }
  const formattedWa = normalizedWa.startsWith('0') ? `62${normalizedWa.slice(1)}` : normalizedWa;
  const diskonNum = Math.min(50, Math.max(5, parseInt(String(diskonKupon || '15').replace(/[^0-9]/g, ''), 10) || 15));
  const promoCode = `${String(nama).replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA'}${diskonNum}`;

  const nextStatus = existing.status_mitra === 'rejected' && !isAdmin ? 'pending' : existing.status_mitra;

  await query(
    `UPDATE umkm
     SET nama_usaha = ?, jenis_usaha = ?, alamat = ?, menu_unggulan = ?,
         harga_rata_rata = ?, diskon_persen = ?, kode_promo = ?, jam_buka = ?, no_wa = ?, tautan_maps = ?, status_mitra = ?
     WHERE kode_umkm = ?`,
    [
      String(nama).trim(),
      nextKategori,
      String(alamat).trim(),
      String(menuAndalan).trim(),
      Number(hargaRataRata) || 25000,
      diskonNum,
      promoCode,
      jamBuka && String(jamBuka).trim() ? String(jamBuka).trim() : '08.00 - 20.00 WIB',
      formattedWa,
      googleMapsUrl && /^https?:\/\//i.test(String(googleMapsUrl).trim()) ? String(googleMapsUrl).trim() : null,
      nextStatus,
      kodeUmkm
    ]
  );

  const updatedRows = await query(
    `SELECT u.*,
            MIN(wus.jarak_meter) AS jarak_meter,
            MIN(dw.kode_wisata) AS kode_wisata,
            MIN(dw.nama_wisata) AS nama_wisata
     FROM umkm u
     LEFT JOIN wisata_umkm_sekitar wus ON u.umkm_id = wus.umkm_id
     LEFT JOIN destinasi_wisata dw ON wus.destinasi_id = dw.destinasi_id
     WHERE u.kode_umkm = ?
     GROUP BY u.umkm_id
     LIMIT 1`,
    [kodeUmkm]
  );
  return updatedRows[0] ? mapUmkmRow(updatedRows[0]) : null;
}

async function updateUmkmStatus(kodeUmkm, nextStatus) {
  if (!['pending', 'verified', 'rejected'].includes(nextStatus)) {
    throw new AppError(400, 'Status mitra harus pending, verified, atau rejected.');
  }

  const res = await query('UPDATE umkm SET status_mitra = ? WHERE kode_umkm = ?', [nextStatus, kodeUmkm]);
  if (res.affectedRows === 0) {
    throw new AppError(404, 'Gerai UMKM tidak ditemukan.');
  }
  return { id: kodeUmkm, status: nextStatus };
}

module.exports = {
  listUmkm,
  listUmkmByOwner,
  registerUmkm,
  updateUmkmByOwner,
  updateUmkmStatus
};
