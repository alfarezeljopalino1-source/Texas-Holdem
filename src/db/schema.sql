DROP DATABASE IF EXISTS texas_holdem_tour;
CREATE DATABASE texas_holdem_tour
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE texas_holdem_tour;

CREATE TABLE kategori_wisata (
  kategori_id   INT NOT NULL AUTO_INCREMENT,
  nama_kategori VARCHAR(60) NOT NULL,
  deskripsi     VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (kategori_id),
  UNIQUE KEY uq_kategori_nama (nama_kategori)
) ENGINE=InnoDB;

CREATE TABLE destinasi_wisata (
  destinasi_id        INT NOT NULL AUTO_INCREMENT,
  kode_wisata         VARCHAR(20) NOT NULL,
  nama_wisata         VARCHAR(140) NOT NULL,
  wilayah             VARCHAR(80) NOT NULL,
  kabupaten           ENUM('Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo') NOT NULL,
  koridor             VARCHAR(80) NOT NULL,
  jam_terbaik         ENUM('Pagi/Sunrise', 'Siang', 'Sunset', 'Malam') NOT NULL DEFAULT 'Pagi/Sunrise',
  vibe                ENUM('Budaya', 'Kuliner', 'Alam', 'Hidden Gem') NOT NULL DEFAULT 'Budaya',
  alamat              VARCHAR(220) NOT NULL,
  latitude            DECIMAL(9,6) NOT NULL,
  longitude           DECIMAL(9,6) NOT NULL,
  harga_tiket         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  jam_buka            VARCHAR(60) NOT NULL,
  ringkas             VARCHAR(255) NOT NULL,
  deskripsi           TEXT NOT NULL,
  highlight_editorial VARCHAR(180) DEFAULT NULL,
  gambar_url          VARCHAR(255) NOT NULL,
  featured            TINYINT(1) NOT NULL DEFAULT 0,
  kategori_id         INT NOT NULL,
  PRIMARY KEY (destinasi_id),
  UNIQUE KEY uq_destinasi_kode (kode_wisata),
  KEY idx_destinasi_kabupaten (kabupaten),
  KEY idx_destinasi_koridor (koridor),
  KEY idx_destinasi_vibe (vibe, jam_terbaik),
  CONSTRAINT chk_harga_tiket CHECK (harga_tiket >= 0),
  CONSTRAINT fk_destinasi_kategori
    FOREIGN KEY (kategori_id) REFERENCES kategori_wisata (kategori_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE wisatawan (
  wisatawan_id  INT NOT NULL AUTO_INCREMENT,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  auth_provider ENUM('local', 'google') NOT NULL DEFAULT 'local',
  google_sub    VARCHAR(128) DEFAULT NULL,
  avatar_url    VARCHAR(255) DEFAULT NULL,
  peran         ENUM('Wisatawan', 'Mitra UMKM', 'Admin') NOT NULL DEFAULT 'Wisatawan',
  no_wa         VARCHAR(20) NOT NULL DEFAULT '',
  kota_asal     VARCHAR(80) DEFAULT 'Yogyakarta',
  dibuat_pada   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (wisatawan_id),
  UNIQUE KEY uq_wisatawan_email (email),
  UNIQUE KEY uq_wisatawan_google_sub (google_sub)
) ENGINE=InnoDB;

CREATE TABLE user_sessions (
  session_id   VARCHAR(64) NOT NULL,
  wisatawan_id INT NOT NULL,
  expires_at   DATETIME NOT NULL,
  dibuat_pada  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id),
  KEY idx_session_user (wisatawan_id),
  KEY idx_session_exp (expires_at),
  CONSTRAINT fk_session_user
    FOREIGN KEY (wisatawan_id) REFERENCES wisatawan (wisatawan_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE umkm (
  umkm_id         INT NOT NULL AUTO_INCREMENT,
  kode_umkm       VARCHAR(20) NOT NULL,
  nama_usaha      VARCHAR(140) NOT NULL,
  jenis_usaha     ENUM('Kuliner', 'Kerajinan', 'Oleh-oleh', 'Fesyen', 'Jasa Wisata') NOT NULL,
  kabupaten       ENUM('Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo') NOT NULL DEFAULT 'Kota Yogyakarta',
  alamat          VARCHAR(220) NOT NULL,
  latitude        DECIMAL(9,6) NOT NULL,
  longitude       DECIMAL(9,6) NOT NULL,
  menu_unggulan   VARCHAR(160) NOT NULL,
  harga_rata_rata DECIMAL(10,2) NOT NULL,
  diskon_persen   TINYINT NOT NULL DEFAULT 15,
  kode_promo      VARCHAR(30) NOT NULL,
  jam_buka        VARCHAR(60) NOT NULL DEFAULT '08.00 - 20.00 WIB',
  no_wa           VARCHAR(20) NOT NULL,
  tautan_maps     VARCHAR(255) DEFAULT NULL,
  instagram       VARCHAR(160) DEFAULT NULL,
  gambar_url      VARCHAR(255) NOT NULL,
  status_mitra    ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  pemilik_id      INT DEFAULT NULL,
  dibuat_pada     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (umkm_id),
  UNIQUE KEY uq_umkm_kode (kode_umkm),
  KEY idx_umkm_kabupaten (kabupaten),
  CONSTRAINT chk_harga_umkm CHECK (harga_rata_rata >= 0),
  CONSTRAINT chk_umkm_diskon CHECK (diskon_persen BETWEEN 1 AND 100),
  CONSTRAINT fk_umkm_pemilik
    FOREIGN KEY (pemilik_id) REFERENCES wisatawan (wisatawan_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE produk_umkm (
  produk_id   INT NOT NULL AUTO_INCREMENT,
  umkm_id     INT NOT NULL,
  nama_produk VARCHAR(120) NOT NULL,
  harga       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (produk_id),
  KEY idx_produk_umkm (umkm_id),
  CONSTRAINT chk_harga_produk CHECK (harga >= 0),
  CONSTRAINT fk_produk_umkm
    FOREIGN KEY (umkm_id) REFERENCES umkm (umkm_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE wisata_umkm_sekitar (
  destinasi_id INT NOT NULL,
  umkm_id      INT NOT NULL,
  jarak_meter  INT NOT NULL,
  rute_catatan VARCHAR(220) DEFAULT NULL,
  PRIMARY KEY (destinasi_id, umkm_id),
  CONSTRAINT chk_jarak_meter CHECK (jarak_meter >= 0),
  CONSTRAINT fk_wus_destinasi
    FOREIGN KEY (destinasi_id) REFERENCES destinasi_wisata (destinasi_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_wus_umkm
    FOREIGN KEY (umkm_id) REFERENCES umkm (umkm_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE paket_wisata (
  paket_id            INT NOT NULL AUTO_INCREMENT,
  kode_paket          VARCHAR(20) NOT NULL,
  nama_paket          VARCHAR(150) NOT NULL,
  koridor             VARCHAR(80) NOT NULL,
  kabupaten           VARCHAR(60) NOT NULL,
  kategori_paket      VARCHAR(40) NOT NULL,
  tier_budget         ENUM('hemat', 'menengah', 'eksklusif') NOT NULL,
  durasi_tipe         ENUM('half-day', 'full-day') NOT NULL DEFAULT 'full-day',
  harga_paket         DECIMAL(10,2) NOT NULL,
  estimasi_makan      DECIMAL(10,2) NOT NULL DEFAULT 45000.00,
  rata_diskon_persen  TINYINT NOT NULL DEFAULT 15,
  durasi              VARCHAR(60) NOT NULL,
  diskon_label        VARCHAR(80) NOT NULL,
  kupon_prefix        VARCHAR(20) NOT NULL,
  ringkasan           VARCHAR(255) NOT NULL,
  termasuk_info       VARCHAR(220) DEFAULT NULL,
  tidak_termasuk_info VARCHAR(220) DEFAULT NULL,
  gambar_url          VARCHAR(255) NOT NULL,
  destinasi_id        INT NOT NULL,
  PRIMARY KEY (paket_id),
  UNIQUE KEY uq_paket_kode (kode_paket),
  CONSTRAINT chk_harga_paket CHECK (harga_paket >= 0),
  CONSTRAINT fk_paket_destinasi
    FOREIGN KEY (destinasi_id) REFERENCES destinasi_wisata (destinasi_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE paket_rute_stop (
  stop_id      INT NOT NULL AUTO_INCREMENT,
  paket_id     INT NOT NULL,
  urutan       TINYINT NOT NULL,
  waktu_slot   ENUM('Pagi', 'Siang', 'Sore', 'Sunset') NOT NULL,
  jam_label    VARCHAR(40) NOT NULL,
  destinasi_id INT NOT NULL,
  catatan_rute VARCHAR(220) NOT NULL,
  PRIMARY KEY (stop_id),
  KEY idx_stop_paket (paket_id, urutan),
  CONSTRAINT fk_stop_paket
    FOREIGN KEY (paket_id) REFERENCES paket_wisata (paket_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_stop_destinasi
    FOREIGN KEY (destinasi_id) REFERENCES destinasi_wisata (destinasi_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE paket_fasilitas (
  fasilitas_id INT NOT NULL AUTO_INCREMENT,
  paket_id     INT NOT NULL,
  urutan       TINYINT NOT NULL DEFAULT 1,
  deskripsi    VARCHAR(200) NOT NULL,
  PRIMARY KEY (fasilitas_id),
  KEY idx_fasilitas_paket (paket_id, urutan),
  CONSTRAINT fk_fasilitas_paket
    FOREIGN KEY (paket_id) REFERENCES paket_wisata (paket_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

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
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pku_umkm
    FOREIGN KEY (umkm_id) REFERENCES umkm (umkm_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tour_guide (
  guide_id        INT NOT NULL AUTO_INCREMENT,
  kode_guide      VARCHAR(20) NOT NULL,
  nama            VARCHAR(100) NOT NULL,
  wilayah_tugas   VARCHAR(100) NOT NULL,
  kabupaten       VARCHAR(60) NOT NULL,
  koridor         VARCHAR(80) NOT NULL,
  pengalaman      VARCHAR(40) NOT NULL,
  bahasa_dikuasai VARCHAR(140) NOT NULL,
  spesialisasi    VARCHAR(220) NOT NULL,
  tarif_per_sesi  DECIMAL(10,2) NOT NULL,
  rating          DECIMAL(2,1) NOT NULL DEFAULT 4.8,
  no_wa           VARCHAR(20) NOT NULL,
  inisial         VARCHAR(5) NOT NULL,
  foto_url        VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (guide_id),
  UNIQUE KEY uq_guide_kode (kode_guide),
  KEY idx_guide_koridor (koridor, kabupaten),
  CONSTRAINT chk_tarif_guide CHECK (tarif_per_sesi >= 0)
) ENGINE=InnoDB;

CREATE TABLE booking_paket (
  booking_id          INT NOT NULL AUTO_INCREMENT,
  kode_booking        VARCHAR(30) NOT NULL,
  kode_kupon          VARCHAR(30) DEFAULT NULL,
  wisatawan_id        INT DEFAULT NULL,
  paket_id            INT NOT NULL,
  guide_id            INT DEFAULT NULL,
  nama_pemesan        VARCHAR(100) NOT NULL,
  no_wa_pemesan       VARCHAR(20) NOT NULL,
  tanggal_kunjungan   DATE NOT NULL,
  jumlah_orang        INT NOT NULL,
  termasuk_guide      TINYINT(1) NOT NULL DEFAULT 0,
  biaya_guide         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_bayar         DECIMAL(12,2) NOT NULL,
  status_booking      ENUM('pending', 'confirmed', 'selesai') NOT NULL DEFAULT 'pending',
  status_pembayaran   ENUM('unpaid', 'paid', 'expired', 'failed') NOT NULL DEFAULT 'unpaid',
  xendit_qr_id        VARCHAR(80) DEFAULT NULL,
  xendit_reference_id VARCHAR(80) DEFAULT NULL,
  xendit_qr_string    TEXT DEFAULT NULL,
  xendit_expires_at   DATETIME DEFAULT NULL,
  dibayar_pada        DATETIME DEFAULT NULL,
  status_kupon        ENUM('aktif', 'terpakai') NOT NULL DEFAULT 'aktif',
  ditukar_umkm_id     INT DEFAULT NULL,
  ditukar_wisata_id   INT DEFAULT NULL,
  ditukar_pada        DATETIME DEFAULT NULL,
  catatan_khusus      VARCHAR(255) DEFAULT NULL,
  dibuat_pada         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (booking_id),
  UNIQUE KEY uq_kode_booking (kode_booking),
  UNIQUE KEY uq_booking_kupon (kode_kupon),
  UNIQUE KEY uq_xendit_qr_id (xendit_qr_id),
  CONSTRAINT chk_jumlah_orang CHECK (jumlah_orang > 0),
  CONSTRAINT chk_total_bayar CHECK (total_bayar >= 0),
  CONSTRAINT fk_booking_wisatawan
    FOREIGN KEY (wisatawan_id) REFERENCES wisatawan (wisatawan_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_booking_paket
    FOREIGN KEY (paket_id) REFERENCES paket_wisata (paket_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_booking_guide
    FOREIGN KEY (guide_id) REFERENCES tour_guide (guide_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_booking_ditukar_umkm
    FOREIGN KEY (ditukar_umkm_id) REFERENCES umkm (umkm_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_booking_ditukar_wisata
    FOREIGN KEY (ditukar_wisata_id) REFERENCES destinasi_wisata (destinasi_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;
