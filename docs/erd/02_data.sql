-- 02_data.sql — Data Contoh Proyek Kelompok Texas Holdem Tour (P21)
-- Jalankan setelah 01_skema.sql pada basis data kosong.
USE texas_holdem_tour;

-- 1. kategori_wisata (5 baris)
INSERT INTO kategori_wisata (kategori_id, nama_kategori, deskripsi) VALUES
 (1, 'Budaya', 'Istana, keraton, dan warisan budaya hidup masyarakat Yogyakarta'),
 (2, 'Sejarah', 'Bangunan bersejarah kerajaan Mataram hingga era kolonial'),
 (3, 'Candi & Arkeologi', 'Kompleks candi kuno Hindu-Buddha di wilayah DIY'),
 (4, 'Kerajinan', 'Sentra perajin batik tulis, perak, dan kriya tradisional'),
 (5, 'Alam & Pedesaan', NULL);

-- 2. destinasi_wisata (5 baris; wisata-05 sengaja belum memiliki UMKM sekitar & paket)
INSERT INTO destinasi_wisata (destinasi_id, kode_wisata, nama_wisata, wilayah, alamat, latitude, longitude, harga_tiket, jam_buka, kategori_id) VALUES
 (1, 'wisata-01', 'Keraton Ngayogyakarta Hadiningrat', 'Kota Yogyakarta', 'Jl. Rotowijayan Blok No. 1, Panembahan, Kraton, Kota Yogyakarta', -7.805284, 110.364203, 15000, '08.30 - 14.00 WIB', 1),
 (2, 'wisata-02', 'Istana Air Taman Sari', 'Kota Yogyakarta', 'Patehan, Kecamatan Kraton, Kota Yogyakarta', -7.810067, 110.359337, 15000, '09.00 - 15.00 WIB', 2),
 (3, 'wisata-03', 'Kompleks Candi Prambanan', 'Sleman', 'Jl. Raya Solo - Yogyakarta No. 16, Bokoharjo, Prambanan, Sleman', -7.752021, 110.491467, 50000, '06.30 - 17.00 WIB', 3),
 (4, 'wisata-04', 'Kampung Wisata Kotagede', 'Kota Yogyakarta', 'Purbayan, Kemantren Kotagede, Kota Yogyakarta', -7.828640, 110.399910, 0, '08.00 - 20.00 WIB', 4),
 (5, 'wisata-05', 'Desa Wisata Pentingsari', 'Sleman', 'Pentingsari, Umbulharjo, Cangkringan, Sleman', -7.638200, 110.427500, 10000, '07.00 - 17.00 WIB', 5);

