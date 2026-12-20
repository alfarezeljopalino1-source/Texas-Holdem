const { query } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');
const { attachProduk } = require('./umkmService');

function calcWalkingMinutes(jarakMeter) {
  const meters = Number(jarakMeter || 400);
  return Math.max(2, Math.round(meters / 80));
}

function mapWisataRow(row) {
  return {
    id: row.kode_wisata,
    dbId: row.destinasi_id,
    nama: row.nama_wisata,
    kategori: row.nama_kategori,
    wilayah: row.wilayah,
    kabupaten: row.kabupaten,
    koridor: row.koridor,
    jamTerbaik: row.jam_terbaik,
    vibe: row.vibe,
    alamat: row.alamat,
    koordinat: [Number(row.latitude), Number(row.longitude)],
    hargaTiket: Number(row.harga_tiket),
    jamBuka: row.jam_buka,
    ringkas: row.ringkas,
    deskripsi: row.deskripsi,
    highlightEditorial: row.highlight_editorial || '',
    gambar: row.gambar_url,
    featured: Boolean(row.featured),
    jumlahUmkm: Number(row.jumlah_umkm || 0)
  };
}

function mapUmkmSummary(row) {
  const jarakMeter = Number(row.jarak_meter || 400);
  return {
    id: row.kode_umkm,
    dbId: row.umkm_id,
    wisataId: row.kode_wisata,
    nama: row.nama_usaha,
    kategori: row.jenis_usaha,
    kabupaten: row.kabupaten,
    jarakMeter,
    jarakKm: Number((jarakMeter / 1000).toFixed(2)),
    walkingMinutes: calcWalkingMinutes(jarakMeter),
    ruteCatatan: row.rute_catatan || '',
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
    status: row.status_mitra
  };
}

