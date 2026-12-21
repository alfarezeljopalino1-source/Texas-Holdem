<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Search,
  MapPin,
  Clock,
  ArrowRight,
  Compass,
  Store,
  Ticket,
  RotateCcw,
  ShoppingBag,
  ChevronRight
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import {
  formatRupiahStrict,
  onImgError,
  getOpenStatus,
  UMKM_CATEGORIES,
  UMKM_FALLBACK_IMAGES,
  groupWisataByKabupaten
} from '../utils/format';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';
import { useI18n } from '../composables/useI18n';
import LeafletMap from '../components/LeafletMap.vue';
import UmkmDetailModal from '../components/UmkmDetailModal.vue';
import PackageBookingModal from '../components/PackageBookingModal.vue';

const route = useRoute();
const router = useRouter();
const { isAuthenticated } = useAuth();
const { showToast } = useToast();
const { localizeTier, localizeDurationType, localizeRegion, localizePaket } = useI18n();

const activeTab = ref('paket');
const searchQuery = ref('');
const selectedKabupaten = ref('Semua');
const selectedDurasi = ref('semua');
const selectedPaketId = ref('');
const selectedStopId = ref('');

const umkmQuery = ref('');
const umkmKabupaten = ref('Semua');
const umkmKategori = ref('Semua');
const umkmWisataId = ref('');
const highlightedUmkmId = ref('');
const activeUmkmDetail = ref(null);

const bookingModalOpen = ref(false);
const paketList = ref([]);
const guidesList = ref([]);
const umkmList = ref([]);
const wisataList = ref([]);
const loadingPaket = ref(true);
const loadingUmkm = ref(true);

