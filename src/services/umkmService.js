const { query, withTransaction } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');
const {
  formatWaNumber,
  clampDiscount,
  makePromoCode,
  isSafeImageUrl,
  normalizeInstagramUrl,
  parseProdukList
} = require('../utils/helpers');

const FALLBACK_IMAGES = {
  Kuliner: '/assets/images/umkm-gudeg.jpg',
  Kerajinan: '/assets/images/umkm-batik.jpg',
  'Oleh-oleh': '/assets/images/umkm-bakpia.jpg',
  Fesyen: '/assets/images/umkm-batik.jpg',
  'Jasa Wisata': '/assets/images/wisata-merapi.jpg'
};

const ALLOWED_TYPES = ['Kuliner', 'Kerajinan', 'Oleh-oleh', 'Fesyen', 'Jasa Wisata'];

const UMKM_SELECT_BASE = `
  SELECT u.*,
         MIN(wus.jarak_meter) AS jarak_meter,
         MIN(dw.kode_wisata) AS kode_wisata,
         MIN(dw.nama_wisata) AS nama_wisata
  FROM umkm u
  LEFT JOIN wisata_umkm_sekitar wus ON u.umkm_id = wus.umkm_id
  LEFT JOIN destinasi_wisata dw ON wus.destinasi_id = dw.destinasi_id
`;

function calcWalkingMinutes(jarakMeter) {
  return Math.max(2, Math.round(Number(jarakMeter || 450) / 80));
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
    instagram: row.instagram || null,
    produkList: [],
    status: row.status_mitra,
    pemilikId: row.pemilik_id || null,
    createdAt: row.dibuat_pada
  };
}

async function attachProduk(list, executor = null) {
  if (!Array.isArray(list) || list.length === 0) return list;
  const ids = list.map((u) => Number(u.dbId)).filter((n) => Number.isFinite(n) && n > 0);
  if (ids.length === 0) return list;
  const placeholders = ids.map(() => '?').join(',');
  const sql = `SELECT produk_id, umkm_id, nama_produk, harga FROM produk_umkm WHERE umkm_id IN (${placeholders}) ORDER BY produk_id ASC`;
  const rows = executor ? (await executor.execute(sql, ids))[0] : await query(sql, ids);
  const byUmkm = new Map();
  for (const r of rows) {
    const key = Number(r.umkm_id);
    if (!byUmkm.has(key)) byUmkm.set(key, []);
    byUmkm.get(key).push({
      id: r.produk_id,
      nama: r.nama_produk,
      harga: Number(r.harga)
    });
  }
  for (const item of list) {
    item.produkList = byUmkm.get(Number(item.dbId)) || [];
  }
  return list;
}

async function getUmkmByKode(kodeUmkm, executor = null) {
  const sql = `${UMKM_SELECT_BASE} WHERE u.kode_umkm = ? GROUP BY u.umkm_id LIMIT 1`;
  const rows = executor ? (await executor.execute(sql, [kodeUmkm]))[0] : await query(sql, [kodeUmkm]);
  if (!rows[0]) return null;
  const item = mapUmkmRow(rows[0]);
  await attachProduk([item], executor);
  return item;
}

async function getUmkmDetail(kodeUmkm) {
  const item = await getUmkmByKode(kodeUmkm);
  if (!item || item.status !== 'verified') {
    throw new AppError(404, 'Gerai UMKM tidak ditemukan atau belum tayang.');
  }
  const nearRows = await query(
    `SELECT dw.kode_wisata, dw.nama_wisata, dw.kabupaten, wus.jarak_meter, wus.rute_catatan
     FROM wisata_umkm_sekitar wus
     JOIN destinasi_wisata dw ON wus.destinasi_id = dw.destinasi_id
     WHERE wus.umkm_id = ?
     ORDER BY wus.jarak_meter ASC`,
    [item.dbId]
  );
  item.nearbyWisata = nearRows.map((r) => ({
    id: r.kode_wisata,
    nama: r.nama_wisata,
    kabupaten: r.kabupaten,
    jarakMeter: Number(r.jarak_meter),
    walkingMinutes: calcWalkingMinutes(r.jarak_meter),
    catatan: r.rute_catatan || ''
  }));
  return item;
}

