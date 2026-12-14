<script setup>
import { ArrowRight } from 'lucide-vue-next';

defineProps({
  eyebrow: {
    type: String,
    default: 'ATLAS PERJALANAN BERDAYA LOKAL'
  },
  titleLead: {
    type: String,
    default: 'Satu jalur tenang melintasi lima wilayah,'
  },
  titleAccent: {
    type: String,
    default: 'menghidupkan dapur dan bengkel warga.'
  },
  description: {
    type: String,
    default:
      'Setiap destinasi di Texas Holdem Tour ditautkan langsung dengan minimal tiga mitra UMKM Ring-1 dalam radius jalan kaki—tanpa perantara komisi dan tanpa kerumitan pembayaran daring.'
  },
  ctaLabel: {
    type: String,
    default: 'Buka Peta & Direktori Lengkap'
  },
  ctaTo: {
    type: [String, Object],
    default: '/beranda'
  }
});
</script>

<template>
  <section class="editorial-statement" v-reveal>
    <div class="container editorial-statement__grid">
      <div>
        <h2 class="editorial-statement__title">
          {{ titleLead }} <em>{{ titleAccent }}</em>
        </h2>
      </div>

      <div class="editorial-statement__aside">
        <p class="editorial-statement__body">{{ description }}</p>
        <RouterLink :to="ctaTo" class="editorial-arrow-link">
          {{ ctaLabel }}
          <ArrowRight :size="17" />
        </RouterLink>
      </div>
    </div>
  </section>
</template>
