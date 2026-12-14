<script setup>
import { computed } from 'vue';
import { Footprints, MapPin, MessageCircle, ExternalLink, Tag } from 'lucide-vue-next';
import {
  formatRupiahStrict,
  formatDistance,
  getWalkingMinutes,
  getOpenStatus,
  buildWhatsAppUrl
} from '../utils/format';

const props = defineProps({
  umkm: {
    type: Object,
    required: true
  },
  contextDestination: {
    type: String,
    default: ''
  }
});

const openStatus = computed(() => getOpenStatus(props.umkm.jamBuka));
const walkMinutes = computed(() =>
  getWalkingMinutes(props.umkm.jarakKm, props.umkm.jarakMeter, props.umkm.walkingMinutes)
);
const distanceText = computed(() => formatDistance(props.umkm.jarakKm, props.umkm.jarakMeter));

const waHref = computed(() => {
  const fromPlace = props.contextDestination || props.umkm.namaWisata || 'Yogyakarta';
  const msg = `Halo ${props.umkm.nama}, saya wisatawan Texas Holdem Tour dari sekitar ${fromPlace}. Saya tertarik mencoba ${props.umkm.menuAndalan} dan ingin menanyakan ketersediaan hari ini (kode promo: ${props.umkm.kodePromo}).`;
  return buildWhatsAppUrl(props.umkm.noWa, msg);
});
</script>

<template>
  <article class="umkm-card">
    <div class="umkm-card__media">
      <img :src="umkm.gambar" :alt="umkm.nama" class="umkm-card__img" loading="lazy" />

      <span class="umkm-card__ribbon">Diskon {{ umkm.diskonKupon }}</span>

      <span class="umkm-card__walk">
        <Footprints :size="13" />
        ±{{ walkMinutes }} mnt jalan kaki · {{ distanceText }}
      </span>
    </div>

    <div class="umkm-card__body">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
        <span class="badge badge--vibe">{{ umkm.kategori }}</span>
        <span class="badge" :class="openStatus.isOpen ? 'badge--open' : 'badge--closed'">
          {{ openStatus.label }}
        </span>
      </div>

      <h3 class="umkm-card__title">{{ umkm.nama }}</h3>

      <p class="umkm-card__menu">
        <strong>Andalan:</strong> {{ umkm.menuAndalan }} ·
        <span class="mono">{{ formatRupiahStrict(umkm.hargaRataRata) }}</span>
      </p>

      <p class="umkm-card__address" style="display: flex; align-items: flex-start; gap: 0.3rem;">
        <MapPin :size="14" style="flex-shrink: 0; margin-top: 2px;" />
        <span>{{ umkm.alamat }} ({{ umkm.jamBuka }})</span>
      </p>

      <div class="umkm-card__promo">
        <span style="display: inline-flex; align-items: center; gap: 0.35rem; color: var(--ink-muted);">
          <Tag :size="13" /> Promo E-Kupon
        </span>
        <strong class="mono" style="color: var(--accent-terracotta);">{{ umkm.kodePromo }}</strong>
      </div>

      <div class="umkm-card__actions">
        <a
          :href="umkm.googleMapsUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn--outline btn--sm"
        >
          <ExternalLink :size="14" />
          Google Maps
        </a>
        <a :href="waHref" target="_blank" rel="noopener noreferrer" class="btn btn--teal btn--sm">
          <MessageCircle :size="14" />
          Chat WA
        </a>
      </div>
    </div>
  </article>
</template>
