<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRight } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict } from '../utils/format';
import HeroSlider from '../components/HeroSlider.vue';
import EditorialStatement from '../components/EditorialStatement.vue';
import DestinationCard from '../components/DestinationCard.vue';
import UmkmCard from '../components/UmkmCard.vue';
import GuideCard from '../components/GuideCard.vue';
import LeafletMap from '../components/LeafletMap.vue';

const router = useRouter();

const meta = ref({
  totalDestinasi: 52,
  totalUmkm: 55,
  totalKoridor: 6,
  totalGuide: 6,
  kabupaten: [
    { nama: 'Kota Yogyakarta', totalDestinasi: 11 },
    { nama: 'Sleman', totalDestinasi: 12 },
    { nama: 'Bantul', totalDestinasi: 10 },
    { nama: 'Gunungkidul', totalDestinasi: 10 },
    { nama: 'Kulon Progo', totalDestinasi: 9 }
  ]
});
const featuredDestinasi = ref([]);
const paketKoridor = ref([]);
const spotlightUmkm = ref([]);
const guides = ref([]);
const activeKoridorIndex = ref(0);
const loading = ref(true);

const activePaket = computed(() => paketKoridor.value[activeKoridorIndex.value] || null);

async function loadHomeData() {
  loading.value = true;
  try {
    const [metaRes, wisataRes, paketRes, umkmRes, guideRes] = await Promise.all([
      apiRequest('/api/meta'),
      apiRequest('/api/wisata?featured=1'),
      apiRequest('/api/koridor'),
      apiRequest('/api/umkm'),
      apiRequest('/api/guides')
    ]);
    meta.value = metaRes;
    const priorityOrder = [
      'wisata-53', // Obelix Hills
      'wisata-54', // Obelix Sea View
      'wisata-19', // Bunker Kaliadem & Lereng Merapi
      'wisata-03', // Kompleks Candi Prambanan
      'wisata-24', // Hutan Pinus Mangunan
      'wisata-56', // Obelix Village
      'wisata-43', // HeHa Ocean View
      'wisata-01', // Keraton Ngayogyakarta Hadiningrat
      'wisata-34'  // Gunung Api Purba Nglanggeran
    ];
    const sortedFeatured = [...wisataRes].sort((a, b) => {
      const ia = priorityOrder.indexOf(a.id);
      const ib = priorityOrder.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    featuredDestinasi.value = sortedFeatured.slice(0, 9);
    paketKoridor.value = paketRes;
    // Curate 6 diverse UMKM across kabupaten
    const seenKab = new Set();
    const picked = [];
    for (const u of umkmRes) {
      if (!seenKab.has(u.kabupaten) || picked.length < 6) {
        if (!seenKab.has(u.kabupaten)) {
          seenKab.add(u.kabupaten);
          picked.push(u);
        }
      }
      if (picked.length === 6) break;
    }
    for (const u of umkmRes) {
      if (picked.length >= 6) break;
      if (!picked.some((p) => p.id === u.id)) picked.push(u);
    }
    spotlightUmkm.value = picked;
    guides.value = guideRes.slice(0, 3);
  } catch (err) {
    console.error('Gagal memuat data beranda:', err);
  } finally {
    loading.value = false;
  }
}

function openWisataFromMap(wisataId) {
  router.push(`/destinasi/${wisataId}`);
}

onMounted(loadHomeData);
</script>

<template>
  <div>
    <!-- Full-Bleed Hero Slider + Ken Burns + Segmented Progress + Floating Filter Dock -->
    <HeroSlider :meta="meta" />

    <!-- 5 Kabupaten Infinite Marquee Strip (Non-Clickable Visual Ticker) -->
    <div class="marquee marquee--static" aria-label="Lima Kabupaten dan Kota Daerah Istimewa Yogyakarta">
      <div class="marquee__track">
        <div v-for="loop in 2" :key="loop" class="marquee__group" :aria-hidden="loop === 2">
          <template v-for="kab in meta.kabupaten" :key="`${loop}-${kab.nama}`">
            <span class="marquee__item">
              <span>{{ kab.nama }}</span>
              <span class="marquee__count">{{ kab.totalDestinasi }} Destinasi</span>
            </span>
            <span class="marquee__dot" aria-hidden="true"></span>
          </template>
        </div>
      </div>
    </div>

    <!-- Seamless Giant Typography Editorial Statement (NO box/card contrast) -->
    <EditorialStatement />

    <!-- Curated Featured Destinations Across 5 Kabupaten DIY -->
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">Destinasi Unggulan Lintas Wilayah</h2>
            <p class="section-header__desc">
              Dipilih dari {{ meta.totalDestinasi }} titik nyata di Kota Yogyakarta, Sleman, Bantul,
              Gunungkidul, dan Kulon Progo—lengkap dengan status buka otomatis dan UMKM Ring-1.
            </p>
          </div>
          <RouterLink to="/beranda" class="btn btn--outline">
            Lihat Semua {{ meta.totalDestinasi }} Destinasi
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div v-if="loading" class="grid-3">
          <div v-for="n in 6" :key="n" class="dest-card" style="height: 360px; opacity: 0.45;"></div>
        </div>

        <div v-else class="grid-3">
          <DestinationCard
            v-for="(dest, idx) in featuredDestinasi"
            :key="dest.id"
            v-reveal="(idx % 3) * 80"
            :destination="dest"
          />
        </div>
      </div>
    </section>

    <!-- 6 Paket Koridor Satu Arah + Interactive Polyline Map Preview -->
    <section class="section-pad section-surface-linen">
      <div class="container">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">6 Rute Wisata Satu Arah di Yogyakarta</h2>
            <p class="section-header__desc">
              Setiap koridor merangkai 4 pemberhentian berurutan dari fajar hingga senja,
              dilengkapi kalkulator budget real-time dan e-kupon diskon UMKM Ring-1.
            </p>
          </div>
          <RouterLink to="/paket" class="btn btn--primary">
            Buka Kalkulator &amp; Reservasi
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div v-if="paketKoridor.length > 0" class="corridor-showcase" v-reveal>
          <div class="corridor-tabs" role="tablist" aria-label="Pilih koridor perjalanan">
            <button
              v-for="(pkt, idx) in paketKoridor"
              :key="pkt.id"
              type="button"
              role="tab"
              :aria-selected="idx === activeKoridorIndex"
              class="corridor-tab"
              :class="{ 'is-active': idx === activeKoridorIndex }"
              @click="activeKoridorIndex = idx"
            >
              <div class="corridor-tab__top">
                <span class="corridor-tab__name">{{ pkt.nama }}</span>
                <span class="mono" style="font-size: 0.85rem; font-weight: 700;">
                  {{ formatRupiahStrict(pkt.harga) }}/org
                </span>
              </div>
              <div class="corridor-tab__meta">
                {{ pkt.kabupaten }} · {{ pkt.durasi }} · {{ pkt.diskonLabel }}
              </div>
            </button>
          </div>

          <div v-if="activePaket" class="corridor-preview-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap;">
              <div>
                <span class="badge badge--terracotta">{{ activePaket.kabupaten }}</span>
                <h3 style="font-size: 1.55rem; margin-top: 0.45rem;">{{ activePaket.nama }}</h3>
                <p style="font-size: 0.9rem; color: var(--ink-secondary); margin-top: 0.25rem;">
                  {{ activePaket.ringkasan }}
                </p>
              </div>
              <RouterLink
                :to="{ path: '/paket', query: { id: activePaket.id } }"
                class="btn btn--teal btn--sm"
              >
                Pilih Paket Ini
                <ArrowRight :size="15" />
              </RouterLink>
            </div>

            <div style="height: 310px;">
              <LeafletMap
                :corridor-stops="activePaket.stops"
                height="310px"
                @select-wisata="openWisataFromMap"
              />
            </div>

            <div class="corridor-stops-strip">
              <div v-for="stop in activePaket.stops" :key="stop.urutan" class="corridor-stop-pill">
                <span class="mono" style="color: var(--accent-terracotta); font-weight: 700;">
                  0{{ stop.urutan }} · {{ stop.waktuSlot }}
                </span>
                <strong>{{ stop.namaWisata }}</strong>
                <span class="mono" style="color: var(--ink-muted); font-size: 0.72rem;">
                  {{ stop.jamLabel }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Ring-1 Verified UMKM Spotlight -->
    <section class="section-pad">
      <div class="container">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">Warung, Perajin &amp; Oleh-Oleh Asli Warga</h2>
            <p class="section-header__desc">
              Dukung langsung pelaku usaha kecil di sekitar objek wisata dengan potongan e-kupon
              tanpa biaya admin payment gateway.
            </p>
          </div>
          <RouterLink to="/daftar-mitra" class="btn btn--outline">
            Daftarkan Gerai UMKM Anda
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div class="grid-3">
          <UmkmCard
            v-for="(u, idx) in spotlightUmkm"
            :key="u.id"
            v-reveal="(idx % 3) * 80"
            :umkm="u"
          />
        </div>
      </div>
    </section>

    <!-- Local Tour Guides Editorial Section -->
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">Rekomendasi Otomatis per Koridor</h2>
            <p class="section-header__desc">
              Setiap halaman destinasi dan koridor secara otomatis mencocokkan pemandu spesialis
              wilayah dengan pesan WhatsApp yang telah terisi konteks rute Anda.
            </p>
          </div>
          <RouterLink to="/paket" class="btn btn--outline">
            Lihat 6 Pemandu Koridor
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div class="grid-3">
          <GuideCard
            v-for="(g, idx) in guides"
            :key="g.id"
            v-reveal="idx * 90"
            :guide="g"
          />
        </div>
      </div>
    </section>
  </div>
</template>
