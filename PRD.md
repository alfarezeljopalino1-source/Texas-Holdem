# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## PROYEK: TEXAS HOLDEM TOUR
### *Atlas Wisata & Promosi Digital Terpadu UMKM Lokal Yogyakarta*

---

| Metadata Dokumen | Keterangan |
| :--- | :--- |
| **Mata Kuliah** | Pengembangan Aplikasi Berbasis Web (SIF302) · Kelas B |
| **Kelompok** | **Texas Holdem** |
| **Ketua Kelompok** | Alfarezel Jopalino (NIM: 25523086) — UI/UX & Frontend Lead |
| **Anggota Tim** | 1. Muhammad Arva Rafi Agatha Sukur (NIM: 25523146) — Data & GIS Specialist<br>2. Hafidz Raditya Rahman Olii (NIM: 25523124) — Feature Logic & QA Testing<br>3. Irsyad Faiz Zaki (NIM: 25523128) — Technical Writer & Data Coordinator |
| **Arsitektur Sistem** | **Vue 3 (`<script setup>`) + Vite + Vue Router** (Frontend) + **Node.js Express v5** (Backend REST API) + **MySQL 8.4 Laragon** (`mysql2`) |
| **Cakupan Data** | **52 Destinasi Nyata (5 Kabupaten/Kota DIY)** · **56 UMKM Ring-1** · **6 Paket Koridor Satu Arah** · **6 Pemandu Lokal** |
| **Status Dokumen** | **FINAL v2.0 — International Boutique Editorial Travel Architecture** |

---

## 1. LATAR BELAKANG & ALIGNMENT MPTI

### 1.1 Proses Bisnis MPTI yang Diangkat
Proyek ini merupakan tindak lanjut proses bisnis rantai nilai pariwisata Daerah Istimewa Yogyakarta (DIY): alur penemuan destinasi lintas 5 Kabupaten/Kota (**Kota Yogyakarta, Sleman, Bantul, Gunungkidul, Kulon Progo**), penemuan UMKM kuliner dan kerajinan asli warga di Ring-1, serta reservasi paket koridor satu arah yang hemat dan terstruktur.

### 1.2 Rumusan Masalah (Bottleneck Utama)
> *"Minimnya informasi dan promosi digital terpadu menyebabkan wisatawan kesulitan menemukan UMKM lokal di sekitar kawasan wisata Yogyakarta, sehingga perputaran ekonomi wisatawan tidak merata."*

* **Titik Macet:** Kunjungan wisatawan terpusat di segelintir titik populer, sementara warung kuliner tradisional, pengrajin, dan toko oleh-oleh lokal dalam radius jalan kaki (Ring-1) dari destinasi wisata sepi pembeli dan belum terintegrasi dalam rencana perjalanan.
* **Solusi Terpadu:** Setiap dari **52 destinasi wisata nyata** di 5 Kabupaten/Kota DIY ditautkan dengan **minimal 3 UMKM mitra Ring-1 terverifikasi** lengkap dengan estimasi menit jalan kaki, status buka otomatis, promo e-kupon (`TH-YOG-...`), serta tautan Google Maps dan WhatsApp langsung.

---

## 2. PENGGUNA SISTEM (3 PERAN) & AKUN DEMO

| Peran | Kredensial Demo | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Wisatawan** | `dimas@uii.ac.id` / `jogja123` | Menjelajahi 52 destinasi + peta Split-Screen, menyaring vibe/waktu terbaik, menyimpan wishlist, menghitung budget koridor real-time, menerbitkan e-kupon `TH-YOG-...`, dan mencetak PDF Travel Pass. |
| **Mitra UMKM** | `mitra@wijilan.id` / `mitra123` | Mendaftarkan gerai usaha secara mandiri (`UC-04`) ke salah satu dari 52 destinasi DIY agar langsung tayang di katalog & peta Leaflet. |
| **Admin** | `admin@texasholdem.id` / `admin123` | Memantau statistik 5 Kabupaten DIY, memverifikasi gerai UMKM (`pending` ↔ `verified`), dan memperbarui status reservasi paket koridor di Panel Admin (`/admin`). |

