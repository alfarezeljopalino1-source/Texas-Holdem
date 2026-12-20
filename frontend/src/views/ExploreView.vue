<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Search, RotateCcw, MapPin, Tag, Clock, ArrowRight, Compass, Store } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict, onImgError, UMKM_CATEGORIES, groupWisataByKabupaten } from '../utils/format';
import { useI18n } from '../composables/useI18n';
import LeafletMap from '../components/LeafletMap.vue';
import UmkmCard from '../components/UmkmCard.vue';
import UmkmDetailModal from '../components/UmkmDetailModal.vue';

const route = useRoute();
const router = useRouter();
const { t, localizeTier, localizeDurationType, localizeRegion, localizePaket } = useI18n();

const activeTab = ref('paket');
const searchQuery = ref('');
const selectedKabupaten = ref('Semua');
const selectedDurasi = ref('semua');
const selectedTier = ref('semua');
const activePaketId = ref('');

const umkmQuery = ref('');
const umkmKabupaten = ref('Semua');
const umkmKategori = ref('Semua');
const umkmWisataId = ref('');
const highlightedUmkmId = ref('');
const activeUmkmDetail = ref(null);

const paketList = ref([]);
const umkmList = ref([]);
const wisataList = ref([]);
const loadingPaket = ref(true);
const loadingUmkm = ref(true);

