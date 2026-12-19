USE texas_holdem_tour;

SELECT u.nama_usaha,
       u.jenis_usaha,
       u.menu_unggulan,
       u.harga_rata_rata,
       wus.jarak_meter,
       wus.rute_catatan
FROM destinasi_wisata dw
JOIN wisata_umkm_sekitar wus ON dw.destinasi_id = wus.destinasi_id
JOIN umkm u ON wus.umkm_id = u.umkm_id
WHERE dw.nama_wisata = 'Keraton Ngayogyakarta Hadiningrat'
  AND u.status_mitra = 'verified'
ORDER BY wus.jarak_meter ASC;

SELECT bp.kode_booking,
       w.nama AS nama_wisatawan,
       pw.nama_paket,
       COALESCE(tg.nama, 'Mandiri (Tanpa Guide)') AS nama_guide,
       bp.tanggal_kunjungan,
       bp.jumlah_orang,
       bp.total_bayar,
       bp.status_booking
FROM booking_paket bp
JOIN wisatawan w ON bp.wisatawan_id = w.wisatawan_id
JOIN paket_wisata pw ON bp.paket_id = pw.paket_id
LEFT JOIN tour_guide tg ON bp.guide_id = tg.guide_id
ORDER BY bp.tanggal_kunjungan ASC;

SELECT pw.nama_paket,
       pw.harga_paket,
       pku.kode_kupon,
       pku.diskon_persen,
       u.nama_usaha,
       u.jenis_usaha
FROM paket_wisata pw
JOIN paket_kupon_umkm pku ON pw.paket_id = pku.paket_id
JOIN umkm u ON pku.umkm_id = u.umkm_id
WHERE pw.tier_budget = 'hemat'
ORDER BY pw.harga_paket ASC, pku.diskon_persen DESC;

SELECT u.umkm_id,
       u.kode_umkm,
       u.nama_usaha,
       u.jenis_usaha,
       u.status_mitra
FROM umkm u
LEFT JOIN paket_kupon_umkm pku ON u.umkm_id = pku.umkm_id
WHERE pku.paket_id IS NULL;

SELECT dw.nama_wisata,
       kw.nama_kategori,
       COUNT(wus.umkm_id) AS jumlah_umkm,
       MIN(wus.jarak_meter) AS jarak_terdekat_m
FROM destinasi_wisata dw
JOIN kategori_wisata kw ON dw.kategori_id = kw.kategori_id
JOIN wisata_umkm_sekitar wus ON dw.destinasi_id = wus.destinasi_id
GROUP BY dw.destinasi_id, dw.nama_wisata, kw.nama_kategori
HAVING COUNT(wus.umkm_id) >= 3
ORDER BY jumlah_umkm DESC, jarak_terdekat_m ASC;

SELECT pw.kode_paket,
       pw.nama_paket,
       pw.tier_budget,
       pw.harga_paket
FROM paket_wisata pw
WHERE pw.harga_paket < (SELECT AVG(harga_paket) FROM paket_wisata)
ORDER BY pw.harga_paket ASC;

SELECT w.wisatawan_id,
       w.nama,
       w.email,
       w.kota_asal
FROM wisatawan w
WHERE w.wisatawan_id IN (
    SELECT bp.wisatawan_id
    FROM booking_paket bp
    WHERE bp.paket_id IN (
        SELECT pw.paket_id
        FROM paket_wisata pw
        WHERE pw.destinasi_id IN (
            SELECT dw.destinasi_id
            FROM destinasi_wisata dw
            WHERE dw.kategori_id IN (
                SELECT kw.kategori_id
                FROM kategori_wisata kw
                WHERE kw.nama_kategori = 'Candi & Arkeologi'
            )
        )
    )
);