async function listUmkm({ q, kategori, kabupaten, wisataId, includePending = false } = {}) {
  const where = [];
  const params = [];

  if (!includePending) where.push("u.status_mitra = 'verified'");
  if (wisataId) {
    where.push('dw.kode_wisata = ?');
    params.push(wisataId);
  }
  if (kabupaten && kabupaten !== 'Semua') {
    where.push('u.kabupaten = ?');
    params.push(kabupaten);
  }
  if (kategori && kategori !== 'Semua') {
    where.push('LOWER(u.jenis_usaha) = LOWER(?)');
    params.push(kategori);
  }
  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    where.push(
      `(LOWER(u.nama_usaha) LIKE ? OR LOWER(u.menu_unggulan) LIKE ? OR LOWER(u.alamat) LIKE ? OR LOWER(u.kabupaten) LIKE ?
        OR EXISTS (SELECT 1 FROM produk_umkm p WHERE p.umkm_id = u.umkm_id AND LOWER(p.nama_produk) LIKE ?))`
    );
    params.push(term, term, term, term, term);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = wisataId
    ? 'ORDER BY MIN(wus.jarak_meter) ASC, u.umkm_id ASC'
    : 'ORDER BY u.status_mitra DESC, u.umkm_id ASC';
  const rows = await query(
    `${UMKM_SELECT_BASE} ${whereSql} GROUP BY u.umkm_id ${orderSql}`,
    params
  );
  const mapped = rows.map(mapUmkmRow);
  return attachProduk(mapped);
}

async function listUmkmByOwner(ownerId) {
  const rows = await query(
    `${UMKM_SELECT_BASE} WHERE u.pemilik_id = ? GROUP BY u.umkm_id ORDER BY u.dibuat_pada DESC, u.umkm_id ASC`,
    [ownerId]
  );
  return attachProduk(rows.map(mapUmkmRow));
}