---

## 3. SPESIFIKASI 5 FITUR WAJIB LAPORAN (UC-01 s.d. UC-05)

1. **UC-01 — Katalog & Peta Spasial Interaktif Destinasi + UMKM (CORE FEATURE):**
   Peta interaktif Leaflet.js + OpenStreetMap bergaya *Split-Screen* (`/beranda`) yang menyinkronkan hover kartu destinasi/UMKM ke pin peta dan overlay garis polyline 6 koridor, serta peta radius Ring-1 (850 m) pada halaman detail destinasi (`/destinasi/:id`).
2. **UC-02 — Kurasi 6 Paket Koridor Satu Arah & Filter Budget:**
   6 koridor terstruktur tanpa bolak-balik (**Jantung Mataram**, **Candi Timur**, **Lereng Merapi**, **Pinus-Pesisir Bantul**, **Karst-Pantai Gunungkidul**, **Menoreh Kulon Progo**) dengan 4 pemberhentian berurutan (`Pagi → Siang → Sore → Sunset`) dan filter tier budget (`hemat`, `menengah`, `eksklusif`).
3. **UC-03 — Reservasi Paket & Generator E-Kupon Diskon:**
   Formulir pemesanan mandiri di `/paket` yang menyimpan data transaksi ke tabel `booking_paket` MySQL dan langsung menerbitkan kode e-kupon unik berformat `TH-YOG-...` untuk klaim potongan langsung di mitra UMKM.
4. **UC-04 — Formulir Registrasi Mandiri Mitra UMKM:**
   Portal pendaftaran mandiri di `/daftar-mitra` dengan pratinjau kartu real-time, validasi nomor WhatsApp (10–15 digit) dan tautan Google Maps (`http(s)://`), yang langsung tersimpan ke MySQL dan tayang di katalog publik.
5. **UC-05 — Direktori Pemandu Lokal & Info Budaya:**
   6 pemandu lokal berlisensi per koridor lengkap dengan bahasa dikuasai, pengalaman, rating, tarif per sesi, dan tombol *Direct WhatsApp Chat*.

---

## 4. 6 FITUR TAMBAHAN PENGAYAAN

1. **Kalkulator Estimasi Budget Trip Real-Time (`useTripCalculator.js`):**
   Menghitung otomatis total biaya tiket & koordinasi paket + estimasi makan UMKM Ring-1 dikurangi potongan e-kupon sesuai paket koridor dan jumlah peserta (`pax`).
2. **Cetak / Simpan PDF Travel Pass & E-Kupon (`TravelPassPrint.vue` + `print.css`):**
   Tampilan bergaya *boarding pass* lengkap dengan kode `TH-YOG-...`, urutan pemberhentian koridor, barcode SVG, dan stylesheet `@media print` siap cetak/simpan PDF melalui `window.print()`.
3. **Filter Waktu Terbaik & Vibe:**
   Penyaringan presisi di Hero Floating Dock dan halaman Eksplorasi berdasarkan waktu terbaik (`Pagi/Sunrise`, `Siang`, `Sunset`, `Malam`) serta suasana (`Budaya`, `Kuliner`, `Alam`, `Hidden Gem`).
4. **Rekomendasi Tour Guide Otomatis per Koridor/Wilayah:**
   Halaman detail destinasi dan paket secara otomatis mencocokkan pemandu spesialis koridor dengan tautan WhatsApp berisi pesan pra-isi sesuai konteks destinasi/paket.
5. **Badge Otomatis `Sedang Buka` / `Tutup` & Estimasi Menit Jalan Kaki:**
   Evaluasi otomatis jam operasional (`jam_buka`) terhadap waktu lokal WIB (UTC+7), serta konversi jarak meter UMKM Ring-1 menjadi estimasi menit jalan kaki (`±5 mnt jalan kaki · 400 m`).
6. **Wishlist / Simpan Destinasi (`useWishlist.js` + `WishlistDrawer.vue`):**
   Penyimpanan destinasi favorit ke `localStorage` (`th_wishlist_v1`) yang dapat dibuka kapan saja lewat drawer samping ringkas.

---

