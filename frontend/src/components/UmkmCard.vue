<script setup>
import { computed } from 'vue';
import { Footprints, MapPin, ExternalLink, Tag, ShoppingBag, Instagram } from 'lucide-vue-next';
import {
  formatRupiahStrict,
  formatDistance,
  getWalkingMinutes,
  getOpenStatus,
  onImgError,
  UMKM_FALLBACK_IMAGES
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

const emit = defineEmits(['select']);

const { t, localizeUmkmCategory, localizeUmkm } = useI18n();

const displayUmkm = computed(() => localizeUmkm(props.umkm));
const openStatus = computed(() => getOpenStatus(props.umkm.jamBuka));
const walkMinutes = computed(() =>
  getWalkingMinutes(props.umkm.jarakKm, props.umkm.jarakMeter, props.umkm.walkingMinutes)
);
const distanceText = computed(() => formatDistance(props.umkm.jarakKm, props.umkm.jarakMeter));
const fallbackImg = computed(
  () => UMKM_FALLBACK_IMAGES[displayUmkm.value.kategori] || UMKM_FALLBACK_IMAGES.Kuliner
);
</script>

<template>
  <article class="umkm-card">
    <div class="umkm-card__media">
      <img :src="displayUmkm.gambar || fallbackImg" :alt="displayUmkm.nama" class="umkm-card__img" loading="lazy" @error="onImgError($event, fallbackImg)" />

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

      <p v-if="umkm.produkList && umkm.produkList.length > 0" class="umkm-card__catalog-hint mono">
        {{ umkm.produkList.length }} produk di katalog harga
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

      <div class="umkm-card__actions" :class="{ 'umkm-card__actions--split': umkm.id !== 'preview' }">
        <button
          v-if="umkm.id !== 'preview'"
          type="button"
          class="btn btn--primary btn--sm"
          @click="emit('select', umkm)"
        >
          <ShoppingBag :size="14" />
          Produk &amp; Info
        </button>

        <div style="display: flex; gap: 0.45rem;">
          <a
            :href="umkm.googleMapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--outline btn--sm btn--full"
          >
            <ExternalLink :size="14" />
            Maps
          </a>
          <a
            v-if="umkm.instagram"
            :href="umkm.instagram"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--outline btn--sm"
            aria-label="Instagram UMKM"
            title="Instagram UMKM"
          >
            <Instagram :size="14" />
          </a>
        </div>
      </div>
    </div>
  </article>
</template>
