<script setup>
import { computed } from 'vue';
import { Bookmark, Clock, MapPin, Sparkles } from 'lucide-vue-next';
import { formatRupiah, getOpenStatus } from '../utils/format';
import { useWishlist } from '../composables/useWishlist';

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

const openStatus = computed(() => getOpenStatus(props.destination.jamBuka));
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
        <img :src="destination.gambar" :alt="destination.nama" class="dest-card__img" loading="lazy" />
      </RouterLink>

      <div class="dest-card__overlay-top">
        <span class="badge" :class="openStatus.isOpen ? 'badge--open' : 'badge--closed'">
          {{ openStatus.label }}
        </span>

        <button
          type="button"
          class="dest-card__wishlist"
          :class="{ 'is-saved': saved }"
          :aria-label="saved ? 'Hapus dari daftar simpan' : 'Simpan destinasi ke wishlist'"
          @click.stop="toggleWishlist(destination)"
        >
          <Bookmark :size="16" :fill="saved ? 'currentColor' : 'none'" />
        </button>
      </div>

      <div class="dest-card__overlay-bottom">
        <span class="badge badge--glass">
          <Sparkles :size="12" />
          {{ destination.vibe }}
        </span>
        <span class="badge badge--glass mono">
          <Clock :size="12" />
          {{ destination.jamTerbaik }}
        </span>
      </div>
    </div>

    <div class="dest-card__body">
      <div class="dest-card__meta-row">
        <span style="display: inline-flex; align-items: center; gap: 0.3rem;">
          <MapPin :size="13" />
          {{ destination.kabupaten }}
        </span>
      </div>

      <h3 class="dest-card__title">
        <RouterLink :to="`/destinasi/${destination.id}`">{{ destination.nama }}</RouterLink>
      </h3>

      <p class="dest-card__summary">{{ destination.ringkas }}</p>

      <div class="dest-card__footer">
        <div>
          <div class="dest-card__price">{{ formatRupiah(destination.hargaTiket) }}</div>
          <div class="dest-card__umkm-count">{{ destination.jumlahUmkm || 3 }} UMKM Ring-1</div>
        </div>

        <RouterLink :to="`/destinasi/${destination.id}`" class="btn btn--outline btn--sm">
          Detail &amp; UMKM
        </RouterLink>
      </div>
    </div>
  </article>
</template>
