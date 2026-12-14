-- 01_skema.sql — Basis Data Proyek Kelompok Texas Holdem Tour (P20)
-- Sistem Pemetaan & Promosi Digital Terpadu UMKM Kawasan Wisata Yogyakarta

DROP DATABASE IF EXISTS texas_holdem_tour;
CREATE DATABASE IF NOT EXISTS texas_holdem_tour DEFAULT CHARACTER SET utf8mb4;
USE texas_holdem_tour;

-- 1. kategori_wisata (Tabel induk)
CREATE TABLE kategori_wisata (
  kategori_id   INT NOT NULL AUTO_INCREMENT,
  nama_kategori VARCHAR(60) NOT NULL,
  deskripsi     VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (kategori_id),
  UNIQUE KEY uq_kategori_nama (nama_kategori)
) ENGINE=InnoDB;

-- 2. destinasi_wisata (FK -> kategori_wisata)
CREATE TABLE destinasi_wisata (
  destinasi_id  INT NOT NULL AUTO_INCREMENT,
  kode_wisata   VARCHAR(20) NOT NULL,
  nama_wisata   VARCHAR(120) NOT NULL,
  wilayah       VARCHAR(80) NOT NULL,
  alamat        VARCHAR(200) NOT NULL,
  latitude      DECIMAL(9,6) NOT NULL,
  longitude     DECIMAL(9,6) NOT NULL,
  harga_tiket   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  jam_buka      VARCHAR(50) NOT NULL,
  kategori_id   INT NOT NULL,
  PRIMARY KEY (destinasi_id),
  UNIQUE KEY uq_destinasi_kode (kode_wisata),
  CONSTRAINT chk_harga_tiket CHECK (harga_tiket >= 0),
  CONSTRAINT fk_destinasi_kategori
    FOREIGN KEY (kategori_id) REFERENCES kategori_wisata (kategori_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 3. umkm (Tabel induk mitra UMKM; mendukung status verifikasi)
CREATE TABLE umkm (
  umkm_id         INT NOT NULL AUTO_INCREMENT,
  kode_umkm       VARCHAR(20) NOT NULL,
  nama_usaha      VARCHAR(120) NOT NULL,
  jenis_usaha     ENUM('Kuliner', 'Kerajinan', 'Oleh-oleh') NOT NULL,
  alamat          VARCHAR(200) NOT NULL,
  latitude        DECIMAL(9,6) NOT NULL,
  longitude       DECIMAL(9,6) NOT NULL,
  menu_unggulan   VARCHAR(150) NOT NULL,
  harga_rata_rata DECIMAL(10,2) NOT NULL,
  no_wa           VARCHAR(20) NOT NULL,
  tautan_maps     VARCHAR(255) DEFAULT NULL,
  status_mitra    ENUM('pending', 'verified') NOT NULL DEFAULT 'verified',
  PRIMARY KEY (umkm_id),
  UNIQUE KEY uq_umkm_kode (kode_umkm),
  CONSTRAINT chk_harga_umkm CHECK (harga_rata_rata >= 0)
) ENGINE=InnoDB;

-- 4. wisata_umkm_sekitar (Tabel jembatan M:N destinasi_wisata <-> umkm)
CREATE TABLE wisata_umkm_sekitar (
  destinasi_id INT NOT NULL,
  umkm_id      INT NOT NULL,
  jarak_meter  INT NOT NULL,
  rute_catatan VARCHAR(200) DEFAULT NULL,
  PRIMARY KEY (destinasi_id, umkm_id),
  CONSTRAINT chk_jarak_meter CHECK (jarak_meter >= 0),
  CONSTRAINT fk_wus_destinasi
    FOREIGN KEY (destinasi_id) REFERENCES destinasi_wisata (destinasi_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_wus_umkm
    FOREIGN KEY (umkm_id) REFERENCES umkm (umkm_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 5. paket_wisata (FK -> destinasi_wisata)
CREATE TABLE paket_wisata (
  paket_id     INT NOT NULL AUTO_INCREMENT,
  kode_paket   VARCHAR(20) NOT NULL,
  nama_paket   VARCHAR(150) NOT NULL,
  tier_budget  ENUM('hemat', 'menengah', 'eksklusif') NOT NULL,
  harga_paket  DECIMAL(10,2) NOT NULL,
  durasi       VARCHAR(60) NOT NULL,
  destinasi_id INT NOT NULL,
  PRIMARY KEY (paket_id),
  UNIQUE KEY uq_paket_kode (kode_paket),
  CONSTRAINT chk_harga_paket CHECK (harga_paket >= 0),
  CONSTRAINT fk_paket_destinasi
    FOREIGN KEY (destinasi_id) REFERENCES destinasi_wisata (destinasi_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 6. paket_kupon_umkm (Tabel jembatan M:N paket_wisata <-> umkm dengan kode_kupon unik)
CREATE TABLE paket_kupon_umkm (
  paket_id      INT NOT NULL,
  umkm_id       INT NOT NULL,
  kode_kupon    VARCHAR(30) NOT NULL,
  diskon_persen TINYINT NOT NULL,
  PRIMARY KEY (paket_id, umkm_id),
  UNIQUE KEY uq_kode_kupon (kode_kupon),
  CONSTRAINT chk_diskon_persen CHECK (diskon_persen BETWEEN 1 AND 100),
  CONSTRAINT fk_pku_paket
    FOREIGN KEY (paket_id) REFERENCES paket_wisata (paket_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pku_umkm
    FOREIGN KEY (umkm_id) REFERENCES umkm (umkm_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 7. tour_guide (Tabel induk pemandu lokal)
CREATE TABLE tour_guide (
  guide_id       INT NOT NULL AUTO_INCREMENT,
  kode_guide     VARCHAR(20) NOT NULL,
  nama           VARCHAR(100) NOT NULL,
  wilayah_tugas  VARCHAR(100) NOT NULL,
  bahasa_dikuasai VARCHAR(120) NOT NULL,
  tarif_per_sesi DECIMAL(10,2) NOT NULL,
  no_wa          VARCHAR(20) NOT NULL,
  PRIMARY KEY (guide_id),
  UNIQUE KEY uq_guide_kode (kode_guide),
  CONSTRAINT chk_tarif_guide CHECK (tarif_per_sesi >= 0)
) ENGINE=InnoDB;

-- 8. wisatawan (Tabel induk pemesan/pengguna)
CREATE TABLE wisatawan (
  wisatawan_id INT NOT NULL AUTO_INCREMENT,
  nama         VARCHAR(100) NOT NULL,
  email        VARCHAR(120) NOT NULL,
  no_wa        VARCHAR(20) NOT NULL,
  kota_asal    VARCHAR(80) DEFAULT NULL,
  PRIMARY KEY (wisatawan_id),
  UNIQUE KEY uq_wisatawan_email (email)
) ENGINE=InnoDB;

-- 9. booking_paket (FK -> wisatawan, paket_wisata, tour_guide boleh NULL untuk paket mandiri)
CREATE TABLE booking_paket (
  booking_id        INT NOT NULL AUTO_INCREMENT,
  kode_booking      VARCHAR(30) NOT NULL,
  wisatawan_id      INT NOT NULL,
  paket_id          INT NOT NULL,
  guide_id          INT DEFAULT NULL,
  tanggal_kunjungan DATE NOT NULL,
  jumlah_orang      INT NOT NULL,
  total_bayar       DECIMAL(12,2) NOT NULL,
  status_booking    ENUM('pending', 'confirmed', 'selesai') NOT NULL DEFAULT 'confirmed',
  catatan_khusus    VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (booking_id),
  UNIQUE KEY uq_kode_booking (kode_booking),
  CONSTRAINT chk_jumlah_orang CHECK (jumlah_orang > 0),
  CONSTRAINT chk_total_bayar CHECK (total_bayar >= 0),
  CONSTRAINT fk_booking_wisatawan
    FOREIGN KEY (wisatawan_id) REFERENCES wisatawan (wisatawan_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_booking_paket
    FOREIGN KEY (paket_id) REFERENCES paket_wisata (paket_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_booking_guide
    FOREIGN KEY (guide_id) REFERENCES tour_guide (guide_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
