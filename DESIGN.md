# Design System — International Boutique Editorial Travel

Panduan sistem desain resmi **Texas Holdem Tour** (*Atlas Wisata & UMKM Lokal Yogyakarta*) versi Vue 3 + Vite. Estetika ini terinspirasi publikasi perjalanan butik internasional (*Blonde Atlas*, *Culture Trip*, *Airbnb Experiences*, dan *Visit Norway*) yang memadukan fotografi lanskap penuh ruang napas, tipografi serif editorial berwibawa, dan antarmuka eksplorasi spasial yang bersih.

---

## 1. Palet Warna & Design Tokens (`frontend/src/styles/tokens.css`)

| Peran | Token CSS | Nilai Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| Latar Utama (Warm Ivory) | `--bg-ivory` | `#F8F6F1` | Kanvas halaman utama dan blok *Seamless Editorial Statement* |
| Latar Seksi Linen | `--bg-ivory-deep` | `#EFEAE0` | Kontras halus untuk seksi Koridor & UMKM Ring-1 |
| Permukaan Kertas | `--bg-paper` | `#FFFFFF` | Kartu destinasi, kartu UMKM, formulir, kalkulator, Travel Pass |
| Tinta & Permukaan Gelap | `--ink-slate`, `--bg-slate` | `#111C24` | Tipografi utama, header Travel Pass, marquee strip, footer |
| Tinta Sekunder & Muted | `--ink-secondary`, `--ink-muted` | `#3D4E5A`, `#657682` | Paragraf editorial, alamat, caption, label teknis |
| Aksen Utama (Terracotta Amber) | `--accent-terracotta` | `#C86428` | CTA utama, ribbon diskon UMKM, polyline koridor, sorotan aktif |
| Aksen Sekunder (Botanical Teal) | `--accent-teal` | `#0F766E` | Pin wisata Leaflet, tombol WhatsApp/Guide, badge `Sedang Buka` |
| Status Tutup / Peringatan | `--status-closed` | `#A33A27` | Badge `Tutup`, validasi error, status `pending` di Panel Admin |

---

## 2. Tipografi & Hierarki

- **Display Serif (`--font-serif`):** `Fraunces` (fallback `Playfair Display`, Georgia) dengan `font-optical-sizing: auto`, `letter-spacing: -0.025em`, dan gaya *italic* aksen untuk judul raksasa editorial.
- **UI & Editorial Sans (`--font-sans`):** `Plus Jakarta Sans` (`400, 500, 600, 700`), `line-height: 1.6`, menjaga keterbacaan prima pada antarmuka filter, kartu, dan formulir.
- **Monospace Tabular (`--font-mono`):** `JetBrains Mono` (`font-variant-numeric: tabular-nums`) khusus untuk kode e-kupon (`TH-YOG-...`), koordinat lintang/bujur, estimasi menit jalan kaki, harga rupiah, dan penomoran slide/koridor.

---

## 3. Arsitektur Stylesheet Modular (`frontend/src/styles/`)

Dimuat secara berurutan di `frontend/src/main.js`:
1. `tokens.css` — Variabel warna, tipografi, fluid scale, spacing, radius, elevasi, dan kurva transisi.
2. `base.css` — Reset ringan, ritme seksi, kelas animasi `IntersectionObserver` (`.reveal`), keyframe marquee & Ken Burns, serta kepatuhan penuh `@media (prefers-reduced-motion: reduce)`.
3. `components.css` — Komponen inti: Navbar adaptif (transparan di atas hero → solid ivory saat gulir), `HeroSlider`, `Floating Filter Dock`, `Segmented Progress Bar`, `Marquee`, `EditorialStatement`, `DestinationCard`, `UmkmCard`, `GuideCard`, `LeafletMap` pin, `WishlistDrawer`, `TravelPassPrint`, dan `Footer`.
4. `pages.css` — Tata letak khusus 7 halaman: Showcase Koridor, *Split-Screen Explorer* (`/beranda`), Hero Detail Destinasi, Kalkulator & Paket (`/paket`), Formulir Mitra + Live Preview, Portal Login 3 Peran, dan Panel Admin.
5. `responsive.css` — Adaptasi grid pada `1180px`, `960px`, dan `680px` (mobile menu, peta stack di atas daftar pada tablet/HP, filter 1 kolom rapi).
6. `print.css` — Aturan `@media print` yang menyembunyikan navigasi, footer, dan kontrol layar sehingga `TravelPassPrint.vue` tercetak bersih sebagai *boarding pass* PDF A4.

---

## 4. Komponen & Gerak Khas

- **`HeroSlider.vue`:** Fotografi lanskap Yogyakarta *full-bleed* berganti otomatis (*crossfade* + *Ken Burns slow zoom*) disertai **Segmented Progress Bar** interaktif yang dapat diklik di bagian bawah dan **Floating Filter Dock** (Kabupaten, Vibe/Waktu, Budget, Jelajahi).
- **Marquee Strip 5 Kabupaten:** Pita horizontal di bawah hero yang memajang 5 Kabupaten/Kota DIY beserta jumlah destinasinya dan langsung berhenti (*pause*) saat kursor melayang di atasnya.
- **`EditorialStatement.vue`:** Blok tipografi raksasa (*Seamless Giant Typography*) tanpa kotak atau latar card berbeda warna—eyebrow kecil dan judul serif raksasa rata kiri langsung menyatu di permukaan ivory polos, bersebelahan dengan paragraf singkat dan tautan berpanah di sisi kanan.
- **Sinkronisasi Hover Split-Screen (`ExploreView.vue` + `LeafletMap.vue`):** Melayangkan kursor pada kartu destinasi di panel kiri secara langsung memperbesar pin terkait dan membuka popup pada peta Leaflet lengket (*sticky*) di sisi kanan, plus overlay polyline koridor satu arah.
- **Kepatuhan Aksesibilitas Gerak:** Seluruh animasi Ken Burns, marquee, dan scroll-reveal otomatis dinonaktifkan ketika pengguna mengaktifkan `prefers-reduced-motion: reduce`.
