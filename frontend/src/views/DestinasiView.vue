<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  Bookmark,
  Clock,
  MapPin,
  Sparkles,
  ArrowRight
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiah, formatRupiahStrict, getOpenStatus, formatCoord } from '../utils/format';
import { useWishlist } from '../composables/useWishlist';
import LeafletMap from '../components/LeafletMap.vue';
import UmkmCard from '../components/UmkmCard.vue';
import GuideCard from '../components/GuideCard.vue';

const route = useRoute();
const router = useRouter();
const { isSaved, toggleWishlist } = useWishlist();

const dest = ref(null);
const loading = ref(true);
const errorMsg = ref('');

const openStatus = computed(() => getOpenStatus(dest.value?.jamBuka || ''));
const saved = computed(() => (dest.value ? isSaved(dest.value.id) : false));

async function loadDestination() {
  loading.value = true;
  errorMsg.value = '';
  const targetId = route.params.id || 'wisata-01';
  try {
    dest.value = await apiRequest(`/api/wisata/${encodeURIComponent(targetId)}`);
  } catch (err) {
    errorMsg.value = err.message || 'Destinasi tidak ditemukan.';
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
    <div v-if="loading" class="container section-pad">
      <p class="mono" style="color: var(--ink-muted);">Memuat profil destinasi &amp; jaringan UMKM Ring-1...</p>
    </div>

    <div v-else-if="errorMsg || !dest" class="container section-pad">
      <div class="alert alert--error">{{ errorMsg || 'Destinasi tidak ditemukan.' }}</div>
      <RouterLink to="/beranda" class="btn btn--outline" style="margin-top: 1.25rem;">
        <ArrowLeft :size="16" /> Kembali ke Eksplorasi
      </RouterLink>
    </div>

    <template v-else>
      <!-- Full-bleed Editorial Destination Hero -->
      <section class="dest-hero">
        <img :src="dest.gambar" :alt="dest.nama" class="dest-hero__img" />
        <div class="dest-hero__scrim" aria-hidden="true"></div>

        <div class="container dest-hero__content">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <RouterLink to="/beranda" class="btn btn--ghost-light btn--sm">
              <ArrowLeft :size="15" />
              Kembali ke Peta &amp; Direktori
            </RouterLink>

            <button
              type="button"
              class="btn btn--sm"
              :class="saved ? 'btn--primary' : 'btn--ghost-light'"
              @click="toggleWishlist(dest)"
            >
              <Bookmark :size="15" :fill="saved ? 'currentColor' : 'none'" />
              {{ saved ? 'Tersimpan di Wishlist' : 'Simpan Destinasi' }}
            </button>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1.5rem;">
            <span class="badge" :class="openStatus.isOpen ? 'badge--open' : 'badge--closed'">
              {{ openStatus.label }}
            </span>
            <span class="badge badge--glass">
              <Sparkles :size="12" /> {{ dest.vibe }}
            </span>
            <span class="badge badge--glass mono">
              <Clock :size="12" /> Waktu Terbaik: {{ dest.jamTerbaik }}
            </span>
            <span class="badge badge--glass">{{ dest.kabupaten }} · {{ dest.koridor }}</span>
          </div>

          <h1 class="dest-hero__title">{{ dest.nama }}</h1>
          <p style="max-width: 65ch; color: rgba(248, 246, 241, 0.9); margin-top: 0.65rem; font-size: 1.05rem;">
            {{ dest.ringkas }}
          </p>
        </div>
      </section>

      <!-- Info Strip + Editorial Narrative + Ring-1 Map -->
      <section class="section-pad--tight">
        <div class="container" style="display: grid; gap: 2rem;">
          <div class="info-strip">
            <div>
              <div class="travel-pass__label">Harga Tiket Masuk</div>
              <div class="travel-pass__value mono" style="font-size: 1.15rem; color: var(--accent-terracotta);">
                {{ formatRupiah(dest.hargaTiket) }}
              </div>
            </div>
            <div>
              <div class="travel-pass__label">Jam Operasional</div>
              <div class="travel-pass__value">{{ dest.jamBuka }}</div>
            </div>
            <div>
              <div class="travel-pass__label">Wilayah &amp; Koridor</div>
              <div class="travel-pass__value">{{ dest.kabupaten }} ({{ dest.koridor }})</div>
            </div>
            <div>
              <div class="travel-pass__label">Koordinat Peta</div>
              <div class="travel-pass__value mono">{{ formatCoord(dest.koordinat) }}</div>
            </div>
          </div>

          <div class="dest-detail-grid">
            <div style="display: flex; flex-direction: column; gap: 1.35rem;">
              <div>
                <h2 style="font-size: var(--text-2xl);">Tentang {{ dest.nama }}</h2>
                <p style="margin-top: 0.85rem; color: var(--ink-secondary); line-height: 1.75; font-size: 1rem;">
                  {{ dest.deskripsi }}
                </p>
              </div>

              <div v-if="dest.highlightEditorial" class="editorial-tip">
                <p style="font-weight: 600; color: var(--ink-slate);">
                  {{ dest.highlightEditorial }}
                </p>
              </div>

              <div style="display: flex; align-items: flex-start; gap: 0.5rem; color: var(--ink-muted); font-size: 0.9rem;">
                <MapPin :size="18" style="flex-shrink: 0; margin-top: 2px; color: var(--accent-teal);" />
                <span><strong>Alamat:</strong> {{ dest.alamat }}</span>
              </div>

              <!-- Related Corridor Packages -->
              <div v-if="dest.relatedPackages && dest.relatedPackages.length > 0">
                <h3 style="font-size: 1.1rem;">Paket Koridor Terhubung</h3>
                <div style="display: grid; gap: 0.75rem; margin-top: 0.75rem;">
                  <div
                    v-for="pkt in dest.relatedPackages"
                    :key="pkt.id"
                    class="form-card"
                    style="padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;"
                  >
                    <div>
                      <div style="font-weight: 700;">{{ pkt.nama }}</div>
                      <div class="mono" style="font-size: 0.78rem; color: var(--ink-muted);">
                        {{ pkt.durasi }} · {{ formatRupiahStrict(pkt.harga) }}/org · {{ pkt.diskonLabel }}
                      </div>
                    </div>
                    <RouterLink :to="{ path: '/paket', query: { id: pkt.id } }" class="btn btn--primary btn--sm">
                      Hitung Budget &amp; Pesan
                      <ArrowRight :size="14" />
                    </RouterLink>
                  </div>
                </div>
              </div>
            </div>

            <!-- Embedded Ring-1 Spatial Map -->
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
                Pin hijau menandai titik destinasi utama dan pin terakota menunjukkan
                {{ dest.umkmList?.length || 0 }} gerai UMKM terverifikasi di sekitar lokasi.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- US-01: Guaranteed >= 3 Nearby Verified UMKM Ring-1 -->
      <section class="section-pad section-surface-linen">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-header__title">Singgah &amp; Jajan di Sekitar {{ dest.nama }}</h2>
              <p class="section-header__desc">
                Semua gerai di bawah ini dilengkapi estimasi menit jalan kaki, menu andalan,
                kode e-kupon diskon, serta tautan langsung Google Maps dan WhatsApp.
              </p>
            </div>
          </div>

          <div class="grid-3">
            <UmkmCard
              v-for="u in dest.umkmList"
              :key="u.id"
              :umkm="u"
              :context-destination="dest.nama"
            />
          </div>
        </div>
      </section>

      <!-- Feature #4: Automatic Local Tour Guide Recommendation by Corridor / Regency -->
      <section v-if="dest.recommendedGuides && dest.recommendedGuides.length > 0" class="section-pad">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-header__title">Pemandu Lokal Spesialis Wilayah Ini</h2>
              <p class="section-header__desc">
                Sistem mencocokkan pemandu lokal berdasarkan koridor {{ dest.koridor }} dan
                {{ dest.kabupaten }}. Klik tombol WhatsApp untuk mengirim pesan otomatis.
              </p>
            </div>
          </div>

          <div class="grid-3">
            <GuideCard
              v-for="g in dest.recommendedGuides"
              :key="g.id"
              :guide="g"
              :context-label="`${dest.nama} (${dest.koridor})`"
              :recommended="true"
            />
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
