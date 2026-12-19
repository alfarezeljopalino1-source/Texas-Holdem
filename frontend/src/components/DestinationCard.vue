<script setup>
import { computed } from 'vue';
import { Bookmark, Clock, MapPin, Sparkles } from 'lucide-vue-next';
import { formatRupiah, getOpenStatus, onImgError } from '../utils/format';
import { useWishlist } from '../composables/useWishlist';
import { useI18n } from '../composables/useI18n';

const props = defineProps({
  destination: {
    type: Object,
    required: true
  },
  highlighted: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['hover-start', 'hover-end']);
const { isSaved, toggleWishlist } = useWishlist();
const { isEn, localizeVibe, localizeBestTime, localizeDestination, localizeRegion } = useI18n();

const displayDest = computed(() => localizeDestination(props.destination));
const openStatus = computed(() => getOpenStatus(props.destination.jamBuka, isEn.value));
const saved = computed(() => isSaved(props.destination.id));
</script>

<template>
  <article
    class="dest-card"
    :class="{ 'is-highlighted': highlighted }"
    @mouseenter="emit('hover-start', destination.id)"
    @mouseleave="emit('hover-end')"
  >
    <div class="dest-card__media">
      <RouterLink :to="`/destinasi/${destination.id}`">
        <img :src="destination.gambar" :alt="displayDest.nama" class="dest-card__img" loading="lazy" @error="onImgError($event, '/assets/images/wisata-keraton.jpg')" />
      </RouterLink>

      <div class="dest-card__overlay-top">
        <span class="badge" :class="openStatus.isOpen ? 'badge--open' : 'badge--closed'">
          {{ openStatus.label }}
        </span>

        <button
          type="button"
          class="dest-card__wishlist"
          :class="{ 'is-saved': saved }"
          :aria-label="
            saved
              ? isEn
                ? 'Remove from saved places'
                : 'Hapus dari daftar simpan'
              : isEn
                ? 'Save destination to wishlist'
                : 'Simpan destinasi ke wishlist'
          "
          @click.stop="toggleWishlist(destination)"
        >
          <Bookmark :size="16" :fill="saved ? 'currentColor' : 'none'" />
        </button>
      </div>

      <div class="dest-card__overlay-bottom">
        <span class="badge badge--glass">
          <Sparkles :size="12" />
          {{ localizeVibe(destination.vibe) }}
        </span>
        <span class="badge badge--glass mono">
          <Clock :size="12" />
          {{ localizeBestTime(destination.jamTerbaik) }}
        </span>
      </div>
    </div>

    <div class="dest-card__body">
      <div class="dest-card__meta-row">
        <span style="display: inline-flex; align-items: center; gap: 0.3rem;">
          <MapPin :size="13" />
          {{ localizeRegion(destination.kabupaten) }}
        </span>
      </div>

      <h3 class="dest-card__title">
        <RouterLink :to="`/destinasi/${destination.id}`">{{ displayDest.nama }}</RouterLink>
      </h3>

      <p class="dest-card__summary">{{ displayDest.ringkas }}</p>

      <div class="dest-card__footer">
        <div>
          <div class="dest-card__price">{{ formatRupiah(destination.hargaTiket, isEn) }}</div>
          <div class="dest-card__umkm-count">
            {{ destination.jumlahUmkm || 3 }} {{ isEn ? 'Ring-1 UMKM' : 'UMKM Ring-1' }}
          </div>
        </div>

        <RouterLink :to="`/destinasi/${destination.id}`" class="btn btn--outline btn--sm">
          {{ isEn ? 'Details & UMKM' : 'Detail & UMKM' }}
        </RouterLink>
      </div>
    </div>
  </article>
</template>