function mapGuideRow(g) {
  return {
    id: g.kode_guide,
    dbId: g.guide_id,
    nama: g.nama,
    wilayah: g.wilayah_tugas,
    kabupaten: g.kabupaten,
    koridor: g.koridor,
    pengalaman: g.pengalaman,
    bahasa: String(g.bahasa_dikuasai || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    spesialisasi: g.spesialisasi,
    tarifPerSesi: Number(g.tarif_per_sesi),
    rating: Number(g.rating),
    noWa: g.no_wa,
    inisial: g.inisial,
    foto: g.foto_url || ''
  };
}

async function getAllWisata(filters = {}) {
  const { kabupaten, koridor, vibe, jamTerbaik, kategori, budget, featured, q } = filters;
  const conditions = [];
  const params = [];

  if (kabupaten && kabupaten !== 'Semua') {
    conditions.push('dw.kabupaten = ?');
    params.push(kabupaten);
  }
  if (koridor && koridor !== 'Semua') {
    conditions.push('dw.koridor = ?');
    params.push(koridor);
  }
  if (vibe && vibe !== 'Semua') {
    conditions.push('dw.vibe = ?');
    params.push(vibe);
  }
  if (jamTerbaik && jamTerbaik !== 'Semua') {
    conditions.push('dw.jam_terbaik = ?');
    params.push(jamTerbaik);
  }
  if (kategori && kategori !== 'Semua') {
    conditions.push('LOWER(kw.nama_kategori) = LOWER(?)');
    params.push(kategori);
  }
  if (featured === '1' || featured === 'true' || featured === true) {
    conditions.push('dw.featured = 1');
  }
  if (budget && budget !== 'semua') {
    if (budget === 'gratis') {
      conditions.push('dw.harga_tiket = 0');
    } else if (budget === 'hemat') {
      conditions.push('dw.harga_tiket <= 20000');
    } else if (budget === 'menengah') {
      conditions.push('dw.harga_tiket > 20000 AND dw.harga_tiket <= 50000');
    } else if (budget === 'eksklusif') {
      conditions.push('dw.harga_tiket > 50000');
    }
  }
  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(dw.nama_wisata) LIKE ? OR LOWER(dw.wilayah) LIKE ? OR LOWER(dw.kabupaten) LIKE ? OR LOWER(dw.koridor) LIKE ? OR LOWER(dw.ringkas) LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await query(
    `SELECT dw.destinasi_id, dw.kode_wisata, dw.nama_wisata, dw.wilayah, dw.kabupaten,
            dw.koridor, dw.jam_terbaik, dw.vibe, dw.alamat, dw.latitude, dw.longitude,
            dw.harga_tiket, dw.jam_buka, dw.ringkas, dw.deskripsi, dw.highlight_editorial,
            dw.gambar_url, dw.featured, kw.nama_kategori,
            COUNT(CASE WHEN u.status_mitra = 'verified' THEN 1 END) AS jumlah_umkm
     FROM destinasi_wisata dw
     JOIN kategori_wisata kw ON dw.kategori_id = kw.kategori_id
     LEFT JOIN wisata_umkm_sekitar wus ON dw.destinasi_id = wus.destinasi_id
     LEFT JOIN umkm u ON wus.umkm_id = u.umkm_id
     ${whereClause}
     GROUP BY dw.destinasi_id
     ORDER BY dw.featured DESC, dw.destinasi_id ASC`,
    params
  );

  return rows.map(mapWisataRow);
}

async function getWisataByKode(kodeWisata) {
  const rows = await query(
    `SELECT dw.destinasi_id, dw.kode_wisata, dw.nama_wisata, dw.wilayah, dw.kabupaten,
            dw.koridor, dw.jam_terbaik, dw.vibe, dw.alamat, dw.latitude, dw.longitude,
            dw.harga_tiket, dw.jam_buka, dw.ringkas, dw.deskripsi, dw.highlight_editorial,
            dw.gambar_url, dw.featured, kw.nama_kategori
     FROM destinasi_wisata dw
     JOIN kategori_wisata kw ON dw.kategori_id = kw.kategori_id
     WHERE dw.kode_wisata = ?
     LIMIT 1`,
    [kodeWisata]
  );

  if (!rows[0]) {
    throw new AppError(404, 'Destinasi wisata tidak ditemukan.');
  }

  const dest = rows[0];

  const [nearbyRows, guideRows, relatedPaketRows] = await Promise.all([
    query(
      `SELECT u.*, wus.jarak_meter, wus.rute_catatan, ? AS kode_wisata
       FROM wisata_umkm_sekitar wus
       JOIN umkm u ON wus.umkm_id = u.umkm_id
       WHERE wus.destinasi_id = ? AND u.status_mitra = 'verified'
       ORDER BY wus.jarak_meter ASC`,
      [dest.kode_wisata, dest.destinasi_id]
    ),
    query(
      `SELECT *
       FROM tour_guide
       WHERE koridor = ? OR kabupaten = ?
       ORDER BY (koridor = ?) DESC, rating DESC
       LIMIT 3`,
      [dest.koridor, dest.kabupaten, dest.koridor]
    ),
    query(
      `SELECT DISTINCT pw.kode_paket, pw.nama_paket, pw.koridor, pw.tier_budget, pw.harga_paket, pw.durasi, pw.diskon_label
       FROM paket_wisata pw
       LEFT JOIN paket_rute_stop prs ON pw.paket_id = prs.paket_id
       WHERE pw.koridor = ? OR prs.destinasi_id = ?
       ORDER BY pw.harga_paket ASC`,
      [dest.koridor, dest.destinasi_id]
    )
  ]);

  const umkmList = await attachProduk(nearbyRows.map(mapUmkmSummary));

  return {
    ...mapWisataRow({ ...dest, jumlah_umkm: umkmList.length }),
    umkmList,
    recommendedGuides: guideRows.map(mapGuideRow),
    relatedPackages: relatedPaketRows.map((p) => ({
      id: p.kode_paket,
      nama: p.nama_paket,
      koridor: p.koridor,
      tierBudget: p.tier_budget,
      harga: Number(p.harga_paket),
      durasi: p.durasi,
      diskonLabel: p.diskon_label
    }))
  };
}

module.exports = {
  getAllWisata,
  getWisataByKode
};
