<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  CheckCircle2,
  Ticket,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Clock,
  LayoutGrid,
  Table2,
  Tag,
  MapPin,
  RotateCcw,
  Star
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict, onImgError } from '../utils/format';
import { useAuth } from '../composables/useAuth';
import { useTripCalculator } from '../composables/useTripCalculator';
import { useGuestTickets } from '../composables/useGuestTickets';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import LeafletMap from './LeafletMap.vue';
import GuideCard from './GuideCard.vue';
import TravelPassPrint from './TravelPassPrint.vue';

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
const { user, refreshAuth } = useAuth();
const { recordBooking } = useGuestTickets();
const {
  t,
  isEn,
  localizeTier,
  localizeDurationType,
  localizeRegion,
  localizePaket,
  localizeGuide,
  localizeBooking
} = useI18n();
const { showToast } = useToast();

const paketList = ref([]);
const guidesList = ref([]);
const loading = ref(true);

const tierFilter = ref(props.initialTier || 'semua');
const durasiFilter = ref(props.initialDurasi || 'semua');
const kabupatenFilter = ref(props.initialKabupaten || 'Semua');
const sortBy = ref('curated'); // 'curated' | 'price-asc' | 'discount-desc'
const viewMode = ref('cards'); // 'cards' | 'compare'

const selectedPaketId = ref(props.initialPaketId || '');
const expandedDetails = ref({});
const includeGuide = ref(false);

const form = ref({
  namaPemesan: '',
  noWa: '',
  tanggalKunjungan: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
  jumlahOrang: 2,
  catatan: ''
});

const submitting = ref(false);
const errorMsg = ref('');
const createdBooking = ref(null);

const regencyOptions = ['Semua', 'Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];

const localizedPaketList = computed(() => paketList.value.map((p) => localizePaket(p)));

const filteredPaket = computed(() => {
  const list = localizedPaketList.value.filter((p) => {
    if (tierFilter.value !== 'semua' && p.tierBudget !== tierFilter.value) return false;
    if (durasiFilter.value !== 'semua' && (p.durasiTipe || 'full-day') !== durasiFilter.value) return false;
    if (kabupatenFilter.value !== 'Semua' && p.kabupaten !== kabupatenFilter.value) return false;
    return true;
  });

  if (sortBy.value === 'price-asc') {
    return [...list].sort((a, b) => Number(a.harga) - Number(b.harga));
  }
  if (sortBy.value === 'discount-desc') {
    return [...list].sort((a, b) => Number(b.rataDiskonPersen || 0) - Number(a.rataDiskonPersen || 0));
  }
  return list;
});

const selectedPaket = computed(
  () =>
    filteredPaket.value.find((p) => p.id === selectedPaketId.value) ||
    filteredPaket.value[0] ||
    localizedPaketList.value[0] ||
    null
);

const recommendedGuide = computed(() => {
  if (!selectedPaket.value) return null;
  const raw =
    selectedPaket.value.guide ||
    guidesList.value.find((g) => g.koridor === selectedPaket.value.koridor) ||
    guidesList.value[0] ||
    null;
  return localizeGuide(raw);
});

const localizedGuides = computed(() => guidesList.value.map((g) => localizeGuide(g)));
const localizedCreatedBooking = computed(() =>
  createdBooking.value ? localizeBooking(createdBooking.value) : null
);

const paxRef = computed(() => form.value.jumlahOrang);
const { breakdown } = useTripCalculator(selectedPaket, paxRef, includeGuide, recommendedGuide);

const hasActiveFilters = computed(
  () => tierFilter.value !== 'semua' || durasiFilter.value !== 'semua' || kabupatenFilter.value !== 'Semua'
);

function selectPaket(pkt) {
  selectedPaketId.value = pkt.id;
  errorMsg.value = '';
}

function toggleDetails(id) {
  expandedDetails.value[id] = !expandedDetails.value[id];
}

function resetPackageFilters() {
  tierFilter.value = 'semua';
  durasiFilter.value = 'semua';
  kabupatenFilter.value = 'Semua';
  sortBy.value = 'curated';
}

function prefillFromUser() {
  if (user.value) {
    if (!form.value.namaPemesan) form.value.namaPemesan = user.value.nama || '';
    if (!form.value.noWa) form.value.noWa = user.value.noWa || '';
  }
}

async function loadData() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const [pRes, gRes] = await Promise.all([apiRequest('/api/paket'), apiRequest('/api/guides')]);
    paketList.value = pRes;
    guidesList.value = gRes;

    const requestedId = String(props.initialPaketId || '');
    if (requestedId && pRes.some((p) => p.id === requestedId)) {
      selectedPaketId.value = requestedId;
    } else if (!selectedPaketId.value && pRes[0]) {
      selectedPaketId.value = pRes[0].id;
    }
    prefillFromUser();
  } catch (err) {
    errorMsg.value =
      err.message || (isEn.value ? 'Failed to load tour packages.' : 'Gagal memuat daftar paket wisata.');
  } finally {
    loading.value = false;
  }
}