## 5. USER STORIES & ACCEPTANCE CRITERIA

| ID | User Story | Acceptance Criteria |
| :---: | :--- | :--- |
| **US-01** | Wisatawan melihat rekomendasi UMKM di sekitar destinasi yang dibuka. | **Lolos Jika:** Setiap dari 52 halaman detail destinasi (`/destinasi/:id`) menampilkan **minimal 3 kartu UMKM Ring-1 terverifikasi** lengkap dengan nama, foto, jarak + estimasi menit jalan kaki, dan tautan Google Maps. |
| **US-02** | Pemilik UMKM mendaftarkan gerainya secara mandiri ke website. | **Lolos Jika:** Form `/daftar-mitra` memvalidasi WA (10–15 digit) & URL Google Maps, menyimpan ke MySQL (`POST /api/umkm`), dan profil baru langsung muncul di katalog & halaman destinasi rujukan. |
| **US-03** | Wisatawan memesan paket koridor beserta kupon makan UMKM. | **Lolos Jika:** Form reservasi di `/paket` menyimpan ke MySQL (`POST /api/bookings`), menerbitkan bukti ringkasan + kode `TH-YOG-...`, dan siap dicetak sebagai PDF Travel Pass. |

---

## 6. ARSITEKTUR SISTEM & SKEMA BASIS DATA

### 6.1 Struktur Proyek (Opsi A)
```
texas-holdem-tour/
├── server.js                    # Express v5 entry point (API + /assets + SPA fallback frontend/dist)
├── src/
│   ├── config/env.js            # Konfigurasi environment & MySQL Laragon
│   ├── db/                      # pool.js, init.js, schema.sql (11 tabel), seed.sql (52 destinasi DIY)
│   ├── middleware/              # auth.js (session cookie), errorHandler.js
│   ├── routes/api.js            # Seluruh endpoint /api/* (/wisata, /umkm, /paket, /koridor, /guides, /bookings, /admin)
│   └── services/                # authService, wisataService, umkmService, paketService, guideService, bookingService
├── public/assets/images/        # Koleksi foto lanskap & kuliner Yogyakarta berkualitas tinggi (non-pixel)
└── frontend/                    # Aplikasi Vue 3 (<script setup>) + Vite + Vue Router
    ├── vite.config.js           # Proxy /api & /assets ke localhost:3000, build ke frontend/dist
    └── src/
        ├── styles/              # tokens.css, base.css, components.css, pages.css, responsive.css, print.css
        ├── composables/         # useAuth.js, useWishlist.js, useTripCalculator.js
        ├── components/          # Navbar, Footer, HeroSlider, EditorialStatement, LeafletMap, DestinationCard, UmkmCard, GuideCard, TravelPassPrint, WishlistDrawer
        └── views/               # HomeView, ExploreView, DestinasiView, PaketView, MitraView, LoginView, AdminView
```

### 6.2 Skema Relasional MySQL 8.4 (11 Tabel)
`kategori_wisata`, `destinasi_wisata` (memuat `kabupaten`, `koridor`, `jam_terbaik`, `vibe`, `highlight_editorial`), `wisatawan`, `umkm`, `wisata_umkm_sekitar`, `paket_wisata`, `paket_rute_stop` (urutan `Pagi → Siang → Sore → Sunset`), `paket_fasilitas`, `paket_kupon_umkm`, `tour_guide`, dan `booking_paket`.

---

## 7. BATASAN WAJIB (ATURAN DOSEN & RUANG LINGKUP)
* **Tanpa Payment Gateway:** Seluruh pembayaran tiket dan transaksi UMKM dilakukan langsung di lokasi (*pay on arrival*); aplikasi hanya menerbitkan ringkasan reservasi & e-kupon diskon.
* **Tanpa Pelacakan GPS Real-Time:** Peta Leaflet menggunakan koordinat statis akurat dan visualisasi radius Ring-1 / polyline koridor tanpa pelacakan lokasi langsung pengguna.
* **Tanpa Fitur Rute Google Maps Multi-Stop:** Tautan Google Maps hanya mengarah ke titik lokasi tunggal per gerai UMKM sesuai kriteria US-01.
