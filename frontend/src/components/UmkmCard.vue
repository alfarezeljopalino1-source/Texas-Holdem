<script setup>
import { computed } from 'vue';
import { Footprints, MapPin, MessageCircle, ExternalLink, Tag } from 'lucide-vue-next';
import {
  formatRupiahStrict,
  formatDistance,
  getWalkingMinutes,
  getOpenStatus,
  buildWhatsAppUrl,
  onImgError
} from '../utils/format';
import { useI18n } from '../composables/useI18n';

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

const { t, isEn, localizeUmkmCategory, localizeUmkm } = useI18n();

const displayUmkm = computed(() => localizeUmkm(props.umkm));
const openStatus = computed(() => getOpenStatus(props.umkm.jamBuka, isEn.value));
const walkMinutes = computed(() =>
  getWalkingMinutes(props.umkm.jarakKm, props.umkm.jarakMeter, props.umkm.walkingMinutes)
);
const distanceText = computed(() => formatDistance(props.umkm.jarakKm, props.umkm.jarakMeter));

const waHref = computed(() => {
  const fromPlace = props.contextDestination || displayUmkm.value.namaWisata || 'Yogyakarta';
  const msg = isEn.value
    ? `Hello ${displayUmkm.value.nama}, I am a Texas Holdem Tour traveler near ${fromPlace}. I'd like to try ${displayUmkm.value.menuAndalan} and ask about availability today (promo code: ${displayUmkm.value.kodePromo}).`
    : `Halo ${displayUmkm.value.nama}, saya wisatawan Texas Holdem Tour dari sekitar ${fromPlace}. Saya tertarik mencoba ${displayUmkm.value.menuAndalan} dan ingin menanyakan ketersediaan hari ini (kode promo: ${displayUmkm.value.kodePromo}).`;
  return buildWhatsAppUrl(displayUmkm.value.noWa, msg);
});
</script>

<template>
  <article class="umkm-card">
    <div class="umkm-card__media">
      <img :src="displayUmkm.gambar" :alt="displayUmkm.nama" class="umkm-card__img" loading="lazy" @error="onImgError($event, '/assets/images/umkm-gudeg.jpg')" />

      <span class="umkm-card__ribbon">{{ t('umkmCard.discountPrefix') }} {{ displayUmkm.diskonKupon }}</span>

      <span class="umkm-card__walk">
        <Footprints :size="13" />
        ±{{ walkMinutes }} {{ t('umkmCard.walkSuffix') }} · {{ distanceText }}
      </span>
    </div>

    <div class="umkm-card__body">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
        <span class="badge badge--vibe">{{ localizeUmkmCategory(displayUmkm.kategori) }}</span>
        <span class="badge" :class="openStatus.isOpen ? 'badge--open' : 'badge--closed'">
          {{ openStatus.label }}
        </span>
      </div>

      <h3 class="umkm-card__title">{{ displayUmkm.nama }}</h3>

      <p class="umkm-card__menu">
        <strong>{{ t('umkmCard.signatureLabel') }}:</strong> {{ displayUmkm.menuAndalan }} ·
        <span class="mono">{{ formatRupiahStrict(displayUmkm.hargaRataRata) }}</span>
      </p>

      <p class="umkm-card__address" style="display: flex; align-items: flex-start; gap: 0.3rem;">
        <MapPin :size="14" style="flex-shrink: 0; margin-top: 2px;" />
        <span>{{ displayUmkm.alamat }} ({{ displayUmkm.jamBuka }})</span>
      </p>

      <div class="umkm-card__promo">
        <span style="display: inline-flex; align-items: center; gap: 0.35rem; color: var(--ink-muted);">
          <Tag :size="13" /> {{ t('umkmCard.promoLabel') }}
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
          {{ t('umkmCard.chatWa') }}
        </a>
      </div>
    </div>
  </article>
</template>
