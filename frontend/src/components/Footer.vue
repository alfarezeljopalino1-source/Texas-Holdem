<script setup>
const kabupatenList = [
  'Kota Yogyakarta',
  'Sleman',
  'Bantul',
  'Gunungkidul',
  'Kulon Progo'
];
</script>

<template>
  <footer class="site-footer no-print">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <div class="brand">
            <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
            <div class="brand__text">
              <span class="brand__name">Texas Holdem Tour</span>
              <span class="brand__sub">Atlas Wisata &amp; UMKM DIY</span>
            </div>
          </div>
          <p style="margin-top: 1rem; color: var(--ink-on-dark-muted); font-size: 0.9rem; max-width: 36ch;">
            Kurasi perjalanan lintas 5 Kabupaten/Kota Daerah Istimewa Yogyakarta yang menautkan
            destinasi ikonik dengan jaringan mitra UMKM Ring-1 secara transparan.
          </p>
        </div>

        <div class="footer-col">
          <h4>5 Wilayah DIY</h4>
          <ul class="footer-links">
            <li v-for="kab in kabupatenList" :key="kab">
              <RouterLink :to="{ path: '/beranda', query: { kabupaten: kab } }">{{ kab }}</RouterLink>
            </li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>Eksplorasi</h4>
          <ul class="footer-links">
            <li><RouterLink to="/beranda">Peta Interaktif &amp; Filter</RouterLink></li>
            <li><RouterLink to="/paket">6 Paket Koridor Satu Arah</RouterLink></li>
            <li><RouterLink to="/daftar-mitra">Pendaftaran Mitra UMKM</RouterLink></li>
            <li><RouterLink to="/login">Paspor Wisatawan &amp; Kupon</RouterLink></li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>Prinsip Layanan</h4>
          <ul class="footer-links">
            <li>Tanpa Payment Gateway (Bayar di Lokasi)</li>
            <li>Tanpa Pelacakan GPS Real-Time</li>
            <li>Minimal 3 UMKM Ring-1 per Destinasi</li>
            <li>Cetak PDF Travel Pass &amp; E-Kupon</li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 Texas Holdem Tour — Kelompok Texas Holdem · Informatika UII Yogyakarta</span>
      </div>
    </div>
  </footer>
</template>
