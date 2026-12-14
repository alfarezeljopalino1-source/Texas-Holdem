-- 03_query.sql — Query Bisnis Proyek Kelompok Texas Holdem Tour (P21)
-- Setiap query diawali komentar: pertanyaan bisnis, halaman/fitur pemakai, dan jumlah baris hasil.
USE texas_holdem_tour;

-- Query 1 (Uji jalur US-01: JOIN tiga tabel)
-- Pertanyaan bisnis: UMKM mitra mana saja (status verified) yang berada di sekitar destinasi 'Keraton Ngayogyakarta Hadiningrat' beserta jaraknya?
-- Halaman / fitur: destinasi.html — Seksi "Rekomendasi UMKM Terdekat (Ring-1)"
-- Jumlah baris hasil: 4 baris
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

-- Query 2 (Uji jalur US-03: JOIN empat tabel)
-- Pertanyaan bisnis: Siapa saja wisatawan yang memesan paket wisata, paket apa yang dipesan, siapa pemandu lokalnya (jika ada), dan berapa total bayarnya?
-- Halaman / fitur: paket.html / Admin Dashboard — Daftar Ringkasan Reservasi & Penugasan Tour Guide
-- Jumlah baris hasil: 6 baris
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

-- Query 3 (UC-02 & UC-03: JOIN tiga tabel)
-- Pertanyaan bisnis: Apa saja kode kupon dan besaran diskon UMKM yang diperoleh wisatawan pada paket wisata bertier 'hemat'?
-- Halaman / fitur: paket.html — Filter Budget Hemat & Kartu Rincian E-Kupon Diskon
-- Jumlah baris hasil: 4 baris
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

-- Query 4 (LEFT JOIN dengan IS NULL)
-- Pertanyaan bisnis: UMKM mana saja yang belum pernah terhubung dalam paket kupon wisata mana pun?
-- Halaman / fitur: Admin Mitra — Daftar UMKM Belum Terpaketkan (Kandidat Paket Baru)
-- Jumlah baris hasil: 2 baris
SELECT u.umkm_id,
       u.kode_umkm,
       u.nama_usaha,
       u.jenis_usaha,
       u.status_mitra
FROM umkm u
LEFT JOIN paket_kupon_umkm pku ON u.umkm_id = pku.umkm_id
WHERE pku.paket_id IS NULL;

-- Query 5 (GROUP BY dan HAVING)
-- Pertanyaan bisnis: Destinasi wisata mana saja yang sudah memiliki minimal 3 gerai UMKM di sekitarnya, dan berapa jarak terdekatnya?
-- Halaman / fitur: index.html — Statistik Sebaran Mitra UMKM per Kawasan Wisata
-- Jumlah baris hasil: 4 baris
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

-- Query 6 (Subquery pembandingan rata-rata)
-- Pertanyaan bisnis: Paket wisata mana yang harganya di bawah rata-rata harga seluruh paket wisata yang tersedia?
-- Halaman / fitur: paket.html — Bagian "Rekomendasi Paket Ekonomis"
-- Jumlah baris hasil: 3 baris
SELECT pw.kode_paket,
       pw.nama_paket,
       pw.tier_budget,
       pw.harga_paket
FROM paket_wisata pw
WHERE pw.harga_paket < (SELECT AVG(harga_paket) FROM paket_wisata)
ORDER BY pw.harga_paket ASC;

-- Query 7 (Subquery bertingkat dengan IN)
-- Pertanyaan bisnis: Siapa saja wisatawan yang pernah memesan paket untuk destinasi wisata berkategori 'Candi & Arkeologi'?
-- Halaman / fitur: Admin / Laporan Minat Wisatawan per Kategori
-- Jumlah baris hasil: 2 baris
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