const kabupatenOptions = ['Semua', 'Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];
const groupedWisata = computed(() => groupWisataByKabupaten(wisataList.value));

const localizedPaketList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return paketList.value
    .map((p) => localizePaket(p))
    .filter((p) => {
      if (selectedKabupaten.value !== 'Semua' && p.kabupaten !== selectedKabupaten.value) return false;
      if (selectedDurasi.value !== 'semua' && (p.durasiTipe || 'full-day') !== selectedDurasi.value) return false;
      if (selectedTier.value !== 'semua' && p.tierBudget !== selectedTier.value) return false;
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
    localizedPaketList.value.find((p) => p.id === activePaketId.value) ||
    localizedPaketList.value[0] ||
    null
);

const activeCorridorStops = computed(() => selectedPaket.value?.stops || []);

const selectedWisataObj = computed(() =>
  umkmWisataId.value ? wisataList.value.find((w) => w.id === umkmWisataId.value) || null : null
);

function syncFromRouteQuery() {
  activeTab.value = route.query.tab === 'umkm' ? 'umkm' : 'paket';
  searchQuery.value = String(route.query.q || '');
  selectedKabupaten.value = String(route.query.kabupaten || 'Semua');
  selectedDurasi.value = String(route.query.durasi || 'semua');
  selectedTier.value = String(route.query.tier || 'semua');
  if (route.query.tab === 'umkm') {
    umkmQuery.value = String(route.query.q || '');
    umkmKabupaten.value = String(route.query.kabupaten || 'Semua');
    umkmKategori.value = String(route.query.kategori || 'Semua');
    umkmWisataId.value = String(route.query.wisata || '');
  }
}

async function fetchInitial() {
  loadingPaket.value = true;
  try {
    const [pRes, wRes] = await Promise.all([apiRequest('/api/koridor'), apiRequest('/api/wisata')]);
    paketList.value = pRes;
    wisataList.value = wRes;
    if (!activePaketId.value && pRes.length > 0) {
      activePaketId.value = pRes[0].id;
    }
  } catch (err) {
    console.error('Gagal memuat daftar paket:', err);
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

function switchTab(tab) {
  activeTab.value = tab;
  if (tab === 'umkm' && umkmList.value.length === 0) {
    fetchUmkm();
  }
}

function resetFilters() {
  searchQuery.value = '';
  selectedKabupaten.value = 'Semua';
  selectedDurasi.value = 'semua';
  selectedTier.value = 'semua';
  activePaketId.value = paketList.value[0]?.id || '';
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

function openPaket(pktId) {
  router.push({ path: '/paket', query: { id: pktId } });
}

function handleMapSelectUmkm(umkmId) {
  highlightedUmkmId.value = umkmId;
  const found = umkmList.value.find((u) => u.id === umkmId);
  if (found) activeUmkmDetail.value = found;
}

watch(() => route.query, syncFromRouteQuery);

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
  <div class="page-shell">
    <section class="explore-header">
      <div class="container">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap;">
          <div>
            <h1 style="font-size: var(--text-3xl);">
              {{ activeTab === 'paket' ? t('explore.title') : 'Peta & Pencarian UMKM Wisata DIY' }}
            </h1>
            <div class="explore-tabs" role="tablist" aria-label="Mode pencarian peta">
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'paket'"
                class="filter-chip"
                :class="{ 'is-active': activeTab === 'paket' }"
                @click="switchTab('paket')"
              >
                <Compass :size="14" />
                Paket Wisata ({{ localizedPaketList.length }})
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'umkm'"
                class="filter-chip"
                :class="{ 'is-active': activeTab === 'umkm' }"
                @click="switchTab('umkm')"
              >
                <Store :size="14" />
                Cari UMKM ({{ umkmList.length }})
              </button>
            </div>
          </div>

          <span class="badge badge--teal mono">
            {{ activeTab === 'paket' ? `${localizedPaketList.length} Paket Tersedia` : `${umkmList.length} UMKM Terverifikasi` }}
          </span>
        </div>

        <div v-if="activeTab === 'paket'" class="explore-filters">
          <div style="position: relative;">
            <Search
              :size="16"
              style="position: absolute; left: 0.9rem; top: 50%; transform: translateY(-50%); color: var(--ink-muted);"
            />
            <input
              v-model="searchQuery"
              type="search"
              class="field__input"
              style="padding-left: 2.5rem;"
              :placeholder="t('explore.searchPlaceholder')"
              :aria-label="t('explore.searchPlaceholder')"
            />
          </div>

          <select v-model="selectedKabupaten" class="field__select" :aria-label="t('hero.regency')">
            <option v-for="kab in kabupatenOptions" :key="kab" :value="kab">
              {{ kab === 'Semua' ? t('explore.allRegencies') : localizeRegion(kab) }}
            </option>
          </select>

          <select v-model="selectedDurasi" class="field__select" :aria-label="t('hero.duration')">
            <option value="semua">{{ t('hero.allDurations') }}</option>
            <option value="full-day">{{ t('paket.fullDay') }}</option>
            <option value="half-day">{{ t('paket.halfDay') }}</option>
          </select>

          <select v-model="selectedTier" class="field__select" :aria-label="t('hero.budget')">
            <option value="semua">{{ t('explore.allBudgets') }}</option>
            <option value="hemat">{{ t('paket.hemat') }}</option>
            <option value="menengah">{{ t('paket.menengah') }}</option>
            <option value="eksklusif">{{ t('paket.eksklusif') }}</option>
          </select>

          <button type="button" class="btn btn--outline btn--sm" @click="resetFilters">
            <RotateCcw :size="14" />
            {{ t('explore.reset') }}
          </button>
        </div>

        <div v-else class="explore-filters">
          <div style="position: relative;">
            <Search
              :size="16"
              style="position: absolute; left: 0.9rem; top: 50%; transform: translateY(-50%); color: var(--ink-muted);"
            />
            <input
              v-model="umkmQuery"
              type="search"
              class="field__input"
              style="padding-left: 2.5rem;"
              placeholder="Cari nama usaha, menu, produk, atau alamat..."
              aria-label="Cari UMKM wisata"
            />
          </div>

          <select v-model="umkmKabupaten" class="field__select" aria-label="Filter kabupaten UMKM">
            <option v-for="kab in kabupatenOptions" :key="kab" :value="kab">
              {{ kab === 'Semua' ? 'Semua Kabupaten (5 DIY)' : localizeRegion(kab) }}
            </option>
          </select>

          <select v-model="umkmKategori" class="field__select" aria-label="Filter kategori UMKM">
            <option value="Semua">Semua Kategori</option>
            <option v-for="cat in UMKM_CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
          </select>

          <select v-model="umkmWisataId" class="field__select" aria-label="Filter kedekatan destinasi">
            <option value="">Dekat Semua Destinasi</option>
            <optgroup v-for="group in groupedWisata" :key="group.kabupaten" :label="group.kabupaten">
              <option v-for="w in group.items" :key="w.id" :value="w.id">{{ w.nama }}</option>
            </optgroup>
          </select>

          <button type="button" class="btn btn--outline btn--sm" @click="resetUmkmFilters">
            <RotateCcw :size="14" />
            {{ t('explore.reset') }}
          </button>
        </div>
      </div>
    </section>

    <div v-if="activeTab === 'paket'" class="container split-explorer">
      <div>
        <div v-if="loadingPaket" class="split-explorer__list">
          <div v-for="n in 4" :key="n" class="dest-card skeleton-box" style="height: 290px;"></div>
        </div>

        <div
          v-else-if="localizedPaketList.length === 0"
          class="form-card"
          style="text-align: center; padding: 3rem 1.5rem;"
        >
          <h3>{{ t('paket.emptyTitle') }}</h3>
          <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
            {{ t('paket.emptyDesc') }}
          </p>
          <button type="button" class="btn btn--primary btn--sm" style="margin-top: 1rem;" @click="resetFilters">
            {{ t('explore.resetFilter') }}
          </button>
        </div>

        <div v-else class="split-explorer__list">
          <article
            v-for="pkt in localizedPaketList"
            :key="pkt.id"
            class="dest-card"
            :class="{ 'is-highlighted': selectedPaket?.id === pkt.id }"
            style="cursor: pointer;"
            @mouseenter="activePaketId = pkt.id"
            @click="activePaketId = pkt.id"
          >
            <div class="dest-card__media" style="aspect-ratio: 16 / 9;">
              <img
                :src="pkt.gambar"
                :alt="pkt.nama"
                class="dest-card__img"
                loading="lazy"
                @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
              />
              <div class="dest-card__overlay-top">
                <span class="badge badge--slate">
                  <MapPin :size="11" />
                  {{ localizeRegion(pkt.kabupaten) }}
                </span>
                <span class="badge badge--teal">{{ localizeTier(pkt.tierBudget) }}</span>
              </div>
            </div>

            <div class="dest-card__body">
              <div class="dest-card__meta-row">
                <span style="display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.78rem; color: var(--ink-muted);">
                  <Clock :size="13" />
                  {{ localizeDurationType(pkt.durasiTipe) }} · {{ (pkt.stops || []).length }} titik rute
                </span>
                <span class="badge badge--vibe">
                  <Tag :size="11" />
                  {{ pkt.coupons?.length || 0 }} kupon makan termasuk
                </span>
              </div>

              <h3 class="dest-card__title">{{ pkt.nama }}</h3>
              <p class="dest-card__summary">{{ pkt.ringkasan }}</p>

              <div class="dest-card__tags" style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
                <span
                  v-for="stop in pkt.stops || []"
                  :key="`${pkt.id}-${stop.urutan}`"
                  class="badge badge--vibe"
                  style="font-size: 0.7rem;"
                >
                  {{ stop.urutan }}. {{ stop.namaWisata }}
                </span>
              </div>

              <div class="dest-card__footer">
                <span class="dest-card__price mono">
                  {{ formatRupiahStrict(pkt.harga) }}
                  <span style="font-family: var(--font-sans); font-size: 0.75rem; color: var(--ink-muted); font-weight: 500;">/org</span>
                </span>
                <button type="button" class="btn btn--primary btn--sm" @click.stop="openPaket(pkt.id)">
                  Pesan Paket
                  <ArrowRight :size="14" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>

      <aside class="split-explorer__map" aria-label="Peta rute paket tersinkronisasi">
        <LeafletMap
          :wisata-list="[]"
          :umkm-list="[]"
          :corridor-stops="activeCorridorStops"
          height="100%"
        />
      </aside>
    </div>

    <div v-else class="container split-explorer">
      <div>
        <div v-if="loadingUmkm" class="split-explorer__list">
          <div v-for="n in 4" :key="n" class="dest-card skeleton-box" style="height: 310px;"></div>
        </div>

        <div
          v-else-if="umkmList.length === 0"
          class="form-card"
          style="text-align: center; padding: 3rem 1.5rem;"
        >
          <h3>{{ t('explore.emptyUmkmTitle') }}</h3>
          <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
            Coba ubah kata kunci pencarian, kategori usaha, atau pilihan kabupaten.
          </p>
          <button type="button" class="btn btn--primary btn--sm" style="margin-top: 1rem;" @click="resetUmkmFilters">
            {{ t('explore.resetFilter') }}
          </button>
        </div>

        <div v-else class="split-explorer__list">
          <div
            v-for="u in umkmList"
            :key="u.id"
            :class="{ 'umkm-card-wrap--active': highlightedUmkmId === u.id }"
            @mouseenter="highlightedUmkmId = u.id"
          >
            <UmkmCard
              :umkm="u"
              :context-destination="selectedWisataObj?.nama || u.namaWisata"
              @select="activeUmkmDetail = $event"
            />
          </div>
        </div>
      </div>

      <aside class="split-explorer__map" aria-label="Peta sebaran UMKM wisata">
        <LeafletMap
          :wisata-list="selectedWisataObj ? [selectedWisataObj] : []"
          :umkm-list="umkmList"
          :ring-center="selectedWisataObj ? selectedWisataObj.koordinat : null"
          :highlighted-id="highlightedUmkmId"
          height="100%"
          @select-umkm="handleMapSelectUmkm"
        />
      </aside>
    </div>

    <UmkmDetailModal :umkm="activeUmkmDetail" @close="activeUmkmDetail = null" />
  </div>
</template>
