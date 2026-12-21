<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRight, MapPin, Ticket, RotateCcw, Clock } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict, onImgError } from '../utils/format';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';
import { useI18n } from '../composables/useI18n';
import GuideCard from './GuideCard.vue';
import PackageBookingModal from './PackageBookingModal.vue';

const props = defineProps({
  portalMode: {
    type: Boolean,
    default: false
  },
  initialPaketId: {
    type: String,
    default: ''
  },
  initialTier: {
    type: String,
    default: 'semua'
  },
  initialDurasi: {
    type: String,
    default: 'semua'
  },
  initialKabupaten: {
    type: String,
    default: 'Semua'
  },
  showGuidesDirectory: {
    type: Boolean,
    default: true
  }
});

const emit = defineEmits(['booked', 'open-passes']);
const router = useRouter();
const { isAuthenticated } = useAuth();
const { showToast } = useToast();
const { localizeTier, localizeDurationType, localizeRegion, localizePaket, localizeGuide } = useI18n();

const paketList = ref([]);
const guidesList = ref([]);
const loading = ref(true);

const kabupatenFilter = ref(props.initialKabupaten || 'Semua');
const durasiFilter = ref(props.initialDurasi || 'semua');
const tierFilter = ref(props.initialTier || 'semua');
const sortBy = ref('curated');

const modalOpen = ref(false);
const activeModalPaket = ref(null);