const kabupatenOptions = ['Semua', 'Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];
const groupedWisata = computed(() => groupWisataByKabupaten(wisataList.value));

const filteredPaketList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return paketList.value
    .map((p) => localizePaket(p))
    .filter((p) => {
      if (selectedKabupaten.value !== 'Semua' && p.kabupaten !== selectedKabupaten.value) return false;
      if (selectedDurasi.value !== 'semua' && (p.durasiTipe || 'full-day') !== selectedDurasi.value) return false;
      if (q) {
        const stopNames = (p.stops || []).map((s) => s.namaWisata).join(' ');
        const hay = `${p.nama} ${p.koridor} ${p.kabupaten} ${p.ringkasan} ${stopNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
});

const selectedPaket = computed(
  () =>
    filteredPaketList.value.find((p) => p.id === selectedPaketId.value) ||
    filteredPaketList.value[0] ||
    null
);

const activeStops = computed(() => selectedPaket.value?.stops || []);

const activeStop = computed(
  () =>
    activeStops.value.find((s) => s.wisataId === selectedStopId.value) ||
    activeStops.value[0] ||
    null
);

const selectedWisataObj = computed(() =>
  umkmWisataId.value ? wisataList.value.find((w) => w.id === umkmWisataId.value) || null : null
);

function selectPaket(pkt) {
  selectedPaketId.value = pkt.id;
  selectedStopId.value = pkt.stops?.[0]?.wisataId || '';
}

function selectStopById(wisataId) {
  selectedStopId.value = wisataId;
}

function openStopUmkm(u) {
  activeUmkmDetail.value = {
    ...u,
    kabupaten: selectedPaket.value?.kabupaten || 'Yogyakarta',
    namaWisata: activeStop.value?.namaWisata || '',
    gambar: UMKM_FALLBACK_IMAGES[u.kategori] || UMKM_FALLBACK_IMAGES.Kuliner
  };
}

function openBookingModal() {
  if (!selectedPaket.value) return;
  if (!isAuthenticated.value) {
    showToast('Silakan masuk terlebih dahulu untuk memesan paket.', 'info');
    router.push({
      path: '/login',
      query: { redirect: `/paspor?paket=${encodeURIComponent(selectedPaket.value.id)}` }
    });
    return;
  }
  bookingModalOpen.value = true;
}

function syncFromRouteQuery() {
  activeTab.value = route.query.tab === 'umkm' ? 'umkm' : 'paket';
  if (route.query.q) {
    if (activeTab.value === 'umkm') umkmQuery.value = String(route.query.q);
    else searchQuery.value = String(route.query.q);
  }
  if (route.query.kabupaten) {
    if (activeTab.value === 'umkm') umkmKabupaten.value = String(route.query.kabupaten);
    else selectedKabupaten.value = String(route.query.kabupaten);
  }
  if (route.query.durasi) selectedDurasi.value = String(route.query.durasi);
  if (route.query.kategori) umkmKategori.value = String(route.query.kategori);
  if (route.query.wisata) umkmWisataId.value = String(route.query.wisata);
  if (route.query.id) selectedPaketId.value = String(route.query.id);
}

async function fetchInitial() {
  loadingPaket.value = true;
  try {
    const [pRes, wRes, gRes] = await Promise.all([
      apiRequest('/api/koridor'),
      apiRequest('/api/wisata'),
      apiRequest('/api/guides')
    ]);
    paketList.value = pRes;
    wisataList.value = wRes;
    guidesList.value = gRes;
    if (pRes.length > 0 && !selectedPaketId.value) {
      selectPaket(pRes[0]);
    } else if (selectedPaket.value) {
      selectedStopId.value = selectedPaket.value.stops?.[0]?.wisataId || '';
    }
  } catch (err) {
    console.error('Gagal memuat data peta rute:', err);
  } finally {
    loadingPaket.value = false;
  }
}

let umkmTimer = null;
async function fetchUmkm() {
  loadingUmkm.value = true;
  try {
    const params = new URLSearchParams();
    if (umkmQuery.value.trim()) params.set('q', umkmQuery.value.trim());
    if (umkmKabupaten.value !== 'Semua') params.set('kabupaten', umkmKabupaten.value);
    if (umkmKategori.value !== 'Semua') params.set('kategori', umkmKategori.value);
    if (umkmWisataId.value) params.set('wisataId', umkmWisataId.value);
    const qs = params.toString();
    umkmList.value = await apiRequest(`/api/umkm${qs ? `?${qs}` : ''}`);
  } catch (err) {
    console.error('Gagal memuat daftar UMKM:', err);
  } finally {
    loadingUmkm.value = false;
  }
}

function resetPaketFilters() {
  searchQuery.value = '';
  selectedKabupaten.value = 'Semua';
  selectedDurasi.value = 'semua';
  if (paketList.value.length > 0) selectPaket(paketList.value[0]);
  router.replace({ path: '/beranda' });
}

function resetUmkmFilters() {
  umkmQuery.value = '';
  umkmKabupaten.value = 'Semua';
  umkmKategori.value = 'Semua';
  umkmWisataId.value = '';
  highlightedUmkmId.value = '';
  router.replace({ path: '/beranda', query: { tab: 'umkm' } });
}

function handleSelectUmkmRow(u) {
  highlightedUmkmId.value = u.id;
}

function handleMapSelectUmkm(umkmId) {
  highlightedUmkmId.value = umkmId;
  const found = umkmList.value.find((u) => u.id === umkmId);
  if (found) activeUmkmDetail.value = found;
}

watch(() => route.query, syncFromRouteQuery);

watch(selectedPaket, (next) => {
  if (next && (!next.stops || !next.stops.some((s) => s.wisataId === selectedStopId.value))) {
    selectedStopId.value = next.stops?.[0]?.wisataId || '';
  }
});

watch([umkmKabupaten, umkmKategori, umkmWisataId], () => {
  fetchUmkm();
});

watch(umkmQuery, () => {
  window.clearTimeout(umkmTimer);
  umkmTimer = window.setTimeout(fetchUmkm, 240);
});

onMounted(() => {
  syncFromRouteQuery();
  fetchInitial();
  fetchUmkm();
});
</script>

<template>
  <div class="page-shell atlas-page">
    <section class="atlas-header">
      <div class="container">
        <div class="atlas-header__top">
          <div>
            <h1 class="atlas-header__title">
              {{ activeTab === 'paket' ? 'Peta Perjalanan Multi-Wisata' : 'Peta & Pencarian UMKM Jogja' }}
            </h1>
            <p class="atlas-header__hint">
              <template v-if="activeTab === 'paket'">
                Klik salah satu paket di daftar untuk melihat urutan pemberhentian, warung UMKM di tiap wisata, dan pesan 1× voucher bebas pilih.
              </template>
              <template v-else>
                Pilih kategori atau wilayah, lalu klik warung UMKM di daftar maupun pin oranye pada peta untuk melihat penjelasan gerai &amp; katalog harga.
              </template>
            </p>
          </div>

          <div class="atlas-mode-switch" role="tablist" aria-label="Pilih mode peta">
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'paket'"
              class="atlas-mode-btn"
              :class="{ 'is-active': activeTab === 'paket' }"
              @click="activeTab = 'paket'"
            >
              <Compass :size="15" />
              <span>Rute Paket</span>
              <span class="atlas-mode-count mono">{{ filteredPaketList.length }}</span>
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'umkm'"
              class="atlas-mode-btn"
              :class="{ 'is-active': activeTab === 'umkm' }"
              @click="activeTab = 'umkm'"
            >
              <Store :size="15" />
              <span>Cari UMKM</span>
              <span class="atlas-mode-count mono">{{ umkmList.length }}</span>
            </button>
          </div>
        </div>

        <div v-if="activeTab === 'paket'" class="atlas-bar">
          <div class="chip-bar atlas-chips">
            <button
              v-for="kab in kabupatenOptions"
              :key="kab"
              type="button"
              class="filter-chip"
              :class="{ 'is-active': selectedKabupaten === kab }"
              @click="selectedKabupaten = kab"
            >
              {{ kab === 'Semua' ? 'Semua Wilayah' : localizeRegion(kab) }}
            </button>
          </div>

          <div class="atlas-bar__right">
            <select v-model="selectedDurasi" class="field__select atlas-select" aria-label="Filter durasi paket">
              <option value="semua">Semua Durasi</option>
              <option value="full-day">1 Hari Penuh</option>
              <option value="half-day">Half-Day</option>
            </select>

            <div class="atlas-search">
              <Search :size="15" class="atlas-search__icon" />
              <input
                v-model="searchQuery"
                type="search"
                class="field__input atlas-search__input"
                placeholder="Cari paket..."
                aria-label="Cari paket atau destinasi"
              />
            </div>
          </div>
        </div>

        <div v-else class="atlas-bar">
          <div class="chip-bar atlas-chips">
            <button
              type="button"
              class="filter-chip"
              :class="{ 'is-active': umkmKategori === 'Semua' }"
              @click="umkmKategori = 'Semua'"
            >
              Semua Kategori
            </button>
            <button
              v-for="cat in UMKM_CATEGORIES"
              :key="cat"
              type="button"
              class="filter-chip"
              :class="{ 'is-active': umkmKategori === cat }"
              @click="umkmKategori = cat"
            >
              {{ cat }}
            </button>
          </div>

          <div class="atlas-bar__right">
            <select v-model="umkmKabupaten" class="field__select atlas-select" aria-label="Filter kabupaten UMKM">
              <option v-for="kab in kabupatenOptions" :key="kab" :value="kab">
                {{ kab === 'Semua' ? '5 Kabupaten' : localizeRegion(kab) }}
              </option>
            </select>

            <select v-model="umkmWisataId" class="field__select atlas-select" aria-label="Filter kedekatan destinasi">
              <option value="">Dekat Semua Wisata</option>
              <optgroup v-for="group in groupedWisata" :key="group.kabupaten" :label="group.kabupaten">
                <option v-for="w in group.items" :key="w.id" :value="w.id">{{ w.nama }}</option>
              </optgroup>
            </select>

            <div class="atlas-search">
              <Search :size="15" class="atlas-search__icon" />
              <input
                v-model="umkmQuery"
                type="search"
                class="field__input atlas-search__input"
                placeholder="Cari UMKM / produk..."
                aria-label="Cari usaha atau produk UMKM"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="container atlas-workbench">
      <div class="atlas-rail" :class="{ 'atlas-rail--empty': activeTab === 'paket' ? filteredPaketList.length === 0 : umkmList.length === 0 }">
        <template v-if="activeTab === 'paket'">
          <div v-if="loadingPaket" class="atlas-rail__skeletons">
            <div v-for="n in 5" :key="n" class="skeleton-box" style="height: 82px; border-radius: var(--radius-md);"></div>
          </div>

          <div v-else-if="filteredPaketList.length === 0" class="atlas-empty">
            <Compass :size="28" style="opacity: 0.45;" />
            <strong>Belum ada paket yang cocok</strong>
            <button type="button" class="btn btn--outline btn--sm" @click="resetPaketFilters">
              <RotateCcw :size="14" /> Reset filter
            </button>
          </div>

          <button
            v-for="pkt in filteredPaketList"
            :key="pkt.id"
            type="button"
            class="atlas-item"
            :class="{ 'is-selected': selectedPaket?.id === pkt.id }"
            @click="selectPaket(pkt)"
          >
            <img
              :src="pkt.gambar"
              :alt="pkt.nama"
              class="atlas-item__thumb"
              loading="lazy"
              @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
            />
            <div class="atlas-item__body">
              <div class="atlas-item__meta">
                <span>{{ localizeRegion(pkt.kabupaten) }}</span>
                <span>{{ localizeDurationType(pkt.durasiTipe) }}</span>
              </div>
              <strong class="atlas-item__title">{{ pkt.nama }}</strong>
              <div class="atlas-item__foot">
                <span class="atlas-item__stat">{{ (pkt.stops || []).length }} wisata · {{ pkt.totalUmkmRute || 0 }} UMKM</span>
                <span class="mono atlas-item__price">{{ formatRupiahStrict(pkt.harga) }}</span>
              </div>
            </div>
          </button>
        </template>

        <template v-else>
          <div v-if="loadingUmkm" class="atlas-rail__skeletons">
            <div v-for="n in 5" :key="n" class="skeleton-box" style="height: 82px; border-radius: var(--radius-md);"></div>
          </div>

          <div v-else-if="umkmList.length === 0" class="atlas-empty">
            <Store :size="28" style="opacity: 0.45;" />
            <strong>Belum ada UMKM yang cocok</strong>
            <button type="button" class="btn btn--outline btn--sm" @click="resetUmkmFilters">
              <RotateCcw :size="14" /> Reset filter
            </button>
          </div>

          <div
            v-for="u in umkmList"
            :key="u.id"
            class="atlas-item atlas-item--umkm"
            :class="{ 'is-selected': highlightedUmkmId === u.id }"
            @click="handleSelectUmkmRow(u)"
          >
            <img
              :src="u.gambar || UMKM_FALLBACK_IMAGES[u.kategori] || UMKM_FALLBACK_IMAGES.Kuliner"
              :alt="u.nama"
              class="atlas-item__thumb"
              loading="lazy"
              @error="onImgError($event, UMKM_FALLBACK_IMAGES[u.kategori] || '/assets/images/umkm-gudeg.jpg')"
            />
            <div class="atlas-item__body">
              <div class="atlas-item__meta">
                <span>{{ u.kategori }} · -{{ u.diskonPersen || 15 }}%</span>
                <span :class="getOpenStatus(u.jamBuka).isOpen ? 'atlas-dot--open' : 'atlas-dot--closed'">
                  {{ getOpenStatus(u.jamBuka).label }}
                </span>
              </div>
              <strong class="atlas-item__title">{{ u.nama }}</strong>
              <div class="atlas-item__foot">
                <span class="atlas-item__stat">{{ u.kabupaten }}</span>
                <button
                  type="button"
                  class="atlas-item__action"
                  @click.stop="activeUmkmDetail = u"
                >
                  <ShoppingBag :size="12" /> Detail
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="atlas-stage">
        <div v-if="activeTab === 'paket' && selectedPaket" class="atlas-stage__head">
          <div style="min-width: 0;">
            <div class="atlas-stage__eyebrow">
              <span>{{ localizeRegion(selectedPaket.kabupaten) }}</span>
              <span>{{ localizeTier(selectedPaket.tierBudget) }}</span>
              <span>{{ (selectedPaket.stops || []).length }} pemberhentian</span>
            </div>
            <h2 class="atlas-stage__title">{{ selectedPaket.nama }}</h2>
          </div>

          <span class="atlas-voucher-pill">
            <Ticket :size="14" />
            <span>1× voucher · {{ selectedPaket.totalUmkmRute || 0 }} UMKM</span>
          </span>
        </div>

        <div class="atlas-stage__map">
          <LeafletMap
            v-if="activeTab === 'paket'"
            :wisata-list="[]"
            :umkm-list="[]"
            :corridor-stops="activeStops"
            :highlighted-id="activeStop?.wisataId || ''"
            :focus-pan="true"
            height="100%"
            @select-wisata="selectStopById"
          />
          <LeafletMap
            v-else
            :wisata-list="selectedWisataObj ? [selectedWisataObj] : []"
            :umkm-list="umkmList"
            :ring-center="selectedWisataObj ? selectedWisataObj.koordinat : null"
            :highlighted-id="highlightedUmkmId"
            :focus-pan="true"
            height="100%"
            @select-umkm="handleMapSelectUmkm"
          />
        </div>

        <div v-if="activeTab === 'paket' && selectedPaket" class="atlas-flap">
          <div class="atlas-stops-row" role="tablist" aria-label="Urutan pemberhentian wisata">
            <template v-for="(stop, idx) in activeStops" :key="stop.wisataId">
              <button
                type="button"
                role="tab"
                :aria-selected="activeStop?.wisataId === stop.wisataId"
                class="atlas-stop-btn"
                :class="{ 'is-active': activeStop?.wisataId === stop.wisataId }"
                @click="selectStopById(stop.wisataId)"
              >
                <span class="atlas-stop-btn__num mono">0{{ stop.urutan }}</span>
                <span class="atlas-stop-btn__name">{{ stop.namaWisata }}</span>
              </button>
              <ChevronRight v-if="idx < activeStops.length - 1" :size="14" class="atlas-stop-arrow" aria-hidden="true" />
            </template>
          </div>

          <div v-if="activeStop" class="atlas-stop-detail">
            <img
              :src="activeStop.gambar"
              :alt="activeStop.namaWisata"
              class="atlas-stop-detail__img"
              loading="lazy"
              @error="onImgError($event, '/assets/images/wisata-keraton.jpg')"
            />
            <div class="atlas-stop-detail__body">
              <div class="atlas-stop-detail__head">
                <strong>{{ activeStop.namaWisata }}</strong>
                <span class="mono atlas-stop-detail__time">
                  <Clock :size="12" /> {{ activeStop.waktuSlot }} · {{ activeStop.jamLabel }}
                </span>
              </div>
              <p class="atlas-stop-detail__note">{{ activeStop.catatanRute }}</p>

              <div v-if="activeStop.umkmList && activeStop.umkmList.length > 0" class="atlas-stop-umkm">
                <span class="atlas-stop-umkm__label">UMKM di sekitar titik ini:</span>
                <button
                  v-for="u in activeStop.umkmList"
                  :key="u.id"
                  type="button"
                  class="atlas-umkm-chip"
                  @click="openStopUmkm(u)"
                >
                  <Store :size="11" />
                  <span>{{ u.nama }}</span>
                  <span class="mono atlas-umkm-chip__disc">-{{ u.diskonPersen }}%</span>
                </button>
              </div>
            </div>
          </div>

          <div class="atlas-flap__foot">
            <p class="atlas-flap__rule">
              <MapPin :size="14" />
              <span>Bebas tukar <strong>1 voucher</strong> di salah satu UMKM pemberhentian mana pun (hanya berlaku 1 kali pakai).</span>
            </p>
            <div class="atlas-flap__actions">
              <button type="button" class="btn btn--primary btn--sm" @click="openBookingModal">
                Pesan Paket
                <ArrowRight :size="14" />
              </button>
            </div>
          </div>
        </div>

        <div v-else-if="activeTab === 'umkm'" class="atlas-flap atlas-flap--compact">
          <p class="atlas-flap__rule">
            <Store :size="14" />
            <span>
              Menampilkan <strong>{{ umkmList.length }}</strong> UMKM terverifikasi.
              Klik titik pada peta atau tombol <strong>Detail</strong> untuk melihat penjelasan gerai, katalog harga produk &amp; info e-kupon.
            </span>
          </p>
          <button
            v-if="umkmKategori !== 'Semua' || umkmKabupaten !== 'Semua' || umkmWisataId || umkmQuery"
            type="button"
            class="btn btn--outline btn--sm"
            @click="resetUmkmFilters"
          >
            <RotateCcw :size="14" /> Reset
          </button>
        </div>
      </div>
    </section>

    <UmkmDetailModal :umkm="activeUmkmDetail" @close="activeUmkmDetail = null" />
    <PackageBookingModal
      v-model="bookingModalOpen"
      :paket="selectedPaket"
      :guides="guidesList"
    />
  </div>
</template>