async function submitReservation() {
  if (!selectedPaket.value) return;
  errorMsg.value = '';
  submitting.value = true;
  try {
    const res = await apiRequest('/api/bookings', {
      method: 'POST',
      body: {
        namaPemesan: form.value.namaPemesan,
        noWa: form.value.noWa,
        tanggalKunjungan: form.value.tanggalKunjungan,
        jumlahOrang: Number(form.value.jumlahOrang) || 1,
        paketId: selectedPaket.value.id,
        includeGuide: includeGuide.value,
        catatan: form.value.catatan
      }
    });
    createdBooking.value = res.data;
    recordBooking(res.data);
    showToast(isEn.value ? 'Travel Pass & E-Coupon issued!' : 'Travel Pass & E-Kupon berhasil diterbitkan!');
    await refreshAuth(true);
    emit('booked', res.data);
    window.setTimeout(() => {
      const el = document.getElementById('travel-pass-result');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  } catch (err) {
    errorMsg.value =
      err.message || (isEn.value ? 'Could not process reservation.' : 'Reservasi gagal diproses.');
  } finally {
    submitting.value = false;
  }
}

watch(user, prefillFromUser);

watch(
  () => props.initialPaketId,
  (next) => {
    if (next && paketList.value.some((p) => p.id === next)) {
      selectedPaketId.value = next;
    }
  }
);

watch(
  () => props.initialDurasi,
  (next) => {
    if (next) durasiFilter.value = next;
  }
);

watch(
  () => props.initialTier,
  (next) => {
    if (next) tierFilter.value = next;
  }
);

watch(
  () => props.initialKabupaten,
  (next) => {
    if (next) kabupatenFilter.value = next;
  }
);

onMounted(loadData);
</script>

<template>
  <div class="package-studio">
    <!-- 3-Step Sequential Planning Guide Bar -->
    <div class="planner-steps no-print" :aria-label="isEn ? 'Package booking steps' : 'Langkah pemesanan paket'">
      <div class="planner-step is-active">
        <span class="planner-step__num mono">1</span>
        <div>
          <div class="planner-step__title">{{ t('paket.step1Title') }}</div>
          <div class="planner-step__meta mono">
            {{ filteredPaket.length }} {{ isEn ? 'packages ready' : 'paket tersedia' }}
          </div>
        </div>
      </div>

      <div class="planner-step" :class="{ 'is-active': Boolean(selectedPaket) }">
        <span class="planner-step__num mono">2</span>
        <div>
          <div class="planner-step__title">{{ t('paket.step2Title') }}</div>
          <div class="planner-step__meta">
            {{ selectedPaket ? selectedPaket.koridor : '-' }}
          </div>
        </div>
      </div>

      <div class="planner-step" :class="{ 'is-active': Boolean(createdBooking) }">
        <span class="planner-step__num mono">3</span>
        <div>
          <div class="planner-step__title">{{ t('paket.step3Title') }}</div>
          <div class="planner-step__meta mono">
            {{ formatRupiahStrict(breakdown.grandTotal) }} · {{ breakdown.pax }} {{ isEn ? 'pax' : 'org' }}
          </div>
        </div>
      </div>
    </div>

    <!-- Unified Filter, Sort & View Switcher Toolbar -->
    <div class="studio-toolbar no-print">
      <div class="studio-toolbar__row">
        <!-- Duration Chips -->
        <div class="chip-bar" style="margin-top: 0;">
          <button
            v-for="dur in [
              { key: 'semua', label: `${t('paket.allDurations')} (${paketList.length})` },
              {
                key: 'half-day',
                label: `${t('paket.halfDay')} (${paketList.filter((p) => (p.durasiTipe || 'full-day') === 'half-day').length})`
              },
              {
                key: 'full-day',
                label: `${t('paket.fullDay')} (${paketList.filter((p) => (p.durasiTipe || 'full-day') === 'full-day').length})`
              }
            ]"
            :key="dur.key"
            type="button"
            class="filter-chip"
            :class="{ 'is-active': durasiFilter === dur.key }"
            @click="durasiFilter = dur.key"
          >
            <Clock :size="12" style="margin-right: 0.28rem; vertical-align: -1px;" />
            {{ dur.label }}
          </button>
        </div>

        <!-- View Switcher & Sort -->
        <div class="studio-toolbar__controls">
          <select
            v-model="kabupatenFilter"
            class="field__select studio-select"
            :aria-label="t('hero.regency')"
          >
            <option v-for="kab in regencyOptions" :key="kab" :value="kab">
              {{ kab === 'Semua' ? t('paket.allRegencies') : localizeRegion(kab) }}
            </option>
          </select>

          <select
            v-model="sortBy"
            class="field__select studio-select"
            :aria-label="isEn ? 'Sort packages' : 'Urutkan paket'"
          >
            <option value="curated">{{ t('paket.sortCurated') }}</option>
            <option value="price-asc">{{ t('paket.sortLowest') }}</option>
            <option value="discount-desc">{{ t('paket.sortDiscount') }}</option>
          </select>

          <div class="segmented-switch" role="group" :aria-label="isEn ? 'Package display mode' : 'Mode tampilan paket'">
            <button
              type="button"
              class="segmented-switch__btn"
              :class="{ 'is-active': viewMode === 'cards' }"
              @click="viewMode = 'cards'"
            >
              <LayoutGrid :size="14" />
              <span>{{ t('paket.viewCards') }}</span>
            </button>
            <button
              type="button"
              class="segmented-switch__btn"
              :class="{ 'is-active': viewMode === 'compare' }"
              @click="viewMode = 'compare'"
            >
              <Table2 :size="14" />
              <span>{{ t('paket.viewCompare') }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Budget Tier Chips + Reset -->
      <div class="studio-toolbar__row">
        <div class="chip-bar" style="margin-top: 0;">
          <button
            v-for="tier in [
              { key: 'semua', label: `${t('paket.all')} (${paketList.length})` },
              { key: 'hemat', label: `${t('paket.hemat')} (${paketList.filter((p) => p.tierBudget === 'hemat').length})` },
              { key: 'menengah', label: `${t('paket.menengah')} (${paketList.filter((p) => p.tierBudget === 'menengah').length})` },
              { key: 'eksklusif', label: `${t('paket.eksklusif')} (${paketList.filter((p) => p.tierBudget === 'eksklusif').length})` }
            ]"
            :key="tier.key"
            type="button"
            class="filter-chip"
            :class="{ 'is-active': tierFilter === tier.key }"
            @click="tierFilter = tier.key"
          >
            {{ tier.label }}
          </button>
        </div>

        <button
          v-if="hasActiveFilters"
          type="button"
          class="btn btn--outline btn--sm"
          @click="resetPackageFilters"
        >
          <RotateCcw :size="13" />
          {{ t('paket.resetFilters') }}
        </button>
      </div>
    </div>

    <!-- Issued Travel Pass Banner & Boarding Pass -->
    <div v-if="localizedCreatedBooking" id="travel-pass-result" style="margin-bottom: 1.75rem;">
      <div
        class="alert alert--success no-print"
        style="margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;"
      >
        <span>
          {{
            isEn
              ? `Reservation ${localizedCreatedBooking.bookingId} confirmed! E-Coupon ${localizedCreatedBooking.kodeKupon} is ready to print or save.`
              : `Reservasi ${localizedCreatedBooking.bookingId} terkonfirmasi! E-Kupon ${localizedCreatedBooking.kodeKupon} siap dicetak atau disimpan sebagai PDF.`
          }}
        </span>
        <button
          v-if="portalMode"
          type="button"
          class="btn btn--teal btn--sm"
          @click="emit('open-passes', localizedCreatedBooking)"
        >
          <Ticket :size="14" />
          {{ isEn ? 'View in My Passes' : 'Buka di Travel Pass Saya' }}
        </button>
      </div>
      <TravelPassPrint :booking="localizedCreatedBooking" :budget-summary="breakdown" />
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="paket-workspace">
      <div style="display: grid; gap: 1.25rem;">
        <div v-for="n in 3" :key="n" class="paket-card skeleton-box" style="height: 240px;"></div>
      </div>
      <div class="calc-panel skeleton-box" style="height: 460px;"></div>
    </div>

    <!-- Main Workspace -->
    <div v-else class="paket-workspace" :class="{ 'paket-workspace--compare': viewMode === 'compare' }">
      <!-- Left Column: Comparison Table OR Scannable Package Cards -->
      <div class="paket-catalog-col" style="display: flex; flex-direction: column; gap: 1.15rem;">
        <div v-if="filteredPaket.length === 0" class="form-card ws-empty">
          <h3>{{ t('paket.emptyTitle') }}</h3>
          <p>{{ t('paket.emptyDesc') }}</p>
          <button type="button" class="btn btn--primary btn--sm" @click="resetPackageFilters">
            {{ t('paket.resetFilters') }}
          </button>
        </div>

        <!-- Comparison Table Mode -->
        <div v-else-if="viewMode === 'compare'" class="table-wrap">
          <table class="editorial-table">
            <thead>
              <tr>
                <th>{{ t('paket.colPackage') }}</th>
                <th>{{ t('paket.colRegion') }}</th>
                <th>{{ t('paket.colStops') }}</th>
                <th>{{ t('paket.colPrice') }}</th>
                <th>{{ t('paket.colCoupon') }}</th>
                <th>{{ t('paket.colAction') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="pkt in filteredPaket"
                :key="pkt.id"
                class="compare-row"
                :class="{ 'is-selected-row': selectedPaket?.id === pkt.id }"
                @click="selectPaket(pkt)"
              >
                <td>
                  <strong style="display: block;">{{ pkt.nama }}</strong>
                  <span style="font-size: 0.78rem; color: var(--ink-muted);">{{ pkt.kategori }}</span>
                </td>
                <td>
                  <div>{{ pkt.kabupaten }}</div>
                  <span class="badge" :class="pkt.durasiTipe === 'half-day' ? 'badge--teal' : 'badge--vibe'" style="margin-top: 0.25rem;">
                    {{ localizeDurationType(pkt.durasiTipe) }}
                  </span>
                </td>
                <td>
                  <div style="font-size: 0.8rem; color: var(--ink-secondary); max-width: 240px;">
                    {{ (pkt.stops || []).map((s) => s.namaWisata).join(' → ') }}
                  </div>
                </td>
                <td class="mono">
                  <strong>{{ formatRupiahStrict(pkt.harga) }}</strong>
                  <div style="font-size: 0.72rem; color: var(--ink-muted);">{{ localizeTier(pkt.tierBudget) }}</div>
                </td>
                <td>
                  <span class="badge badge--teal">{{ pkt.diskonLabel }}</span>
                </td>
                <td>
                  <button
                    type="button"
                    class="btn btn--sm"
                    :class="selectedPaket?.id === pkt.id ? 'btn--primary' : 'btn--outline'"
                    @click.stop="selectPaket(pkt)"
                  >
                    {{ selectedPaket?.id === pkt.id ? t('paket.activeBtn') : t('paket.chooseBtn') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Scannable Cards Mode -->
        <template v-else>
          <article
            v-for="pkt in filteredPaket"
            :key="pkt.id"
            class="paket-card"
            :class="{ 'is-selected': selectedPaket?.id === pkt.id }"
          >
            <div class="paket-card__head">
              <img
                :src="pkt.gambar"
                :alt="pkt.nama"
                class="paket-card__img"
                @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
              />

              <div class="paket-card__info">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                  <span class="badge badge--terracotta">{{ pkt.kabupaten }}</span>
                  <span class="badge" :class="pkt.durasiTipe === 'half-day' ? 'badge--teal' : 'badge--vibe'">
                    {{ localizeDurationType(pkt.durasiTipe) }} · {{ localizeTier(pkt.tierBudget) }}
                  </span>
                </div>

                <h2 style="font-size: 1.28rem; margin-top: 0.15rem;">{{ pkt.nama }}</h2>
                <p style="font-size: 0.88rem; color: var(--ink-secondary);">{{ pkt.ringkasan }}</p>

                <div class="paket-clarity-box">
                  <div>
                    <strong>{{ t('paket.includedLabel') }}:</strong> {{ pkt.termasukInfo }}
                  </div>
                  <div style="color: var(--ink-muted);">
                    <strong>{{ t('paket.excludedLabel') }}:</strong> {{ pkt.tidakTermasukInfo }}
                  </div>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: baseline; margin-top: 0.35rem; flex-wrap: wrap; gap: 0.5rem;">
                  <div>
                    <strong class="mono" style="font-size: 1.15rem; color: var(--ink-slate);">
                      {{ formatRupiahStrict(pkt.harga) }}
                    </strong>
                    <span style="font-size: 0.8rem; color: var(--ink-muted);"> / {{ isEn ? 'person' : 'orang' }} · {{ pkt.durasi }}</span>
                  </div>
                  <span class="badge badge--teal">{{ pkt.diskonLabel }}</span>
                </div>

                <div style="margin-top: 0.55rem; display: flex; gap: 0.55rem; flex-wrap: wrap;">
                  <button
                    type="button"
                    class="btn btn--sm"
                    :class="selectedPaket?.id === pkt.id ? 'btn--primary' : 'btn--outline'"
                    @click="selectPaket(pkt)"
                  >
                    <CheckCircle2 v-if="selectedPaket?.id === pkt.id" :size="15" />
                    {{ selectedPaket?.id === pkt.id ? t('paket.selectedActive') : t('paket.selectSimulate') }}
                  </button>

                  <button
                    type="button"
                    class="btn btn--outline btn--sm"
                    @click="toggleDetails(pkt.id)"
                  >
                    {{ t('paket.detailsToggle') }}
                    <ChevronUp v-if="expandedDetails[pkt.id]" :size="14" />
                    <ChevronDown v-else :size="14" />
                  </button>
                </div>
              </div>
            </div>

            <div style="padding: 1rem 1.25rem; border-top: 1px solid var(--border-hairline); background: var(--bg-ivory);">
              <div
                class="corridor-stops-strip"
                :style="{ gridTemplateColumns: `repeat(${Math.min(4, pkt.stops?.length || 4)}, minmax(0, 1fr))` }"
              >
                <RouterLink
                  v-for="stop in pkt.stops"
                  :key="stop.urutan"
                  :to="`/destinasi/${stop.wisataId}`"
                  class="corridor-stop-pill"
                >
                  <span class="mono" style="color: var(--accent-terracotta); font-weight: 700;">
                    0{{ stop.urutan }} · {{ stop.waktuSlot }}
                  </span>
                  <strong>{{ stop.namaWisata }}</strong>
                  <span class="mono" style="font-size: 0.7rem; color: var(--ink-muted);">{{ stop.jamLabel }}</span>
                </RouterLink>
              </div>

              <div
                v-if="expandedDetails[pkt.id]"
                style="margin-top: 0.9rem; padding-top: 0.85rem; border-top: 1px dashed var(--border-strong); display: grid; gap: 0.65rem;"
              >
                <div v-if="pkt.fasilitas?.length" style="display: grid; gap: 0.3rem;">
                  <div v-for="(f, idx) in pkt.fasilitas" :key="idx" style="font-size: 0.85rem; color: var(--ink-secondary);">
                    ✓ {{ f }}
                  </div>
                </div>
                <div v-if="pkt.coupons?.length" style="display: flex; flex-wrap: wrap; gap: 0.45rem;">
                  <span
                    v-for="cp in pkt.coupons"
                    :key="cp.kodeKupon"
                    class="badge badge--vibe mono"
                  >
                    <Tag :size="11" />
                    {{ cp.namaUmkm }} (-{{ cp.diskonPersen }}% · {{ cp.kodeKupon }})
                  </span>
                </div>
              </div>
            </div>
          </article>
        </template>
      </div>

      <!-- Right Sticky Inspector: Map, Unlocked UMKM Coupons, Live Calculator & Reservation -->
      <aside class="calc-panel no-print" :class="{ 'calc-panel--compare': viewMode === 'compare' }" v-if="selectedPaket">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.35rem;">
            <span class="badge badge--terracotta">{{ selectedPaket.kabupaten }}</span>
            <span class="badge badge--teal">{{ localizeDurationType(selectedPaket.durasiTipe) }} · {{ localizeTier(selectedPaket.tierBudget) }}</span>
          </div>
          <h3 style="font-size: 1.32rem;">{{ selectedPaket.nama }}</h3>
          <p style="font-size: 0.84rem; color: var(--ink-muted); margin-top: 0.2rem;">
            {{ selectedPaket.koridor }} · {{ selectedPaket.durasi }}
          </p>
        </div>

        <div class="calc-col">
          <div style="height: 215px;">
            <LeafletMap
              :corridor-stops="selectedPaket.stops"
              height="215px"
              @select-wisata="router.push(`/destinasi/${$event}`)"
            />
          </div>

          <!-- Unlocked UMKM Coupons Preview -->
          <div v-if="selectedPaket.coupons?.length" class="inspector-coupons">
            <div class="inspector-coupons__title">
              <Tag :size="13" />
              <span>{{ t('paket.couponsIncludedTitle') }}</span>
            </div>
            <div class="inspector-coupons__list">
              <div v-for="cp in selectedPaket.coupons.slice(0, 4)" :key="cp.kodeKupon" class="inspector-coupon-pill">
                <div>
                  <strong>{{ cp.namaUmkm }}</strong>
                  <div style="font-size: 0.72rem; color: var(--ink-muted);">{{ cp.menuAndalan }}</div>
                </div>
                <span class="mono badge badge--terracotta">-{{ cp.diskonPersen }}%</span>
              </div>
            </div>
          </div>
        </div>

        <div class="calc-col">
          <!-- Budget Calculator -->
        <div class="calc-breakdown">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <span style="font-weight: 700;">{{ t('paket.participants') }}</span>
            <div style="display: inline-flex; align-items: center; gap: 0.5rem;">
              <button
                type="button"
                class="btn btn--outline btn--sm"
                style="padding: 0.2rem 0.65rem;"
                :aria-label="isEn ? 'Decrease travelers' : 'Kurangi peserta'"
                @click="form.jumlahOrang = Math.max(1, Number(form.jumlahOrang) - 1)"
              >
                −
              </button>
              <strong class="mono" style="min-width: 28px; text-align: center;">{{ form.jumlahOrang }}</strong>
              <button
                type="button"
                class="btn btn--outline btn--sm"
                style="padding: 0.2rem 0.65rem;"
                :aria-label="isEn ? 'Increase travelers' : 'Tambah peserta'"
                @click="form.jumlahOrang = Math.min(50, Number(form.jumlahOrang) + 1)"
              >
                +
              </button>
            </div>
          </div>

          <label v-if="recommendedGuide" class="calc-guide-toggle">
            <input v-model="includeGuide" type="checkbox" />
            <div style="flex: 1;">
              <div style="font-weight: 700; font-size: 0.88rem; display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap;">
                <UserCheck :size="14" style="color: var(--accent-teal);" />
                <span>{{ t('paket.includeGuideLabel') }} ({{ recommendedGuide.nama }})</span>
                <span class="mono" style="font-size: 0.72rem; color: var(--ink-muted); display: inline-flex; align-items: center; gap: 0.15rem;">
                  <Star :size="11" fill="#C88A24" color="#C88A24" /> {{ recommendedGuide.rating.toFixed(1) }}
                </span>
              </div>
              <div style="font-size: 0.76rem; color: var(--ink-muted);">
                +{{ formatRupiahStrict(recommendedGuide.tarifPerSesi) }} · {{ t('paket.guideFlatNote') }}
              </div>
            </div>
          </label>

          <div class="calc-row">
            <span>{{ t('paket.ticketCoord') }} ({{ breakdown.pax }} × {{ formatRupiahStrict(breakdown.tiketPaketPerOrang) }})</span>
            <span class="mono">{{ formatRupiahStrict(breakdown.tiketPaketTotal) }}</span>
          </div>
          <div class="calc-row">
            <span>{{ t('paket.foodEst') }} ({{ breakdown.pax }} × {{ formatRupiahStrict(breakdown.estimasiMakanPerOrang) }})</span>
            <span class="mono">{{ formatRupiahStrict(breakdown.estimasiMakanTotal) }}</span>
          </div>
          <div v-if="breakdown.guideFee > 0" class="calc-row">
            <span>{{ t('paket.guideFee') }} ({{ breakdown.guideName }})</span>
            <span class="mono">{{ formatRupiahStrict(breakdown.guideFee) }}</span>
          </div>
          <div class="calc-row calc-row--discount">
            <span>{{ t('paket.couponSave') }} (~{{ breakdown.diskonPersen }}%)</span>
            <span class="mono">-{{ formatRupiahStrict(breakdown.hematKuponTotal) }}</span>
          </div>
          <div class="calc-row calc-row--total">
            <span>{{ t('paket.totalEst') }}</span>
            <span class="mono">{{ formatRupiahStrict(breakdown.grandTotal) }}</span>
          </div>
          <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted); text-align: right;">
            ≈ {{ formatRupiahStrict(breakdown.perOrangNet) }} / {{ t('paket.perPersonNet') }}
          </div>
        </div>

        <!-- Reservation Form -->
        <form @submit.prevent="submitReservation" style="display: grid; gap: 0.85rem;">
          <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>

          <div class="field">
            <label class="field__label" for="bk-nama">{{ t('pass.orderer') }}</label>
            <input
              id="bk-nama"
              v-model="form.namaPemesan"
              type="text"
              required
              class="field__input"
              placeholder="Rinda Aditia"
            />
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label class="field__label" for="bk-wa">WhatsApp</label>
              <input
                id="bk-wa"
                v-model="form.noWa"
                type="tel"
                required
                class="field__input"
                placeholder="081234567890"
              />
            </div>
            <div class="field">
              <label class="field__label" for="bk-tgl">{{ t('pass.date') }}</label>
              <input
                id="bk-tgl"
                v-model="form.tanggalKunjungan"
                type="date"
                required
                class="field__input"
              />
            </div>
          </div>

          <div class="field">
            <label class="field__label" for="bk-catatan">
              {{ isEn ? 'Special Notes (optional)' : 'Catatan Khusus (opsional)' }}
            </label>
            <input
              id="bk-catatan"
              v-model="form.catatan"
              type="text"
              class="field__input"
              :placeholder="isEn ? 'E.g. family trip, focus on local culinary' : 'Misal: rombongan keluarga, fokus kuliner tradisional'"
            />
          </div>

          <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
            <Ticket :size="16" />
            {{ submitting ? t('paket.issuingPass') : t('paket.issuePass') }}
          </button>

          <p style="font-size: 0.76rem; color: var(--ink-muted); text-align: center;">
            {{ t('paket.noGatewayNote') }}
          </p>
        </form>
        </div>
      </aside>
    </div>

    <!-- Local Tour Guide Recommendations -->
    <section v-if="showGuidesDirectory" class="section-pad no-print" style="padding-bottom: 0;">
      <div class="section-header">
        <div>
          <h2 class="section-header__title">
            {{
              selectedPaket
                ? `${t('paket.guideSectionTitle')} ${selectedPaket.koridor}`
                : t('paket.allGuidesTitle')
            }}
          </h2>
        </div>
      </div>

      <div v-if="recommendedGuide" style="margin-bottom: 1.5rem;">
        <GuideCard
          :guide="recommendedGuide"
          :context-label="selectedPaket?.nama || recommendedGuide.koridor"
          :recommended="true"
        />
      </div>

      <div class="grid-3">
        <GuideCard
          v-for="g in localizedGuides.filter((item) => item.id !== recommendedGuide?.id)"
          :key="g.id"
          :guide="g"
        />
      </div>
    </section>
  </div>
</template>