-- 3. umkm (12 baris dari data/umkm.json; sebagian sengaja belum masuk paket kupon & 1 tautan_maps NULL)
INSERT INTO umkm (umkm_id, kode_umkm, nama_usaha, jenis_usaha, alamat, latitude, longitude, menu_unggulan, harga_rata_rata, no_wa, tautan_maps, status_mitra) VALUES
 (1,  'umkm-01', 'Warung Gudeg Mbok Lindu Wijilan', 'Kuliner', 'Jl. Wijilan No. 167, Panembahan, Kraton', -7.806120, 110.368450, 'Nasi Gudeg Krecek Telur Bebek', 24000, '6281227001101', 'https://maps.google.com/?q=-7.806120,110.368450', 'verified'),
 (2,  'umkm-02', 'Es Gosrok & Wedang Ronde Pak Harjo', 'Kuliner', 'Jl. Rotowijayan No. 24, Kadipaten, Kraton', -7.804150, 110.362180, 'Es Gosrok Gula Jawa & Wedang Ronde', 10000, '6281227001102', 'https://maps.google.com/?q=-7.804150,110.362180', 'verified'),
 (3,  'umkm-03', 'Sanggar Batik Tulis Sastro Kraton', 'Kerajinan', 'Jl. Siliran Lor No. 12, Panembahan, Kraton', -7.807540, 110.365220, 'Kain Batik Tulis Motif Parang', 85000, '6281227001103', 'https://maps.google.com/?q=-7.807540,110.365220', 'verified'),
 (4,  'umkm-04', 'Warung Brongkos Handayani Alun-Alun', 'Kuliner', 'Jl. Gading No. 2, Patehan, Kraton', -7.812420, 110.363120, 'Nasi Brongkos Koyor Sapi', 22000, '6281227001104', 'https://maps.google.com/?q=-7.812420,110.363120', 'verified'),
 (5,  'umkm-05', 'Bakpia Rumahan Pathok Bu Warni', 'Oleh-oleh', 'Gang Nagan Lor No. 8, Patehan, Kraton', -7.809100, 110.357420, 'Bakpia Kacang Hijau Hangat', 32000, '6281227001105', 'https://maps.google.com/?q=-7.809100,110.357420', 'verified'),
 (6,  'umkm-06', 'Kopi Joss & Angkringan Lik Man Muda', 'Kuliner', 'Jl. Ngasem No. 41, Kadipaten, Kraton', -7.807780, 110.359820, 'Kopi Arang Panas & Sego Kucing', 14000, '6281227001106', 'https://maps.google.com/?q=-7.807780,110.359820', 'verified'),
 (7,  'umkm-07', 'Warung Sego Abang & Baceman Mbah Darmo', 'Kuliner', 'Dusun Klurak Baru, Bokoharjo, Prambanan', -7.755800, 110.487900, 'Sego Abang Lombok Ijo & Tempe Bacem', 18000, '6281227001107', 'https://maps.google.com/?q=-7.755800,110.487900', 'verified'),
 (8,  'umkm-08', 'Kerajinan Batu & Miniatur Candi Pak Slamet', 'Kerajinan', 'Jl. Candi Sewu KM 0.5, Tlogo, Prambanan', -7.746900, 110.493200, 'Miniatur Candi Batu Merapi', 45000, '6281227001108', 'https://maps.google.com/?q=-7.746900,110.493200', 'verified'),
 (9,  'umkm-09', 'Dawet Ayu & Jadah Tempe Ibu Sulastri', 'Kuliner', 'Jl. Raya Jogja-Solo Km 16.5, Kranggan, Prambanan', -7.754200, 110.494500, 'Jadah Tempe Hangat & Dawet Ireng', 12000, '6281227001109', 'https://maps.google.com/?q=-7.754200,110.494500', 'verified'),
 (10, 'umkm-10', 'Kue Kipo & Yangko Tradisional Bu Djito', 'Oleh-oleh', 'Jl. Mondorakan No. 27, Kotagede', -7.829400, 110.398200, 'Kue Kipo Panggang Daun Pisang', 15000, '6281227001110', 'https://maps.google.com/?q=-7.829400,110.398200', 'verified'),
 (11, 'umkm-11', 'Bengkel Perak & Filigree Pak Haryanto', 'Kerajinan', 'Gang Soka No. 5, Purbayan, Kotagede', -7.827800, 110.401400, 'Cincin Perak Filigree Mataram', 120000, '6281227001111', 'https://maps.google.com/?q=-7.827800,110.401400', 'verified'),
 (12, 'umkm-12', 'Kedai Kopi Limasan & Sate Sapi Karang', 'Kuliner', 'Jl. Kemasan No. 32, Prenggan, Kotagede', -7.826600, 110.398900, 'Sate Sapi Empuk & Kopi Merapi', 28000, '6281227001112', NULL, 'pending');

-- 4. wisata_umkm_sekitar (13 baris, >= 8 baris jembatan; sebagian rute_catatan NULL)
INSERT INTO wisata_umkm_sekitar (destinasi_id, umkm_id, jarak_meter, rute_catatan) VALUES
 (1, 1,  400, 'Jalan kaki ke timur menyusuri Jl. Wijilan'),
 (1, 2,  300, 'Tepat di utara Alun-alun Utara dekat pintu masuk'),
 (1, 3,  500, 'Masuk gang Siliran Lor sisi selatan benteng'),
 (1, 4,  600, 'Arah selatan dekat Plengkung Gading'),
 (2, 4,  450, 'Jalan kaki lewat Jl. Gading dari gerbang belakang'),
 (2, 5,  400, 'Gang Nagan Lor sebelah barat kolam Taman Sari'),
 (2, 6,  500, 'Menuju Pasar Ngasem ke arah barat laut'),
 (3, 7,  600, 'Keluar gerbang barat menuju Dusun Klurak Baru'),
 (3, 8,  800, 'Arah utara sepanjang Jl. Candi Sewu'),
 (3, 9,  400, 'Seberang gerbang utama di Jl. Raya Jogja-Solo'),
 (4, 10, 200, 'Masuk Jl. Mondorakan dekat Pasar Legi Kotagede'),
 (4, 11, 300, NULL),
 (4, 12, 400, NULL);

