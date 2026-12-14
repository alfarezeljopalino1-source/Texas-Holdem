const { query } = require('../db/pool');

async function listGuides({ koridor, kabupaten } = {}) {
  const conditions = [];
  const params = [];

  if (koridor && koridor !== 'Semua') {
    conditions.push('koridor = ?');
    params.push(koridor);
  }
  if (kabupaten && kabupaten !== 'Semua') {
    conditions.push('kabupaten = ?');
    params.push(kabupaten);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await query(
    `SELECT guide_id, kode_guide, nama, wilayah_tugas, kabupaten, koridor, pengalaman,
            bahasa_dikuasai, spesialisasi, tarif_per_sesi, rating, no_wa, inisial, foto_url
     FROM tour_guide
     ${whereClause}
     ORDER BY guide_id ASC`,
    params
  );

  return rows.map((g) => ({
    id: g.kode_guide,
    dbId: g.guide_id,
    nama: g.nama,
    wilayah: g.wilayah_tugas,
    kabupaten: g.kabupaten,
    koridor: g.koridor,
    pengalaman: g.pengalaman,
    bahasa: String(g.bahasa_dikuasai)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    spesialisasi: g.spesialisasi,
    tarifPerSesi: Number(g.tarif_per_sesi),
    rating: Number(g.rating),
    noWa: g.no_wa,
    inisial: g.inisial,
    foto: g.foto_url || ''
  }));
}

module.exports = {
  listGuides
};
