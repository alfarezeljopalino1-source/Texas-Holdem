<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import {
  X,
  MapPin,
  Clock,
  Tag,
  Copy,
  Check,
  ExternalLink,
  Instagram,
  ShoppingBag,
  Compass,
  Footprints,
  ArrowUpRight,
  BadgeCheck
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import {
  formatRupiahStrict,
  formatDistance,
  getWalkingMinutes,
  getOpenStatus,
  onImgError,
  UMKM_FALLBACK_IMAGES
} from '../utils/format';

const props = defineProps({
  umkm: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['close']);

const detail = ref(null);
const loading = ref(false);
const copied = ref(false);
let copyTimer = null;
let prevBodyOverflow = null;

const heroImage = computed(() => {
  if (!detail.value) return UMKM_FALLBACK_IMAGES.Kuliner;
  return (
    detail.value.gambar ||
    UMKM_FALLBACK_IMAGES[detail.value.kategori] ||
    UMKM_FALLBACK_IMAGES.Kuliner
  );
});

const fallbackImage = computed(() => {
  if (!detail.value) return UMKM_FALLBACK_IMAGES.Kuliner;
  return UMKM_FALLBACK_IMAGES[detail.value.kategori] || UMKM_FALLBACK_IMAGES.Kuliner;
});

const openStatus = computed(() => {
  if (!detail.value || (loading.value && !detail.value.jamBuka)) {
    return null;
  }
  return getOpenStatus(detail.value.jamBuka);
});

const hasCatalog = computed(
  () => Array.isArray(detail.value?.produkList) && detail.value.produkList.length > 0
);

const walkInfo = computed(() => {
  if (!detail.value) return '';
  if (detail.value.jarakMeter == null && detail.value.jarakKm == null) return '';
  const dist = formatDistance(detail.value.jarakKm, detail.value.jarakMeter);
  const mins = getWalkingMinutes(
    detail.value.jarakKm,
    detail.value.jarakMeter,
    detail.value.walkingMinutes
  );
  return `${dist} · ±${mins} mnt jalan`;
});

const contextSubtitle = computed(() => {
  if (!detail.value) return '';
  const parts = [];
  if (detail.value.kabupaten) parts.push(detail.value.kabupaten);
  if (detail.value.namaWisata) parts.push(`Sekitar ${detail.value.namaWisata}`);
  return parts.join(' · ');
});

const discountLabel = computed(() => {
  if (!detail.value) return '';
  if (detail.value.diskonKupon) return detail.value.diskonKupon;
  if (detail.value.diskonPersen) return `${detail.value.diskonPersen}%`;
  return '15%';
});

function lockBodyScroll() {
  if (prevBodyOverflow === null) {
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
}

function unlockBodyScroll() {
  if (prevBodyOverflow !== null) {
    document.body.style.overflow = prevBodyOverflow;
    prevBodyOverflow = null;
  }
}

async function copyPromoCode() {
  const code = detail.value?.kodePromo;
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
  } catch {
    const input = document.createElement('textarea');
    input.value = code;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
  }
  copied.value = true;
  window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    copied.value = false;
  }, 1800);
}

function handleKeydown(e) {
  if (e.key === 'Escape' && props.umkm) {
    emit('close');
  }
}

