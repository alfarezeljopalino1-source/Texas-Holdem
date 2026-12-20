<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { X, MapPin, Clock, Tag, ExternalLink, Instagram, ShoppingBag, Compass } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict, formatDistance, getWalkingMinutes, getOpenStatus, onImgError, UMKM_FALLBACK_IMAGES } from '../utils/format';

const props = defineProps({
  umkm: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['close']);

const detail = ref(null);
const loading = ref(false);

function handleKeydown(e) {
  if (e.key === 'Escape' && props.umkm) {
    emit('close');
  }
}

watch(
  () => props.umkm,
  async (val) => {
    if (!val) {
      detail.value = null;
      return;
    }
    detail.value = { ...val, produkList: val.produkList || [], nearbyWisata: [] };
    if (!val.id || val.id === 'preview') return;
    loading.value = true;
    try {
      const res = await apiRequest(`/api/umkm/${encodeURIComponent(val.id)}`);
      if (props.umkm?.id === val.id) {
        detail.value = {
          ...res,
          jarakMeter: val.jarakMeter ?? res.jarakMeter,
          jarakKm: val.jarakKm ?? res.jarakKm,
          walkingMinutes: val.walkingMinutes ?? res.walkingMinutes
        };
      }
    } catch {
    } finally {
      loading.value = false;
    }
  },
  { immediate: true }
);

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => window.removeEventListener('keydown', handleKeydown));
</script>

<template>
  <Teleport to="body">
    <div
      v-if="umkm && detail"
      class="pkt-modal-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="detail.nama"
      @click.self="emit('close')"
    >
      <div class="pkt-modal-panel umkm-detail-panel">
        <header class="pkt-modal__head">
          <div class="pkt-modal__head-meta">
            <div class="pkt-modal__badges">
              <span class="badge badge--vibe">{{ detail.kategori }}</span>
              <span class="badge" :class="getOpenStatus(detail.jamBuka).isOpen ? 'badge--open' : 'badge--closed'">
                {{ getOpenStatus(detail.jamBuka).label }}
              </span>
              <span class="badge badge--teal mono">Diskon {{ detail.diskonKupon }}</span>
            </div>
            <h2 class="umkm-detail__title">{{ detail.nama }}</h2>
          </div>

          <button type="button" class="btn btn--outline btn--sm" aria-label="Tutup" @click="emit('close')">
            <X :size="18" />
          </button>
        </header>

        <div class="pkt-modal__body umkm-detail__body">
          <div class="umkm-detail__hero">
            <img
              :src="detail.gambar || UMKM_FALLBACK_IMAGES[detail.kategori] || UMKM_FALLBACK_IMAGES.Kuliner"
              :alt="detail.nama"
              @error="onImgError($event, UMKM_FALLBACK_IMAGES[detail.kategori] || '/assets/images/umkm-gudeg.jpg')"
            />
          </div>

          <div class="umkm-detail__meta">
            <div class="umkm-detail__meta-row">
              <MapPin :size="16" class="umkm-detail__icon" />
              <span>{{ detail.alamat }} ({{ detail.kabupaten }})</span>
            </div>
            <div class="umkm-detail__meta-row">
              <Clock :size="16" class="umkm-detail__icon" />
              <span>{{ detail.jamBuka || '08.00 - 20.00 WIB' }}</span>
            </div>
            <div class="umkm-detail__meta-row">
              <Tag :size="16" class="umkm-detail__icon" />
              <span>
                Kode E-Kupon:
                <strong class="mono" style="color: var(--accent-terracotta);">{{ detail.kodePromo }}</strong>
                (klaim melalui paket perjalanan)
              </span>
            </div>
          </div>

          <section class="umkm-detail__section">
            <h3 class="umkm-detail__heading">
              <ShoppingBag :size="16" />
              <span>Katalog Produk &amp; Daftar Harga</span>
            </h3>

            <div v-if="detail.produkList && detail.produkList.length > 0" class="umkm-catalog-list">
              <div v-for="(item, idx) in detail.produkList" :key="item.id || idx" class="umkm-catalog-row">
                <span>{{ item.nama }}</span>
                <strong class="mono">{{ formatRupiahStrict(item.harga) }}</strong>
              </div>
            </div>
            <div v-else class="umkm-catalog-list">
              <div class="umkm-catalog-row">
                <span>{{ detail.menuAndalan }}</span>
                <strong class="mono">{{ formatRupiahStrict(detail.hargaRataRata) }}</strong>
              </div>
            </div>
          </section>

          <section v-if="loading || (detail.nearbyWisata && detail.nearbyWisata.length > 0)" class="umkm-detail__section">
            <h3 class="umkm-detail__heading">
              <Compass :size="16" />
              <span>Destinasi Wisata Terdekat</span>
            </h3>

            <div v-if="loading && (!detail.nearbyWisata || detail.nearbyWisata.length === 0)" class="skeleton-box" style="height: 44px; border-radius: var(--radius-sm);"></div>
            <div v-else class="chip-bar" style="margin-top: 0;">
              <RouterLink
                v-for="w in detail.nearbyWisata"
                :key="w.id"
                :to="`/destinasi/${w.id}`"
                class="filter-chip"
                @click="emit('close')"
              >
                {{ w.nama }} · {{ formatDistance(null, w.jarakMeter) }} (±{{ getWalkingMinutes(null, w.jarakMeter, w.walkingMinutes) }} mnt)
              </RouterLink>
            </div>
          </section>

          <div class="umkm-detail__actions">
            <a
              :href="detail.googleMapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--primary"
            >
              <ExternalLink :size="16" />
              Petunjuk Arah Google Maps
            </a>
            <a
              v-if="detail.instagram"
              :href="detail.instagram"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--outline"
            >
              <Instagram :size="16" />
              Instagram UMKM
            </a>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
