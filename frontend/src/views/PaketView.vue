<script setup>
import { useRoute } from 'vue-router';
import PackagePlannerStudio from '../components/PackagePlannerStudio.vue';

const route = useRoute();
</script>

<template>
  <div class="page-shell paket-catalog-page">
    <section class="paket-hero-bar no-print">
      <div class="container">
        <div class="paket-hero-bar__row">
          <div>
            <h1 class="paket-hero-bar__title">Paket Perjalanan Yogyakarta</h1>
            <p class="paket-hero-bar__desc">
              Setiap paket mencakup beberapa tempat wisata sekaligus. Klik <strong>Pesan Paket</strong> untuk langsung mengisi data &amp; menerima 1× voucher UMKM bebas pilih.
            </p>
          </div>
          <RouterLink to="/beranda" class="btn btn--outline btn--sm">
            Lihat di Peta Rute
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="section-pad--tight">
      <div class="container">
        <PackagePlannerStudio
          :portal-mode="false"
          :initial-paket-id="String(route.query.id || '')"
          :initial-tier="String(route.query.tier || 'semua')"
          :initial-durasi="String(route.query.durasi || 'semua')"
          :initial-kabupaten="String(route.query.kabupaten || 'Semua')"
          :show-guides-directory="true"
        />
      </div>
    </section>
  </div>
</template>
