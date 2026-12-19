<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Search, RotateCcw, Store, Map, MapPin, Tag, Clock, ArrowRight } from 'lucide-vue-next';
import { apiRequest, buildQuery } from '../services/api';
import { formatRupiahStrict, onImgError } from '../utils/format';
import { useI18n } from '../composables/useI18n';
import UmkmCard from '../components/UmkmCard.vue';
import LeafletMap from '../components/LeafletMap.vue';

const route = useRoute();
const router = useRouter();
const { t, isEn, localizeTier, localizeDurationType, localizeUmkmCategory, localizeRegion, localizePaket } = useI18n();

const activeTab = ref('paket'); // 'paket' | 'umkm'
const searchQuery = ref('');
const selectedKabupaten = ref('Semua');
const selectedDurasi = ref('semua');
const selectedTier = ref('semua');
const selectedUmkmKategori = ref('Semua');
const activePaketId = ref('');

const paketList = ref([]);
const umkmList = ref([]);
const loading = ref(true);
const highlightedId = ref('');

const kabupatenOptions = ['Semua', 'Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];
const umkmCategories = ['Semua', 'Kuliner', 'Kerajinan', 'Oleh-oleh'];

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

function syncFromRouteQuery() {
  searchQuery.value = String(route.query.q || '');
  selectedKabupaten.value = String(route.query.kabupaten || 'Semua');
  selectedDurasi.value = String(route.query.durasi || 'semua');
  selectedTier.value = String(route.query.tier || 'semua');
  if (route.query.tab === 'umkm') {
    activeTab.value = 'umkm';
  } else {
    activeTab.value = 'paket';
  }
}

async function fetchCatalog() {
  loading.value = true;
  try {
    const umkmQuery = buildQuery({
      q: searchQuery.value,
      kabupaten: selectedKabupaten.value,
      kategori: selectedUmkmKategori.value
    });

    const [pRes, uRes] = await Promise.all([
      apiRequest('/api/koridor'),
      apiRequest(`/api/umkm${umkmQuery}`)
    ]);

    paketList.value = pRes;
    umkmList.value = uRes;
    if (!activePaketId.value && pRes.length > 0) {
      activePaketId.value = pRes[0].id;
    }
  } catch (err) {
    console.error('Gagal memuat katalog paket & UMKM:', err);
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  searchQuery.value = '';
  selectedKabupaten.value = 'Semua';
  selectedDurasi.value = 'semua';
  selectedTier.value = 'semua';
  selectedUmkmKategori.value = 'Semua';
  activePaketId.value = paketList.value[0]?.id || '';
  router.replace({ path: '/beranda', query: activeTab.value === 'umkm' ? { tab: 'umkm' } : {} });
  fetchCatalog();
}

function openPaket(pktId) {
  router.push({ path: '/paket', query: { id: pktId } });
}

let searchDebounce = null;
watch([selectedKabupaten, selectedUmkmKategori], () => {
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
              :class="activeTab === 'paket' ? 'btn--slate' : 'btn--outline'"
              @click="activeTab = 'paket'"
            >
              <Map :size="15" />
              {{ t('explore.destTab') }} ({{ localizedPaketList.length }})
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
      </div>
    </section>

    <div class="container split-explorer">
      <div>
        <div v-if="loading" class="split-explorer__list">
          <div v-for="n in 4" :key="n" class="dest-card skeleton-box" style="height: 290px;"></div>
        </div>

        <template v-else-if="activeTab === 'paket'">
          <div
            v-if="localizedPaketList.length === 0"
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
                    {{ localizeDurationType(pkt.durasiTipe) }} · {{ (pkt.stops || []).length }} {{ isEn ? 'stops' : 'titik rute' }}
                  </span>
                  <span class="badge badge--vibe">
                    <Tag :size="11" />
                    {{ pkt.diskonLabel }}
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
                    <span style="font-family: var(--font-sans); font-size: 0.75rem; color: var(--ink-muted); font-weight: 500;">/{{ isEn ? 'pax' : 'org' }}</span>
                  </span>
                  <button type="button" class="btn btn--primary btn--sm" @click.stop="openPaket(pkt.id)">
                    {{ isEn ? 'Book Package' : 'Pesan Paket' }}
                    <ArrowRight :size="14" />
                  </button>
                </div>
              </div>
            </article>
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

      <aside class="split-explorer__map" :aria-label="isEn ? 'Synchronized interactive route map' : 'Peta rute paket tersinkronisasi'">
        <LeafletMap
          :wisata-list="[]"
          :umkm-list="activeTab === 'umkm' ? umkmList : []"
          :corridor-stops="activeTab === 'paket' ? activeCorridorStops : []"
          :highlighted-id="highlightedId"
          height="100%"
        />
      </aside>
    </div>
  </div>
</template>