watch(
  () => props.umkm,
  async (val) => {
    copied.value = false;
    if (!val) {
      detail.value = null;
      loading.value = false;
      unlockBodyScroll();
      return;
    }
    lockBodyScroll();
    detail.value = {
      ...val,
      produkList: Array.isArray(val.produkList) ? val.produkList : [],
      nearbyWisata: Array.isArray(val.nearbyWisata) ? val.nearbyWisata : []
    };
    if (!val.id || val.id === 'preview') return;
    loading.value = true;
    try {
      const res = await apiRequest(`/api/umkm/${encodeURIComponent(val.id)}`);
      if (props.umkm?.id === val.id) {
        detail.value = {
          ...res,
          jarakMeter: val.jarakMeter ?? res.jarakMeter,
          jarakKm: val.jarakKm ?? res.jarakKm,
          walkingMinutes: val.walkingMinutes ?? res.walkingMinutes,
          namaWisata: val.namaWisata || res.namaWisata
        };
      }
    } catch {
    } finally {
      if (props.umkm?.id === val.id) {
        loading.value = false;
      }
    }
  },
  { immediate: true }
);

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  window.clearTimeout(copyTimer);
  unlockBodyScroll();
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="umkm && detail"
      class="pkt-modal-backdrop umkm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="detail.nama"
      @click.self="emit('close')"
    >
      <div class="umkm-dossier">
        <button
          type="button"
          class="umkm-dossier__close"
          aria-label="Tutup detail UMKM"
          @click="emit('close')"
        >
          <X :size="18" />
        </button>

        <div class="umkm-dossier__layout">
          <aside class="umkm-dossier__aside">
            <div class="umkm-dossier__media">
              <img
                :src="heroImage"
                :alt="detail.nama"
                class="umkm-dossier__img"
                @error="onImgError($event, fallbackImage)"
              />
              <div class="umkm-dossier__media-scrim"></div>
              <div class="umkm-dossier__media-tags">
                <span class="umkm-dossier__discount mono">
                  <Tag :size="12" />
                  Diskon {{ discountLabel }}
                </span>
                <span v-if="walkInfo" class="umkm-dossier__walk">
                  <Footprints :size="12" />
                  {{ walkInfo }}
                </span>
              </div>
            </div>

            <div class="umkm-voucher-stub">
              <div class="umkm-voucher-stub__top">
                <span class="umkm-voucher-stub__label">Kode e-kupon paket</span>
                <span class="umkm-voucher-stub__badge">1× pakai</span>
              </div>

              <div class="umkm-voucher-stub__code-row">
                <strong v-if="detail.kodePromo" class="umkm-voucher-stub__code mono">
                  {{ detail.kodePromo }}
                </strong>
                <span v-else class="umkm-voucher-stub__code-loading skeleton-box"></span>

                <button
                  v-if="detail.kodePromo"
                  type="button"
                  class="umkm-voucher-stub__copy"
                  :class="{ 'is-copied': copied }"
                  @click="copyPromoCode"
                >
                  <Check v-if="copied" :size="14" />
                  <Copy v-else :size="14" />
                  <span>{{ copied ? 'Tersalin' : 'Salin' }}</span>
                </button>
              </div>

              <p class="umkm-voucher-stub__note">
                Dapat ditukarkan satu kali saat perjalanan paket wisata yang melewati gerai ini.
              </p>
            </div>

            <div class="umkm-aside-info">
              <div class="umkm-aside-info__row">
                <MapPin :size="15" class="umkm-aside-info__icon" />
                <div>
                  <span class="umkm-aside-info__label">Alamat gerai</span>
                  <p class="umkm-aside-info__value">{{ detail.alamat || 'Alamat sedang dimuat...' }}</p>
                </div>
              </div>
              <div class="umkm-aside-info__row">
                <Clock :size="15" class="umkm-aside-info__icon" />
                <div>
                  <span class="umkm-aside-info__label">Jam operasional</span>
                  <p class="umkm-aside-info__value mono">
                    <span v-if="detail.jamBuka">{{ detail.jamBuka }}</span>
                    <span v-else-if="loading">Memuat jadwal...</span>
                    <span v-else>08.00 - 20.00 WIB</span>
                  </p>
                </div>
              </div>
            </div>
          </aside>

          <div class="umkm-dossier__content">
            <header class="umkm-dossier__head">
              <div class="umkm-dossier__badges">
                <span class="badge badge--vibe">{{ detail.kategori }}</span>
                <span
                  v-if="openStatus"
                  class="badge"
                  :class="openStatus.isOpen ? 'badge--open' : 'badge--closed'"
                >
                  {{ openStatus.label }}
                </span>
                <span v-else class="umkm-dossier__status-wait">Memuat jam...</span>
                <span class="umkm-dossier__verified">
                  <BadgeCheck :size="14" />
                  Mitra resmi
                </span>
              </div>

              <h2 class="umkm-dossier__title">{{ detail.nama }}</h2>
              <p v-if="contextSubtitle" class="umkm-dossier__subtitle">{{ contextSubtitle }}</p>
            </header>

            <section class="umkm-dossier__section">
              <div class="umkm-dossier__heading-row">
                <h3 class="umkm-dossier__heading">
                  <ShoppingBag :size="15" />
                  <span>{{ hasCatalog ? 'Katalog produk & harga' : 'Menu andalan' }}</span>
                </h3>
                <span v-if="hasCatalog" class="umkm-dossier__count mono">
                  {{ detail.produkList.length }} item
                </span>
              </div>

              <div v-if="hasCatalog" class="umkm-menu-table">
                <div
                  v-for="(item, idx) in detail.produkList"
                  :key="item.id || idx"
                  class="umkm-menu-row"
                >
                  <span class="umkm-menu-row__name">{{ item.nama }}</span>
                  <span class="umkm-menu-row__leader" aria-hidden="true"></span>
                  <strong class="umkm-menu-row__price mono">{{ formatRupiahStrict(item.harga) }}</strong>
                </div>
              </div>

              <div v-else-if="loading" class="umkm-menu-skeletons">
                <div class="skeleton-box" style="height: 36px; border-radius: var(--radius-xs);"></div>
                <div class="skeleton-box" style="height: 36px; border-radius: var(--radius-xs);"></div>
              </div>

              <div v-else class="umkm-menu-table">
                <div class="umkm-menu-row">
                  <div class="umkm-menu-row__stack">
                    <span class="umkm-menu-row__name">{{ detail.menuAndalan }}</span>
                    <span class="umkm-menu-row__hint">Estimasi harga rata-rata per porsi atau item</span>
                  </div>
                  <strong class="umkm-menu-row__price mono">{{ formatRupiahStrict(detail.hargaRataRata) }}</strong>
                </div>
              </div>

              <p class="umkm-dossier__price-note">
                Harga reguler di gerai. Potongan {{ discountLabel }} berlaku dengan menunjukkan e-kupon paket perjalanan.
              </p>
            </section>

            <section
              v-if="loading || (detail.nearbyWisata && detail.nearbyWisata.length > 0)"
              class="umkm-dossier__section"
            >
              <h3 class="umkm-dossier__heading">
                <Compass :size="15" />
                <span>Destinasi wisata terdekat</span>
              </h3>

              <div
                v-if="loading && (!detail.nearbyWisata || detail.nearbyWisata.length === 0)"
                class="skeleton-box"
                style="height: 46px; border-radius: var(--radius-sm);"
              ></div>

              <div v-else class="umkm-nearby-list">
                <RouterLink
                  v-for="w in detail.nearbyWisata"
                  :key="w.id"
                  :to="`/destinasi/${w.id}`"
                  class="umkm-nearby-row"
                  @click="emit('close')"
                >
                  <div class="umkm-nearby-row__info">
                    <strong>{{ w.nama }}</strong>
                    <span class="mono">
                      {{ formatDistance(null, w.jarakMeter) }} · ±{{ getWalkingMinutes(null, w.jarakMeter, w.walkingMinutes) }} mnt jalan
                    </span>
                  </div>
                  <ArrowUpRight :size="16" class="umkm-nearby-row__arrow" />
                </RouterLink>
              </div>
            </section>
          </div>
        </div>

        <footer class="umkm-dossier__footer">
          <div class="umkm-dossier__footer-secondary">
            <a
              v-if="detail.instagram"
              :href="detail.instagram"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--outline btn--sm"
            >
              <Instagram :size="15" />
              Instagram UMKM
            </a>
            <span v-else class="umkm-dossier__footer-hint">
              Arah rute menuju gerai dibuka lewat Google Maps.
            </span>
          </div>

          <a
            :href="detail.googleMapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--primary umkm-dossier__cta"
          >
            <ExternalLink :size="16" />
            Petunjuk Arah Google Maps
          </a>
        </footer>
      </div>
    </div>
  </Teleport>
</template>
