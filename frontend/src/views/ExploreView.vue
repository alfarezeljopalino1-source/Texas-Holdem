<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Search, RotateCcw, Store, Compass } from 'lucide-vue-next';
import { apiRequest, buildQuery } from '../services/api';
import { useI18n } from '../composables/useI18n';
import DestinationCard from '../components/DestinationCard.vue';
import UmkmCard from '../components/UmkmCard.vue';
import LeafletMap from '../components/LeafletMap.vue';

const route = useRoute();
const router = useRouter();
const { t, isEn, localizeVibe, localizeBestTime, localizeUmkmCategory, localizeRegion, localizePaket } = useI18n();

const activeTab = ref('wisata'); // 'wisata' | 'umkm'
const searchQuery = ref('');
const selectedKabupaten = ref('Semua');
const selectedVibe = ref('Semua');
const selectedWaktu = ref('Semua');
const selectedBudget = ref('semua');
const selectedUmkmKategori = ref('Semua');
const selectedKoridorOverlay = ref('');

const wisataList = ref([]);
const umkmList = ref([]);
const koridorList = ref([]);
const loading = ref(true);
const highlightedId = ref('');

const kabupatenOptions = ['Semua', 'Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];
const vibeOptions = ['Semua', 'Budaya', 'Kuliner', 'Alam', 'Hidden Gem'];
const waktuOptions = ['Semua', 'Pagi/Sunrise', 'Siang', 'Sunset', 'Malam'];
const umkmCategories = ['Semua', 'Kuliner', 'Kerajinan', 'Oleh-oleh'];

const activeCorridorStops = computed(() => {
  if (!selectedKoridorOverlay.value) return [];
  const found = koridorList.value.find((k) => k.id === selectedKoridorOverlay.value);
  return found ? localizePaket(found).stops : [];
});

function syncFromRouteQuery() {
  searchQuery.value = String(route.query.q || '');
  selectedKabupaten.value = String(route.query.kabupaten || 'Semua');
  selectedVibe.value = String(route.query.vibe || 'Semua');
  selectedWaktu.value = String(route.query.jamTerbaik || 'Semua');
  selectedBudget.value = String(route.query.budget || 'semua');
  if (route.query.tab === 'umkm') activeTab.value = 'umkm';
}

async function fetchCatalog() {
  loading.value = true;
  try {
    const wisataQuery = buildQuery({
      q: searchQuery.value,
      kabupaten: selectedKabupaten.value,
      vibe: selectedVibe.value,
      jamTerbaik: selectedWaktu.value,
      budget: selectedBudget.value
    });

    const umkmQuery = buildQuery({
      q: searchQuery.value,
      kabupaten: selectedKabupaten.value,
      kategori: selectedUmkmKategori.value
    });

    const [wRes, uRes] = await Promise.all([
      apiRequest(`/api/wisata${wisataQuery}`),
      apiRequest(`/api/umkm${umkmQuery}`)
    ]);

    wisataList.value = wRes;
    umkmList.value = uRes;
  } catch (err) {
    console.error('Gagal memuat katalog:', err);
  } finally {
    loading.value = false;
  }
}

async function fetchKoridor() {
  try {
    const allCorridors = await apiRequest('/api/koridor');
    const seenKor = new Set();
    koridorList.value = allCorridors.filter((k) => {
      if (seenKor.has(k.koridor)) return false;
      seenKor.add(k.koridor);
      return true;
    });
  } catch {
    koridorList.value = [];
  }
}

function resetFilters() {
  searchQuery.value = '';
  selectedKabupaten.value = 'Semua';
  selectedVibe.value = 'Semua';
  selectedWaktu.value = 'Semua';
  selectedBudget.value = 'semua';
  selectedUmkmKategori.value = 'Semua';
  selectedKoridorOverlay.value = '';
  router.replace({ path: '/beranda' });
  fetchCatalog();
}

function handleSelectWisataFromMap(wisataId) {
  router.push(`/destinasi/${wisataId}`);
}

let searchDebounce = null;
watch([selectedKabupaten, selectedVibe, selectedWaktu, selectedBudget, selectedUmkmKategori], () => {
  fetchCatalog();
});

watch(searchQuery, () => {
  if (searchDebounce) window.clearTimeout(searchDebounce);
  searchDebounce = window.setTimeout(fetchCatalog, 240);
});

watch(
  () => route.query,
  () => {
    syncFromRouteQuery();
    fetchCatalog();
  }
);

onMounted(() => {
  syncFromRouteQuery();
  fetchKoridor();
  fetchCatalog();
});
</script>

<template>
  <div class="page-shell">
    <section class="explore-header">
      <div class="container">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap;">
          <div>
            <h1 style="font-size: var(--text-3xl);">
              {{ t('explore.title') }}
            </h1>
          </div>

          <div style="display: flex; gap: 0.5rem;">
            <button
              type="button"
              class="btn btn--sm"
              :class="activeTab === 'wisata' ? 'btn--slate' : 'btn--outline'"
              @click="activeTab = 'wisata'"
            >
              <Compass :size="15" />
              {{ t('explore.destTab') }} ({{ wisataList.length }})
            </button>
            <button
              type="button"
              class="btn btn--sm"
              :class="activeTab === 'umkm' ? 'btn--slate' : 'btn--outline'"
              @click="activeTab = 'umkm'"
            >
              <Store :size="15" />
              {{ t('explore.umkmTab') }} ({{ umkmList.length }})
            </button>
          </div>
        </div>

        <div class="explore-filters">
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

          <select v-model="selectedVibe" class="field__select" :aria-label="t('explore.allVibes')">
            <option v-for="v in vibeOptions" :key="v" :value="v">
              {{ v === 'Semua' ? t('explore.allVibes') : `Vibe: ${localizeVibe(v)}` }}
            </option>
          </select>

          <select v-model="selectedWaktu" class="field__select" :aria-label="t('explore.allTimes')">
            <option v-for="w in waktuOptions" :key="w" :value="w">
              {{ w === 'Semua' ? t('explore.allTimes') : `${isEn ? 'Time' : 'Waktu'}: ${localizeBestTime(w)}` }}
            </option>
          </select>

          <select v-model="selectedBudget" class="field__select" :aria-label="t('explore.allBudgets')">
            <option value="semua">{{ t('explore.allBudgets') }}</option>
            <option value="gratis">{{ t('explore.budgetFree') }}</option>
            <option value="hemat">{{ t('explore.budgetHemat') }}</option>
            <option value="menengah">{{ t('explore.budgetMid') }}</option>
            <option value="eksklusif">{{ t('explore.budgetExclusive') }}</option>
          </select>

          <button type="button" class="btn btn--outline btn--sm" @click="resetFilters">
            <RotateCcw :size="14" />
            {{ t('explore.reset') }}
          </button>
        </div>

        <div v-if="activeTab === 'umkm'" class="chip-bar">
          <button
            v-for="cat in umkmCategories"
            :key="cat"
            type="button"
            class="filter-chip"
            :class="{ 'is-active': selectedUmkmKategori === cat }"
            @click="selectedUmkmKategori = cat"
          >
            {{ cat === 'Semua' ? t('paket.all') : localizeUmkmCategory(cat) }}
          </button>
        </div>

        <div v-else class="chip-bar">
          <span class="mono" style="font-size: 0.72rem; color: var(--ink-muted); align-self: center; margin-right: 0.25rem;">
            {{ t('explore.corridorOverlayLabel') }}
          </span>
          <button
            type="button"
            class="filter-chip"
            :class="{ 'is-active': selectedKoridorOverlay === '' }"
            @click="selectedKoridorOverlay = ''"
          >
            {{ t('explore.allPoints') }}
          </button>
          <button
            v-for="kor in koridorList"
            :key="kor.id"
            type="button"
            class="filter-chip"
            :class="{ 'is-active': selectedKoridorOverlay === kor.id }"
            @click="selectedKoridorOverlay = selectedKoridorOverlay === kor.id ? '' : kor.id"
          >
            {{ kor.koridor }}
          </button>
        </div>
      </div>
    </section>

    <div class="container split-explorer">
      <div>
        <div v-if="loading" class="split-explorer__list">
          <div v-for="n in 6" :key="n" class="dest-card skeleton-box" style="height: 340px;"></div>
        </div>

        <template v-else-if="activeTab === 'wisata'">
          <div
            v-if="wisataList.length === 0"
            class="form-card"
            style="text-align: center; padding: 3rem 1.5rem;"
          >
            <h3>{{ t('explore.emptyWisataTitle') }}</h3>
            <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
              {{ t('explore.emptyWisataDesc') }}
            </p>
            <button type="button" class="btn btn--primary btn--sm" style="margin-top: 1rem;" @click="resetFilters">
              {{ t('explore.showAllWisata') }}
            </button>
          </div>

          <div v-else class="split-explorer__list">
            <DestinationCard
              v-for="dest in wisataList"
              :key="dest.id"
              :destination="dest"
              :highlighted="highlightedId === dest.id"
              @hover-start="highlightedId = $event"
              @hover-end="highlightedId = ''"
            />
          </div>
        </template>

        <template v-else>
          <div
            v-if="umkmList.length === 0"
            class="form-card"
            style="text-align: center; padding: 3rem 1.5rem;"
          >
            <h3>{{ t('explore.emptyUmkmTitle') }}</h3>
            <button type="button" class="btn btn--primary btn--sm" style="margin-top: 1rem;" @click="resetFilters">
              {{ t('explore.resetFilter') }}
            </button>
          </div>

          <div v-else class="split-explorer__list">
            <div
              v-for="u in umkmList"
              :key="u.id"
              @mouseenter="highlightedId = u.id"
              @mouseleave="highlightedId = ''"
            >
              <UmkmCard :umkm="u" />
            </div>
          </div>
        </template>
      </div>

      <aside class="split-explorer__map" :aria-label="isEn ? 'Synchronized interactive map' : 'Peta interaktif tersinkronisasi'">
        <LeafletMap
          :wisata-list="activeTab === 'wisata' ? wisataList : []"
          :umkm-list="activeTab === 'umkm' ? umkmList : []"
          :corridor-stops="activeCorridorStops"
          :highlighted-id="highlightedId"
          height="100%"
          @select-wisata="handleSelectWisataFromMap"
        />
      </aside>
    </div>
  </div>
</template>
