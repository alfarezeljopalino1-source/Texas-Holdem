# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **Wisatawan (Traveler):** Wisatawan domestik maupun mancanegara di Yogyakarta yang membutuhkan panduan destinasi utama beserta rekomendasi kuliner otentik dan kerajinan warga lokal pada radius Ring-1 (300 m – 2 km) secara cepat, hemat, dan tepercaya.
2. **Mitra UMKM:** Pemilik warung makan, toko oleh-oleh, dan sanggar perajin lokal di kawasan penyangga wisata yang mendaftarkan profil usaha serta menyediakan kupon diskon kemitraan secara mandiri.
3. **Administrator Web:** Tim pengelola Texas Holdem Tour yang mengelola direktori destinasi wisata, memverifikasi kelayakan mitra UMKM baru, dan memantau reservasi serta e-kupon.

## Product Purpose

Mengatasi kesenjangan informasi (*information gap*) antara objek wisata populer di Yogyakarta dan pelaku UMKM lokal di sekitarnya agar perputaran ekonomi wisata lebih merata serta wisatawan memperoleh rekomendasi terkurasi dengan harga wajar.

## Positioning

Atlas spasial wisata interaktif (berbasis Leaflet / OpenStreetMap) yang menghubungkan setiap gerbang destinasi utama Yogyakarta langsung ke gerai UMKM Ring-1 radius jalan kaki, lengkap dengan paket wisata hemat, e-kupon diskon instan (`TH-YOG-...`), pendaftaran mitra mandiri, dan direktori pemandu wisata lokal.

## Operating Context

- Aplikasi berjalan sebagai server Node.js (Express v5) dengan database relasional MySQL (Laragon).
- Digunakan baik melalui desktop saat merencanakan perjalanan maupun ponsel saat berwisata di lapangan, serta dipresentasikan sebagai proyek terstruktur Pengembangan Aplikasi Berbasis Web (PABW SIF302 Kelas B).

## Capabilities and Constraints

- **6 Halaman Terintegrasi:** Beranda & Peta (`/`, peta interaktif, katalog destinasi & UMKM, panduan tour guide), Detail Destinasi (`/destinasi`), Paket Wisata & Generator E-Kupon (`/paket`), Registrasi Mitra UMKM (`/daftar-mitra`), Autentikasi Multi-Peran (`/login`), dan Panel Admin (`/admin`).
- **Arsitektur Kode Modular:** Vanilla HTML/CSS/ES Modules tanpa bundler rumit atau 3D WebGL agar struktur mudah dibaca, dipelajari, dan dipelihara tim.
- **Akun Demo Teruji:** Wisatawan (`dimas@uii.ac.id`), Mitra UMKM (`mitra@wijilan.id`), dan Admin (`admin@texasholdem.id`).

## Brand Commitments

- **Nama Platform:** Texas Holdem Tour — Atlas UMKM Wisata Yogyakarta.
- **Bahasa Antarmuka:** Bahasa Indonesia yang lugas, hangat, informatif, dan non-klise.

## Evidence on Hand

- Data riil destinasi, gerai UMKM Ring-1, paket wisata, pemandu lokal, dan reservasi tersimpan dalam database MySQL (`src/db/schema.sql`, `src/db/seed.sql`) serta fotografi lokal terverifikasi di `public/assets/images/`.

## Product Principles

1. **Peta & Kedekatan Nyata:** Setiap destinasi membuktikan keterhubungan langsung ke minimal 3 UMKM mitra dengan jarak tempuh terukur dan tautan Google Maps.
2. **Kecepatan & Keterbacaan:** Antarmuka ringan tanpa beban library 3D, hierarki jelas antara jelajah wisata, klaim kupon, dan pengajuan mitra.
3. **Kode Rapi & Edukatif:** Pemisahan token tema, tata letak dasar, komponen, serta modul halaman yang bersih agar mudah dipelajari bersama.
