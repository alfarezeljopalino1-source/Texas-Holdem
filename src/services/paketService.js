const { query } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');

function mapGuide(g) {
  if (!g) return null;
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

async function hydratePackages(paketRows) {
  if (paketRows.length === 0) return [];

  const [fasilitasRows, stopRows, couponRows, guideRows] = await Promise.all([
    query(`
      SELECT paket_id, deskripsi
      FROM paket_fasilitas
      ORDER BY paket_id ASC, urutan ASC
    `),
    query(`
      SELECT prs.paket_id, prs.urutan, prs.waktu_slot, prs.jam_label, prs.catatan_rute,
             dw.kode_wisata, dw.nama_wisata, dw.kabupaten, dw.latitude, dw.longitude,
             dw.harga_tiket, dw.jam_buka, dw.vibe, dw.gambar_url
      FROM paket_rute_stop prs
      JOIN destinasi_wisata dw ON prs.destinasi_id = dw.destinasi_id
      ORDER BY prs.paket_id ASC, prs.urutan ASC
    `),
    query(`
      SELECT pku.paket_id, pku.kode_kupon, pku.diskon_persen,
             u.kode_umkm, u.nama_usaha, u.jenis_usaha, u.menu_unggulan, u.harga_rata_rata, u.kabupaten, u.alamat
      FROM paket_kupon_umkm pku
      JOIN umkm u ON pku.umkm_id = u.umkm_id
      ORDER BY pku.paket_id ASC, pku.diskon_persen DESC
    `),
    query(`SELECT * FROM tour_guide ORDER BY guide_id ASC`)
  ]);

  const fasilitasByPaket = new Map();
  for (const row of fasilitasRows) {
    if (!fasilitasByPaket.has(row.paket_id)) fasilitasByPaket.set(row.paket_id, []);
    fasilitasByPaket.get(row.paket_id).push(row.deskripsi);
  }

  const stopsByPaket = new Map();
  for (const row of stopRows) {
    if (!stopsByPaket.has(row.paket_id)) stopsByPaket.set(row.paket_id, []);
    stopsByPaket.get(row.paket_id).push({
      urutan: Number(row.urutan),
      waktuSlot: row.waktu_slot,
      jamLabel: row.jam_label,
      wisataId: row.kode_wisata,
      namaWisata: row.nama_wisata,
      kabupaten: row.kabupaten,
      koordinat: [Number(row.latitude), Number(row.longitude)],
      hargaTiket: Number(row.harga_tiket),
      jamBuka: row.jam_buka,
      vibe: row.vibe,
      gambar: row.gambar_url,
      catatanRute: row.catatan_rute
    });
  }

  const couponsByPaket = new Map();
  for (const row of couponRows) {
    if (!couponsByPaket.has(row.paket_id)) couponsByPaket.set(row.paket_id, []);
    couponsByPaket.get(row.paket_id).push({
      kodeKupon: row.kode_kupon,
      diskonPersen: Number(row.diskon_persen),
      umkmId: row.kode_umkm,
      namaUmkm: row.nama_usaha,
      kategori: row.jenis_usaha,
      menuAndalan: row.menu_unggulan,
      hargaRataRata: Number(row.harga_rata_rata),
      kabupaten: row.kabupaten,
      alamat: row.alamat
    });
  }

  const guideByKoridor = new Map();
  for (const g of guideRows) {
    if (!guideByKoridor.has(g.koridor)) {
      guideByKoridor.set(g.koridor, mapGuide(g));
    }
  }

  return paketRows.map((p) => {
    const stops = stopsByPaket.get(p.paket_id) || [];
    return {
      id: p.kode_paket,
      dbId: p.paket_id,
      nama: p.nama_paket,
      koridor: p.koridor,
      kabupaten: p.kabupaten,
      kategori: p.kategori_paket,
      tierBudget: p.tier_budget,
      durasiTipe: p.durasi_tipe || 'full-day',
      harga: Number(p.harga_paket),
      estimasiMakan: Number(p.estimasi_makan || 45000),
      rataDiskonPersen: Number(p.rata_diskon_persen || 15),
      durasi: p.durasi,
      wisataId: p.kode_wisata,
      wisataUtama: p.nama_wisata,
      diskonLabel: p.diskon_label,
      kuponPrefix: p.kupon_prefix,
      ringkasan: p.ringkasan || '',
      termasukInfo: p.termasuk_info || 'Tiket masuk destinasi rute & E-Kupon diskon mitra UMKM.',
      tidakTermasukInfo: p.tidak_termasuk_info || 'Transportasi pribadi/sewa & makan di lokasi.',
      gambar: p.gambar_url,
      fasilitas: fasilitasByPaket.get(p.paket_id) || [],
      stops,
      polyline: stops.map((s) => s.koordinat),
      coupons: couponsByPaket.get(p.paket_id) || [],
      guide: guideByKoridor.get(p.koridor) || mapGuide(guideRows[0])
    };
  });
}

async function listPaket({ tier, durasi, kategori, koridor, kabupaten } = {}) {
  const conditions = [];
  const params = [];

  if (tier && tier !== 'semua') {
    conditions.push('pw.tier_budget = ?');
    params.push(tier);
  }
  if (durasi && durasi !== 'semua') {
    conditions.push('pw.durasi_tipe = ?');
    params.push(durasi);
  }
  if (kategori && kategori !== 'Semua') {
    conditions.push('LOWER(pw.kategori_paket) = LOWER(?)');
    params.push(kategori);
  }
  if (koridor && koridor !== 'Semua') {
    conditions.push('pw.koridor = ?');
    params.push(koridor);
  }
  if (kabupaten && kabupaten !== 'Semua') {
    conditions.push('pw.kabupaten = ?');
    params.push(kabupaten);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const paketRows = await query(
    `SELECT pw.*, dw.nama_wisata, dw.kode_wisata
     FROM paket_wisata pw
     JOIN destinasi_wisata dw ON pw.destinasi_id = dw.destinasi_id
     ${whereClause}
     ORDER BY pw.paket_id ASC`,
    params
  );

  return hydratePackages(paketRows);
}

async function getPaketByKode(kodePaket) {
  const rows = await query(
    `SELECT pw.*, dw.nama_wisata, dw.kode_wisata
     FROM paket_wisata pw
     JOIN destinasi_wisata dw ON pw.destinasi_id = dw.destinasi_id
     WHERE pw.kode_paket = ?
     LIMIT 1`,
    [kodePaket]
  );

  if (!rows[0]) {
    throw new AppError(404, 'Paket koridor tidak ditemukan.');
  }

  const hydrated = await hydratePackages(rows);
  return hydrated[0];
}

module.exports = {
  listPaket,
  getPaketByKode
};
