# Texas Holdem Tour — Atlas Wisata & UMKM Lokal Yogyakarta

Aplikasi web **Vue 3 + Vite + Node.js Express v5 + MySQL 8.4 (Laragon)** bertema *International Boutique Editorial Travel* yang memetakan **52 destinasi wisata nyata lintas 5 Kabupaten/Kota DIY** (Kota Yogyakarta, Sleman, Bantul, Gunungkidul, Kulon Progo), **56 mitra UMKM Ring-1** (minimal 3 UMKM terverifikasi per destinasi), **6 Paket Koridor Satu Arah** (`Pagi → Siang → Sore → Sunset`), dan **6 Pemandu Lokal**.

### Anggota Kelompok Texas Holdem (EXPO & Tugas Akhir / MPTI-PABW)
1. Alfarezel Jopalino
2. Irsyad Faiz Zaki
3. M Arva Rafi Agatha Sukur
4. Hafidz Raditya Rahman Olii

> Latar belakang: mengatasi ketimpangan eksposur UMKM yang berada di sekitar destinasi wisata dengan menautkan langsung UMKM Ring-1 ke setiap objek wisata dan koridor perjalanan.

---

## Fitur Utama

### 5 Fitur Wajib (UC-01 s.d. UC-05)
1. **Katalog & Peta Interaktif Split-Screen (`/beranda`)** — Peta Leaflet OpenStreetMap dengan sinkronisasi hover kartu ke pin dan garis polyline koridor.
2. **6 Paket Koridor Satu Arah (`/paket`)** — Jantung Mataram, Candi Timur, Lereng Merapi, Pinus-Pesisir Bantul, Karst-Pantai Gunungkidul, dan Menoreh Kulon Progo dengan filter tier budget.
3. **Reservasi Mandiri & Generator E-Kupon (`TH-YOG-...`)** — Tersimpan di MySQL tanpa payment gateway (bayar langsung di lokasi).
4. **Registrasi Mandiri Mitra UMKM (`/daftar-mitra`)** — Validasi nomor WA (10–15 digit) dan tautan Google Maps dengan pratinjau kartu langsung; data langsung tayang di katalog & detail destinasi.
5. **Direktori Pemandu Lokal** — Profil pemandu berlisensi dengan bahasa, rating, tarif per sesi, dan chat WhatsApp langsung.

### 6 Fitur Tambahan
1. **Kalkulator Estimasi Budget Trip Real-Time** (`useTripCalculator.js`) — Hitung otomatis biaya tiket paket + estimasi makan UMKM dikurangi potongan e-kupon sesuai jumlah peserta.
2. **Cetak / Simpan PDF Travel Pass & E-Kupon** (`TravelPassPrint.vue` + `print.css`) — Bergaya *boarding pass* dengan `@media print`.
3. **Filter Waktu Terbaik & Vibe** — `Pagi/Sunrise`, `Siang`, `Sunset`, `Malam` serta `Budaya`, `Kuliner`, `Alam`, `Hidden Gem`.
4. **Rekomendasi Tour Guide Otomatis per Koridor** — Mencocokkan pemandu berdasarkan koridor/kabupaten dengan pesan WhatsApp yang sudah terisi otomatis.
5. **Badge Otomatis `Sedang Buka` / `Tutup` (WIB) & Estimasi Menit Jalan Kaki** — Dihitung dari `jam_buka` dan jarak meter UMKM Ring-1.
6. **Wishlist / Simpan Destinasi** (`useWishlist.js` + `WishlistDrawer.vue`) — Disimpan di `localStorage` dengan drawer samping ringkas.

---

## Prasyarat Lingkungan

- **Node.js** v20+ (teruji di Node v24)
- **Laragon / MySQL 8.4** berjalan pada `127.0.0.1:3306` (default user `root`, password kosong — dapat diubah via `.env`)

---

## Panduan Instalasi & Menjalankan Proyek

### 1. Instalasi Dependensi Backend & Frontend
```bash
npm install
npm --prefix frontend install
```

### 2. Konfigurasi Database MySQL Laragon (Opsional `.env`)
Secara default aplikasi terhubung ke Laragon MySQL lokal:
```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=texas_holdem_tour
```

### 3. Inisialisasi & Seed Database MySQL (52 Destinasi + 56 UMKM + 6 Koridor)
Pastikan layanan **MySQL** di Laragon sudah menyala (*Start All*), lalu jalankan:
```bash
npm run db:init
```
Perintah ini akan mengeksekusi `src/db/schema.sql` dan `src/db/seed.sql` sehingga database `texas_holdem_tour` terisi penuh secara otomatis.

### 4. Mode Pengembangan (Dev Mode: Express API + Vite HMR)
Jalankan di dua terminal terpisah:
```bash
# Terminal 1 — Backend API Express v5 (http://localhost:3000)
npm start

# Terminal 2 — Frontend Vue 3 Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```
`frontend/vite.config.js` secara otomatis mem-proxy `/api` dan `/assets` ke `http://localhost:3000`.

### 5. Mode Produksi (Build Vue 3 & Jalankan Express Tunggal)
```bash
npm run build:frontend
npm start
```
Akses aplikasi lengkap di **http://localhost:3000** (Express v5 melayani hasil build `frontend/dist` dengan *SPA fallback* untuk seluruh rute Vue Router).

---

## Akun Demo (3 Peran)

| Peran | Email | Kata Sandi | Akses Utama |
| :--- | :--- | :--- | :--- |
| **Wisatawan** | `rinda@uii.ac.id` | `jogja123` | Paspor perjalanan, riwayat booking, cetak Travel Pass PDF |
| **Mitra UMKM** | `mitra@wijilan.id` | `mitra123` | Pendaftaran & pratinjau gerai UMKM Ring-1 |
| **Admin** | `admin@texasholdem.id` | `admin123` | Panel Admin `/admin` (verifikasi UMKM & status booking) |

---

## Struktur Direktori

```
texas-holdem-tour/
├── server.js                   # Express v5 server (API + /assets + SPA fallback)
├── package.json                # Script root (db:init, dev:frontend, build:frontend, start)
├── PRD.md                      # Product Requirements Document
├── DESIGN.md                   # Sistem Desain Editorial
├── public/assets/images/       # Foto destinasi & UMKM Yogyakarta lokal (non-pixel)
├── src/
│   ├── config/env.js
│   ├── db/                     # pool.js, init.js, schema.sql, seed.sql
│   ├── middleware/             # auth.js, errorHandler.js
│   ├── routes/api.js
│   └── services/               # auth, wisata, umkm, paket, guide, booking
└── frontend/
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── styles/             # tokens, base, components, pages, responsive, print
        ├── composables/        # useAuth, useWishlist, useTripCalculator
        ├── components/         # 10 komponen Vue 3 (<script setup>)
        ├── views/              # 7 halaman Vue Router
        ├── router/index.js
        ├── services/api.js
        └── utils/format.js
```
