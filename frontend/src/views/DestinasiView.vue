<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  ArrowLeft,
  Bookmark,
  Clock,
  MapPin,
  Sparkles,
  ArrowRight
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiah, formatRupiahStrict, getOpenStatus, formatCoord, onImgError, estimateDistanceFromCenter } from '../utils/format';
import { useWishlist } from '../composables/useWishlist';
import { useI18n } from '../composables/useI18n';
import LeafletMap from '../components/LeafletMap.vue';
import UmkmCard from '../components/UmkmCard.vue';
import UmkmDetailModal from '../components/UmkmDetailModal.vue';
import GuideCard from '../components/GuideCard.vue';

const route = useRoute();
const { isSaved, toggleWishlist } = useWishlist();
const { t, localizeVibe, localizeBestTime, localizePaket, localizeGuide, localizeDestination, localizeRegion } = useI18n();

const dest = ref(null);
const loading = ref(true);
const errorMsg = ref('');
const activeUmkmDetail = ref(null);

const displayDest = computed(() => (dest.value ? localizeDestination(dest.value) : null));
const openStatus = computed(() => getOpenStatus(dest.value?.jamBuka || ''));
const saved = computed(() => (dest.value ? isSaved(dest.value.id) : false));
const distanceInfo = computed(() => (dest.value ? estimateDistanceFromCenter(dest.value.koordinat) : null));
const relatedPackages = computed(() => (dest.value?.relatedPackages || []).map((p) => localizePaket(p)));
const recommendedGuides = computed(() => (dest.value?.recommendedGuides || []).map((g) => localizeGuide(g)));

async function loadDestination() {
  loading.value = true;
  errorMsg.value = '';
  const targetId = route.params.id || 'wisata-01';
  try {
    dest.value = await apiRequest(`/api/wisata/${encodeURIComponent(targetId)}`);
  } catch (err) {
    errorMsg.value = err.message || t('dest.notFound');
    dest.value = null;
  } finally {
    loading.value = false;
  }
}

watch(() => route.params.id, loadDestination);
onMounted(loadDestination);
</script>