function getOffsetCoords(baseLat, baseLng) {
  const lat = Number(baseLat) + (Math.random() - 0.5) * 0.007;
  const lng = Number(baseLng) + (Math.random() - 0.5) * 0.007;
  return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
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
    instagram,
    produkList,
    gambar
  } = payload;

  if (!nama || !kategori || !wisataId || !alamat || !menuAndalan || !noWa || !googleMapsUrl) {
    throw new AppError(400, 'Semua kolom wajib harus diisi dengan lengkap.');
  }
  if (!ALLOWED_TYPES.includes(kategori)) {
    throw new AppError(400, 'Kategori usaha tidak valid.');
  }
  if (!/^https?:\/\//i.test(String(googleMapsUrl).trim())) {
    throw new AppError(400, 'Tautan Google Maps harus diawali http:// atau https://.');
  }

  const formattedWa = formatWaNumber(noWa, true);
  const diskonNum = clampDiscount(diskonKupon);
  const promoCode = makePromoCode(nama, diskonNum);
  const imgUrl = isSafeImageUrl(gambar) ? String(gambar).trim() : FALLBACK_IMAGES[kategori];
  const openHours = String(jamBuka || '').trim() || '08.00 - 20.00 WIB';
  const igUrl = normalizeInstagramUrl(instagram);
  const products = parseProdukList(produkList);

  return withTransaction(async (conn) => {
    const [destRows] = await conn.execute(
      'SELECT destinasi_id, nama_wisata, kabupaten, latitude, longitude FROM destinasi_wisata WHERE kode_wisata = ? LIMIT 1',
      [wisataId]
    );
    const parentWisata = destRows[0];
    if (!parentWisata) {
      throw new AppError(404, 'Destinasi wisata rujukan tidak ditemukan.');
    }

    const [countRows] = await conn.execute('SELECT COALESCE(MAX(umkm_id), 0) + 1 AS next_num FROM umkm FOR UPDATE');
    const nextNum = Number(countRows[0].next_num);
    let kodeUmkm = `umkm-${String(nextNum).padStart(2, '0')}`;
    const [dupCheck] = await conn.execute('SELECT umkm_id FROM umkm WHERE kode_umkm = ? LIMIT 1', [kodeUmkm]);
    if (dupCheck.length > 0) {
      kodeUmkm = `${kodeUmkm}-${Math.floor(10 + Math.random() * 89)}`;
    }

    const [lat, lng] = getOffsetCoords(parentWisata.latitude, parentWisata.longitude);
    const jarakMeter = Math.round(250 + Math.random() * 550);

    const [insertRes] = await conn.execute(
      `INSERT INTO umkm
        (kode_umkm, nama_usaha, jenis_usaha, kabupaten, alamat, latitude, longitude, menu_unggulan,
         harga_rata_rata, diskon_persen, kode_promo, jam_buka, no_wa, tautan_maps, instagram, gambar_url, status_mitra, pemilik_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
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
        igUrl,
        imgUrl,
        sessionUser ? sessionUser.id : null
      ]
    );

    await conn.execute(
      `INSERT INTO wisata_umkm_sekitar (destinasi_id, umkm_id, jarak_meter, rute_catatan)
       VALUES (?, ?, ?, ?)`,
      [parentWisata.destinasi_id, insertRes.insertId, jarakMeter, `Mitra baru di Ring-1 ${parentWisata.nama_wisata}`]
    );

    for (const p of products) {
      await conn.execute('INSERT INTO produk_umkm (umkm_id, nama_produk, harga) VALUES (?, ?, ?)', [
        insertRes.insertId,
        p.nama,
        p.harga
      ]);
    }

    return getUmkmByKode(kodeUmkm, conn);
  });
}

async function updateUmkmByOwner(kodeUmkm, payload, sessionUser) {
  const rows = await query('SELECT umkm_id, pemilik_id, status_mitra FROM umkm WHERE kode_umkm = ? LIMIT 1', [kodeUmkm]);
  const existing = rows[0];
  if (!existing) {
    throw new AppError(404, 'Gerai UMKM tidak ditemukan.');
  }

  const isOwner = existing.pemilik_id && Number(existing.pemilik_id) === Number(sessionUser.id);
  const isAdmin = (sessionUser.role || sessionUser.peran) === 'Admin';
  if (!isOwner && !isAdmin) {
    throw new AppError(403, 'Anda tidak memiliki akses untuk mengubah gerai ini.');
  }

  const { nama, kategori, alamat, menuAndalan, hargaRataRata, diskonKupon, jamBuka, noWa, googleMapsUrl, instagram } = payload;
  if (!nama || !alamat || !menuAndalan || !noWa) {
    throw new AppError(400, 'Nama usaha, alamat, menu andalan, dan nomor WhatsApp wajib diisi.');
  }

  const nextKategori = ALLOWED_TYPES.includes(kategori) ? kategori : 'Kuliner';
  const formattedWa = formatWaNumber(noWa, true);
  const diskonNum = clampDiscount(diskonKupon);
  const promoCode = makePromoCode(nama, diskonNum);
  const mapsUrl = /^https?:\/\//i.test(String(googleMapsUrl || '').trim()) ? String(googleMapsUrl).trim() : null;
  const igUrl = instagram !== undefined ? normalizeInstagramUrl(instagram) : undefined;
  const nextStatus = existing.status_mitra === 'rejected' && !isAdmin ? 'pending' : existing.status_mitra;

  if (igUrl !== undefined) {
    await query(
      `UPDATE umkm
       SET nama_usaha = ?, jenis_usaha = ?, alamat = ?, menu_unggulan = ?,
           harga_rata_rata = ?, diskon_persen = ?, kode_promo = ?, jam_buka = ?, no_wa = ?, tautan_maps = ?, instagram = ?, status_mitra = ?
       WHERE kode_umkm = ?`,
      [
        String(nama).trim(),
        nextKategori,
        String(alamat).trim(),
        String(menuAndalan).trim(),
        Number(hargaRataRata) || 25000,
        diskonNum,
        promoCode,
        String(jamBuka || '').trim() || '08.00 - 20.00 WIB',
        formattedWa,
        mapsUrl,
        igUrl,
        nextStatus,
        kodeUmkm
      ]
    );
  } else {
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
        String(jamBuka || '').trim() || '08.00 - 20.00 WIB',
        formattedWa,
        mapsUrl,
        nextStatus,
        kodeUmkm
      ]
    );
  }

  return getUmkmByKode(kodeUmkm);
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
  getUmkmDetail,
  attachProduk,
  registerUmkm,
  updateUmkmByOwner,
  updateUmkmStatus
};