-- 5. paket_wisata (5 baris; pkt-05 sengaja belum pernah dibooking)
INSERT INTO paket_wisata (paket_id, kode_paket, nama_paket, tier_budget, harga_paket, durasi, destinasi_id) VALUES
 (1, 'pkt-01', 'Jejak Rasa Kraton & Wijilan', 'hemat', 75000, 'Setengah Hari (4 Jam)', 1),
 (2, 'pkt-02', 'Misteri Lorong Taman Sari & Kopi Malam', 'hemat', 90000, 'Setengah Hari (5 Jam)', 2),
 (3, 'pkt-03', 'Eksplorasi Mataram & Perak Kotagede', 'menengah', 145000, '1 Hari Penuh (7 Jam)', 4),
 (4, 'pkt-04', 'Senja Prambanan & Kuliner Pedesaan Sleman', 'eksklusif', 265000, '1 Hari Penuh (8 Jam)', 3),
 (5, 'pkt-05', 'Jelajah Pagi Kampung Batik Taman Sari', 'menengah', 125000, 'Setengah Hari (4 Jam)', 2);

-- 6. paket_kupon_umkm (10 baris, >= 8 baris jembatan; umkm-03 dan umkm-04 sengaja belum masuk kupon paket)
INSERT INTO paket_kupon_umkm (paket_id, umkm_id, kode_kupon, diskon_persen) VALUES
 (1, 1,  'KRATON-GUD15', 15),
 (1, 2,  'KRATON-RND20', 20),
 (2, 5,  'TAMAN-BKP15', 15),
 (2, 6,  'TAMAN-KPI20', 20),
 (3, 10, 'KOTA-KIP15', 15),
 (3, 11, 'KOTA-PRK10', 10),
 (3, 12, 'KOTA-SAT15', 15),
 (4, 7,  'PRAMB-SEG15', 15),
 (4, 8,  'PRAMB-CND15', 15),
 (4, 9,  'PRAMB-DWT20', 20);

-- 7. tour_guide (5 baris; guide-05 sengaja belum pernah ditugaskan di booking)
INSERT INTO tour_guide (guide_id, kode_guide, nama, wilayah_tugas, bahasa_dikuasai, tarif_per_sesi, no_wa) VALUES
 (1, 'guide-01', 'Bagas Pratomo', 'Kraton & Taman Sari', 'Indonesia, Inggris, Jawa Krama', 120000, '6281392001001'),
 (2, 'guide-02', 'Sekar Ayuningtyas', 'Kotagede Heritage', 'Indonesia, Inggris, Belanda Dasar', 135000, '6281392001002'),
 (3, 'guide-03', 'Dimas Prasetyo', 'Prambanan & Sleman Timur', 'Indonesia, Inggris, Jepang Dasar', 150000, '6281392001003'),
 (4, 'guide-04', 'Raras Wulandari', 'Kraton & Malioboro Selatan', 'Indonesia, Inggris', 110000, '6281392001004'),
 (5, 'guide-05', 'Agung Nugroho', 'Cangkringan & Merapi', 'Indonesia, Jawa', 125000, '6281392001005');

-- 8. wisatawan (5 baris; wisatawan 5 kota_asal NULL & belum pernah booking)
INSERT INTO wisatawan (wisatawan_id, nama, email, no_wa, kota_asal) VALUES
 (1, 'Rinda Aditia', 'rinda@uii.ac.id', '6281234567890', 'Jambi'),
 (2, 'Naufal Hakim', 'naufal.hakim@gmail.com', '6281234567891', 'Bandung'),
 (3, 'Clarissa Putri', 'clarissa.putri@yahoo.com', '6281234567892', 'Jakarta'),
 (4, 'Bima Pratama', 'bima.pratama@gmail.com', '6281234567893', 'Surabaya'),
 (5, 'Salsa Maharani', 'salsa.m@gmail.com', '6281234567894', NULL);

-- 9. booking_paket (6 baris; booking 4 guide_id NULL & beberapa catatan_khusus NULL)
INSERT INTO booking_paket (booking_id, kode_booking, wisatawan_id, paket_id, guide_id, tanggal_kunjungan, jumlah_orang, total_bayar, status_booking, catatan_khusus) VALUES
 (1, 'TH-YOG-8901', 1, 1, 1, '2026-12-10', 2, 150000, 'confirmed', 'Minta rute jalan kaki santai'),
 (2, 'TH-YOG-8902', 2, 3, 2, '2026-12-12', 4, 580000, 'confirmed', NULL),
 (3, 'TH-YOG-8903', 3, 4, 3, '2026-12-15', 3, 795000, 'selesai', 'Ada peserta vegetarian'),
 (4, 'TH-YOG-8904', 1, 2, NULL, '2026-12-18', 2, 180000, 'confirmed', NULL),
 (5, 'TH-YOG-8905', 4, 1, 4, '2026-12-20', 5, 375000, 'pending', 'Rombongan keluarga'),
 (6, 'TH-YOG-8906', 2, 4, 3, '2026-12-22', 2, 530000, 'confirmed', NULL);