<template>
  <div class="page-shell">
    <div v-if="loading" class="container section-pad" style="display: grid; gap: 1.5rem;">
      <div class="skeleton-box" style="height: 360px; border-radius: var(--radius-lg);"></div>
      <div class="info-strip skeleton-box" style="height: 92px;"></div>
    </div>

    <div v-else-if="errorMsg || !dest" class="container section-pad">
      <div class="alert alert--error">{{ errorMsg || t('dest.notFound') }}</div>
      <RouterLink to="/beranda" class="btn btn--outline" style="margin-top: 1.25rem;">
        <ArrowLeft :size="16" /> {{ t('dest.backToExplore') }}
      </RouterLink>
    </div>

    <template v-else>
      <section class="dest-hero">
        <img :src="dest.gambar" :alt="dest.nama" class="dest-hero__img" @error="onImgError($event, '/assets/images/wisata-keraton.jpg')" />
        <div class="dest-hero__scrim" aria-hidden="true"></div>

        <div class="container dest-hero__content">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <RouterLink to="/beranda" class="btn btn--ghost-light btn--sm">
              <ArrowLeft :size="15" />
              {{ t('dest.backToDirectory') }}
            </RouterLink>

            <button
              type="button"
              class="btn btn--sm"
              :class="saved ? 'btn--primary' : 'btn--ghost-light'"
              @click="toggleWishlist(dest)"
            >
              <Bookmark :size="15" :fill="saved ? 'currentColor' : 'none'" />
              {{ saved ? t('dest.savedBtn') : t('dest.saveBtn') }}
            </button>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1.5rem;">
            <span class="badge" :class="openStatus.isOpen ? 'badge--open' : 'badge--closed'">
              {{ openStatus.label }}
            </span>
            <span class="badge badge--glass">
              <Sparkles :size="12" /> {{ localizeVibe(dest.vibe) }}
            </span>
            <span class="badge badge--glass mono">
              <Clock :size="12" /> {{ t('dest.bestTime') }}: {{ localizeBestTime(dest.jamTerbaik) }}
            </span>
            <span class="badge badge--glass">{{ displayDest.kabupaten }} · {{ displayDest.koridor }}</span>
          </div>

          <h1 class="dest-hero__title">{{ displayDest.nama }}</h1>
          <p style="max-width: 65ch; color: rgba(248, 246, 241, 0.9); margin-top: 0.65rem; font-size: 1.05rem;">
            {{ displayDest.ringkas }}
          </p>
        </div>
      </section>

      <section class="section-pad--tight">
        <div class="container" style="display: grid; gap: 2rem;">
          <div class="info-strip">
            <div>
              <div class="travel-pass__label">{{ t('dest.ticketPrice') }}</div>
              <div class="travel-pass__value mono" style="font-size: 1.15rem; color: var(--accent-terracotta);">
                {{ formatRupiah(dest.hargaTiket) }}
              </div>
            </div>
            <div>
              <div class="travel-pass__label">{{ t('dest.openingHours') }}</div>
              <div class="travel-pass__value">{{ dest.jamBuka }}</div>
            </div>
            <div>
              <div class="travel-pass__label">{{ t('dest.regionCorridor') }}</div>
              <div class="travel-pass__value">{{ localizeRegion(dest.kabupaten) }} ({{ dest.koridor }})</div>
            </div>
            <div>
              <div class="travel-pass__label">{{ t('dest.fromCenter') }}</div>
              <div class="travel-pass__value mono">
                {{
                  distanceInfo
                    ? `±${distanceInfo.km} km · ~${distanceInfo.driveMins} ${'mnt'}`
                    : formatCoord(dest.koordinat)
                }}
              </div>
            </div>
          </div>

          <div class="dest-detail-grid">
            <div style="display: flex; flex-direction: column; gap: 1.35rem;">
              <div>
                <h2 style="font-size: var(--text-2xl);">{{ t('dest.aboutPrefix') }} {{ displayDest.nama }}</h2>
                <p style="margin-top: 0.85rem; color: var(--ink-secondary); line-height: 1.75; font-size: 1rem;">
                  {{ displayDest.deskripsi }}
                </p>
              </div>

              <div v-if="displayDest.highlightEditorial" class="editorial-tip">
                <p style="font-weight: 600; color: var(--ink-slate);">
                  {{ displayDest.highlightEditorial }}
                </p>
              </div>

              <div class="voucher-status-banner voucher-status-banner--active">
                <Sparkles :size="16" />
                <div style="font-size: 0.84rem;">
                  <strong>Bagian dari Paket Perjalanan Multi-Wisata.</strong>
                  Website ini tidak menjual tiket 1 wisata satuan—pilih paket yang melewati titik ini untuk menikmati beberapa destinasi sekaligus + <strong>1× E-Kupon UMKM bebas pilih</strong> (berlaku sekali selama perjalanan).
                </div>
              </div>

              <div class="dest-practical-pills">
                <span class="badge badge--teal">
                  {{ dest.vibe === 'Hidden Gem' ? ('Akses Motor & Mobil') : ('Ramah Keluarga & Rombongan') }}
                </span>
                <span class="badge badge--vibe mono">
                  {{ dest.jumlahUmkm || dest.umkmList?.length || 3 }} {{ 'UMKM Ring-1 Terverifikasi' }}
                </span>
              </div>

              <div style="display: flex; align-items: flex-start; gap: 0.5rem; color: var(--ink-muted); font-size: 0.9rem;">
                <MapPin :size="18" style="flex-shrink: 0; margin-top: 2px; color: var(--accent-teal);" />
                <span><strong>{{ t('dest.addressLabel') }}:</strong> {{ dest.alamat }}</span>
              </div>

              <div v-if="relatedPackages.length > 0">
                <h3 style="font-size: 1.1rem;">{{ t('dest.connectedPackages') }}</h3>
                <div style="display: grid; gap: 0.75rem; margin-top: 0.75rem;">
                  <div
                    v-for="pkt in relatedPackages"
                    :key="pkt.id"
                    class="form-card"
                    style="padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;"
                  >
                    <div>
                      <div style="font-weight: 700;">{{ pkt.nama }}</div>
                      <div class="mono" style="font-size: 0.78rem; color: var(--ink-muted);">
                        {{ pkt.durasi }} · {{ formatRupiahStrict(pkt.harga) }}/{{ 'org' }} · {{ pkt.diskonLabel }}
                      </div>
                    </div>
                    <RouterLink :to="{ path: '/paket', query: { id: pkt.id } }" class="btn btn--primary btn--sm">
                      {{ t('dest.calcAndBook') }}
                      <ArrowRight :size="14" />
                    </RouterLink>
                  </div>
                </div>
              </div>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              <div style="height: 410px;">
                <LeafletMap
                  :wisata-list="[dest]"
                  :umkm-list="dest.umkmList || []"
                  :ring-center="dest.koordinat"
                  :center="dest.koordinat"
                  :zoom="14"
                  height="410px"
                />
              </div>
              <p style="font-size: 0.82rem; color: var(--ink-muted);">
                {{ t('dest.mapCaptionPrefix') }}
                {{ dest.umkmList?.length || 0 }} {{ t('dest.mapCaptionSuffix') }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="section-pad section-surface-linen">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-header__title">{{ t('dest.umkmSectionPrefix') }} {{ displayDest.nama }}</h2>
              <p class="section-header__desc">
                {{ t('dest.umkmSectionDesc') }}
              </p>
            </div>
          </div>

          <div class="grid-3">
            <UmkmCard
              v-for="u in dest.umkmList"
              :key="u.id"
              :umkm="u"
              :context-destination="displayDest.nama"
              @select="activeUmkmDetail = $event"
            />
          </div>
        </div>
      </section>

      <section v-if="recommendedGuides.length > 0" class="section-pad">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-header__title">{{ t('dest.guidesTitle') }}</h2>
              <p class="section-header__desc">
                {{ t('dest.guidesDescPrefix') }} {{ dest.koridor }} ({{ displayDest.kabupaten }}). {{ t('dest.guidesDescSuffix') }}
              </p>
            </div>
          </div>

          <div class="grid-3">
            <GuideCard
              v-for="g in recommendedGuides"
              :key="g.id"
              :guide="g"
              :context-label="`${displayDest.nama} (${dest.koridor})`"
              :recommended="true"
            />
          </div>
        </div>
      </section>
    </template>

    <UmkmDetailModal :umkm="activeUmkmDetail" @close="activeUmkmDetail = null" />
  </div>
</template>