const kabupatenOptions = ['Semua', 'Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];

const localizedPaketList = computed(() => paketList.value.map((p) => localizePaket(p)));
const localizedGuides = computed(() => guidesList.value.map((g) => localizeGuide(g)));

const filteredPaketList = computed(() => {
  const list = localizedPaketList.value.filter((p) => {
    if (kabupatenFilter.value !== 'Semua' && p.kabupaten !== kabupatenFilter.value) return false;
    if (durasiFilter.value !== 'semua' && (p.durasiTipe || 'full-day') !== durasiFilter.value) return false;
    if (tierFilter.value !== 'semua' && p.tierBudget !== tierFilter.value) return false;
    return true;
  });

  if (sortBy.value === 'price-asc') return [...list].sort((a, b) => a.harga - b.harga);
  if (sortBy.value === 'discount-desc') {
    return [...list].sort((a, b) => (b.rataDiskonPersen || 0) - (a.rataDiskonPersen || 0));
  }
  return list;
});

const hasActiveFilter = computed(
  () => kabupatenFilter.value !== 'Semua' || durasiFilter.value !== 'semua' || tierFilter.value !== 'semua'
);

function openBooking(pkt) {
  if (!isAuthenticated.value) {
    showToast('Silakan masuk terlebih dahulu untuk memesan paket.', 'info');
    router.push({
      path: '/login',
      query: { redirect: `/paspor?paket=${encodeURIComponent(pkt.id)}` }
    });
    return;
  }
  activeModalPaket.value = paketList.value.find((item) => item.id === pkt.id) || pkt;
  modalOpen.value = true;
}

function resetFilters() {
  kabupatenFilter.value = 'Semua';
  durasiFilter.value = 'semua';
  tierFilter.value = 'semua';
  sortBy.value = 'curated';
}

function stopRoutePreview(pkt) {
  return (pkt.stops || []).map((s) => s.namaWisata.replace(/^Paket\s+/i, '')).join(' → ');
}

function handleBooked(bk) {
  emit('booked', bk);
}

watch(() => props.initialTier, (v) => { tierFilter.value = v || 'semua'; });
watch(() => props.initialDurasi, (v) => { durasiFilter.value = v || 'semua'; });
watch(() => props.initialKabupaten, (v) => { kabupatenFilter.value = v || 'Semua'; });
watch(() => props.initialPaketId, (id) => {
  if (!id || paketList.value.length === 0) return;
  const target = paketList.value.find((p) => p.id === id);
  if (target) openBooking(target);
});

async function loadData() {
  loading.value = true;
  try {
    const [pRes, gRes] = await Promise.all([apiRequest('/api/paket'), apiRequest('/api/guides')]);
    paketList.value = pRes;
    guidesList.value = gRes;
    if (props.initialPaketId) {
      const target = pRes.find((p) => p.id === props.initialPaketId);
      if (target) openBooking(target);
    }
  } catch (err) {
    console.error('Gagal memuat paket wisata:', err);
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <div class="paket-simple">
    <div class="paket-filter-bar no-print">
      <div class="chip-bar paket-filter-bar__chips">
        <button
          v-for="kab in kabupatenOptions"
          :key="kab"
          type="button"
          class="filter-chip"
          :class="{ 'is-active': kabupatenFilter === kab }"
          @click="kabupatenFilter = kab"
        >
          {{ kab === 'Semua' ? 'Semua Wilayah' : localizeRegion(kab) }}
        </button>
      </div>

      <div class="paket-filter-bar__controls">
        <select v-model="durasiFilter" class="field__select paket-filter-select" aria-label="Filter durasi paket">
          <option value="semua">Semua Durasi</option>
          <option value="full-day">1 Hari Penuh</option>
          <option value="half-day">Half-Day</option>
        </select>

        <select v-model="tierFilter" class="field__select paket-filter-select" aria-label="Filter kelas harga">
          <option value="semua">Semua Harga</option>
          <option value="hemat">Hemat</option>
          <option value="menengah">Menengah</option>
          <option value="eksklusif">Eksklusif</option>
        </select>

        <select v-model="sortBy" class="field__select paket-filter-select" aria-label="Urutkan paket">
          <option value="curated">Rekomendasi</option>
          <option value="price-asc">Harga Termurah</option>
          <option value="discount-desc">Diskon Terbesar</option>
        </select>

        <button v-if="hasActiveFilter" type="button" class="btn btn--outline btn--sm" @click="resetFilters">
          <RotateCcw :size="14" />
          Reset
        </button>
      </div>
    </div>

    <div class="paket-result-meta no-print">
      <span>Menampilkan <strong>{{ filteredPaketList.length }}</strong> paket perjalanan multi-wisata</span>
      <span v-if="portalMode" class="badge badge--teal">Pesan langsung di portal</span>
    </div>

    <div v-if="loading" class="paket-clean-grid">
      <div v-for="n in 6" :key="n" class="paket-clean-card skeleton-box" style="height: 390px;"></div>
    </div>

    <div v-else-if="filteredPaketList.length === 0" class="form-card paket-clean-empty">
      <h3>Belum ada paket yang cocok</h3>
      <p style="color: var(--ink-secondary); margin-top: 0.4rem;">
        Coba ubah wilayah, durasi, atau pilihan harga untuk melihat paket lainnya.
      </p>
      <button type="button" class="btn btn--primary btn--sm" style="margin-top: 1rem;" @click="resetFilters">
        Tampilkan Semua Paket
      </button>
    </div>

    <div v-else class="paket-clean-grid">
      <article
        v-for="pkt in filteredPaketList"
        :key="pkt.id"
        class="paket-clean-card"
        @click="openBooking(pkt)"
      >
        <div class="paket-clean-card__media">
          <img
            :src="pkt.gambar"
            :alt="pkt.nama"
            class="paket-clean-card__img"
            loading="lazy"
            @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
          />
          <div class="paket-clean-card__overlay">
            <span class="paket-clean-card__region">
              <MapPin :size="11" />
              {{ localizeRegion(pkt.kabupaten) }}
            </span>
            <span class="badge badge--glass">{{ localizeDurationType(pkt.durasiTipe) }}</span>
          </div>
        </div>

        <div class="paket-clean-card__body">
          <div class="paket-clean-card__tags">
            <span class="badge badge--vibe">{{ localizeTier(pkt.tierBudget) }}</span>
            <span class="paket-clean-card__stops-count">
              <Clock :size="12" />
              {{ (pkt.stops || []).length }} titik wisata
            </span>
          </div>

          <h2 class="paket-clean-card__title">{{ pkt.nama }}</h2>
          <p class="paket-clean-card__summary">{{ pkt.ringkasan }}</p>

          <p v-if="pkt.stops?.length" class="paket-clean-card__route">
            {{ stopRoutePreview(pkt) }}
          </p>

          <div class="paket-clean-card__voucher">
            <Ticket :size="13" />
            <span>1× voucher bebas pilih · {{ pkt.totalUmkmRute || pkt.coupons?.length || 0 }} UMKM</span>
          </div>

          <div class="paket-clean-card__foot">
            <div class="paket-clean-card__price-wrap">
              <strong class="mono paket-clean-card__price">{{ formatRupiahStrict(pkt.harga) }}</strong>
              <span class="paket-clean-card__unit">/orang</span>
            </div>
            <button type="button" class="btn btn--primary btn--sm" @click.stop="openBooking(pkt)">
              Pesan Paket
              <ArrowRight :size="14" />
            </button>
          </div>
        </div>
      </article>
    </div>

    <section v-if="showGuidesDirectory && localizedGuides.length > 0" class="paket-guides-section no-print">
      <div class="section-header" style="margin-bottom: 1.5rem;">
        <div>
          <h2 class="section-header__title" style="font-size: clamp(1.5rem, 2.5vw, 2rem);">Pemandu Lokal Opsional</h2>
          <p class="section-header__desc">
            Pemandu spesialis tiap koridor dapat ditambahkan langsung di dalam formulir pemesanan paket.
          </p>
        </div>
      </div>

      <div class="grid-3">
        <GuideCard v-for="g in localizedGuides" :key="g.id" :guide="g" />
      </div>
    </section>

    <PackageBookingModal
      v-model="modalOpen"
      :paket="activeModalPaket"
      :guides="guidesList"
      @booked="handleBooked"
    />
  </div>
</template>
