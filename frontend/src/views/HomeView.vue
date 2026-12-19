<script setup>
import { ref, computed, onMounted } from 'vue';
import { ArrowRight, MapPin, Tag, Compass, Ticket, Banknote, Utensils } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict, onImgError } from '../utils/format';
import { useI18n } from '../composables/useI18n';
import HeroSlider from '../components/HeroSlider.vue';
import EditorialStatement from '../components/EditorialStatement.vue';
import DestinationCard from '../components/DestinationCard.vue';
import GuideCard from '../components/GuideCard.vue';
import WaveDivider from '../components/WaveDivider.vue';
import PackageBookingModal from '../components/PackageBookingModal.vue';

const { t, isEn, localizePaket, localizeGuide, localizeRegion } = useI18n();

const meta = ref({
  totalDestinasi: 75,
  totalUmkm: 68,
  totalKoridor: 14,
  totalGuide: 6,
  kabupaten: [
    { nama: 'Kota Yogyakarta', totalDestinasi: 14 },
    { nama: 'Sleman', totalDestinasi: 20 },
    { nama: 'Bantul', totalDestinasi: 13 },
    { nama: 'Gunungkidul', totalDestinasi: 18 },
    { nama: 'Kulon Progo', totalDestinasi: 10 }
  ]
});
const featuredDestinasi = ref([]);
const paketKoridor = ref([]);
const allGuides = ref([]);
const guides = ref([]);
const loading = ref(true);
const activeModalPaket = ref(null);
const modalOpen = ref(false);

const localizedPaketList = computed(() => paketKoridor.value.map((p) => localizePaket(p)));
const localizedGuides = computed(() => guides.value.map((g) => localizeGuide(g)));
const workflowSteps = computed(() => [
  {
    num: '01',
    icon: Compass,
    title: t('home.step1Title'),
    desc: t('home.step1Desc')
  },
  {
    num: '02',
    icon: Ticket,
    title: t('home.step2Title'),
    desc: t('home.step2Desc')
  },
  {
    num: '03',
    icon: Banknote,
    title: t('home.step3Title'),
    desc: t('home.step3Desc')
  },
  {
    num: '04',
    icon: Utensils,
    title: t('home.step4Title'),
    desc: t('home.step4Desc')
  }
]);

function openPaketModal(pkt) {
  const raw = paketKoridor.value.find((item) => item.id === pkt.id) || pkt;
  activeModalPaket.value = raw;
  modalOpen.value = true;
}

function durationHeadline(pkt) {
  if (pkt.durasiTipe === 'half-day') {
    return isEn.value ? 'HALF DAY' : 'HALF DAY';
  }
  return isEn.value ? '1 DAY' : '1 HARI';
}

function polaroidStops(pkt) {
  const stops = Array.isArray(pkt.stops) ? pkt.stops : [];
  const fallbacks = ['/assets/images/wisata-prambanan.jpg', '/assets/images/wisata-keraton.jpg'];
  const unique = [];
  const seen = new Set();

  for (const s of stops) {
    if (s.gambar && s.gambar !== pkt.gambar && !seen.has(s.gambar)) {
      seen.add(s.gambar);
      unique.push(s.gambar);
    }
  }
  for (const s of stops) {
    if (unique.length >= 2) break;
    if (s.gambar && !seen.has(s.gambar)) {
      seen.add(s.gambar);
      unique.push(s.gambar);
    }
  }
  for (const fb of fallbacks) {
    if (unique.length >= 2) break;
    if (!seen.has(fb)) {
      seen.add(fb);
      unique.push(fb);
    }
  }
  return [unique[0], unique[1]];
}

async function loadHomeData() {
  loading.value = true;
  try {
    const [metaRes, wisataRes, paketRes, guideRes] = await Promise.all([
      apiRequest('/api/meta'),
      apiRequest('/api/wisata?featured=1'),
      apiRequest('/api/koridor'),
      apiRequest('/api/guides')
    ]);
    meta.value = metaRes;
    const priorityOrder = [
      'wisata-61', // The Lost World Castle
      'wisata-64', // Bukit Panguk Kediwung
      'wisata-60', // Kampung Wisata Prawirotaman
      'wisata-53', // Obelix Hills
      'wisata-54', // Obelix Sea View
      'wisata-62', // Museum Affandi
      'wisata-03', // Kompleks Candi Prambanan
      'wisata-58', // Titik Nol Kilometer Yogyakarta
      'wisata-67'  // Pantai Jungwok & Blue Ocean
    ];
    const sortedFeatured = [...wisataRes].sort((a, b) => {
      const ia = priorityOrder.indexOf(a.id);
      const ib = priorityOrder.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    featuredDestinasi.value = sortedFeatured.slice(0, 9);
    paketKoridor.value = paketRes;
    allGuides.value = guideRes;
    guides.value = guideRes.slice(0, 3);
  } catch (err) {
    console.error('Gagal memuat data beranda:', err);
  } finally {
    loading.value = false;
  }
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
              <span>{{ localizeRegion(kab.nama) }}</span>
              <span class="marquee__count">{{ kab.totalDestinasi }} {{ t('home.destinationsCountLabel') }}</span>
            </span>
            <span class="marquee__dot" aria-hidden="true"></span>
          </template>
        </div>
      </div>
    </div>

    <!-- Seamless Giant Typography Editorial Statement -->
    <EditorialStatement />

    <!-- Cartographic Editorial Divider (Statement -> Featured Destinations) -->
    <WaveDivider top-bg="var(--bg-ivory)" bottom-bg="var(--bg-ivory)" label="DESTINASI" />

    <!-- Curated Featured Destinations Across 5 Kabupaten DIY -->
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">{{ t('home.featuredTitle') }}</h2>
            <p class="section-header__desc">
              {{ t('home.featuredDesc') }}
            </p>
          </div>
          <RouterLink to="/beranda" class="btn btn--outline">
            {{ t('home.viewAllDest') }} ({{ meta.totalDestinasi }})
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div v-if="loading" class="grid-3">
          <div v-for="n in 6" :key="n" class="dest-card skeleton-box" style="height: 360px;"></div>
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

    <!-- Cartographic Editorial Divider (Featured Destinations -> Tour Packages Linen) -->
    <WaveDivider top-bg="var(--bg-ivory)" bottom-bg="var(--bg-ivory-deep)" label="KORIDOR" />

    <!-- Photo-Driven Tour Package Cards Showcase (Polaroid Collage + Torn Paper Label) -->
    <section id="paket-wisata" class="section-pad section-surface-linen paket-showcase-section">
      <!-- Subtle Atmospheric Prambanan Photo Backdrop -->
      <div class="paket-showcase-backdrop" aria-hidden="true">
        <img
          src="/assets/images/wisata-prambanan.jpg"
          alt=""
          class="paket-showcase-backdrop__img"
          loading="lazy"
        />
        <div class="paket-showcase-backdrop__veil"></div>
      </div>

      <div class="container" style="position: relative; z-index: 2;">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">{{ t('home.corridorTitle') }}</h2>
            <p class="section-header__desc">
              {{ t('home.corridorDesc') }}
            </p>
          </div>
          <RouterLink to="/paket" class="btn btn--outline">
            {{ isEn ? 'Compare Map & Table' : 'Bandingkan & Peta Paket' }}
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div v-if="loading" class="paket-photo-grid">
          <div v-for="n in 6" :key="n" class="paket-photo-card skeleton-box" style="height: 320px;"></div>
        </div>

        <div v-else class="paket-photo-grid" v-reveal>
          <button
            v-for="pkt in localizedPaketList"
            :key="pkt.id"
            type="button"
            class="paket-photo-card"
            :aria-label="pkt.nama"
            @click="openPaketModal(pkt)"
          >
            <!-- Top Center Brand Crest Medallion -->
            <div class="paket-photo-card__crest" aria-hidden="true">
              <img src="/assets/images/logo.svg" alt="" />
            </div>

            <!-- Hero Photo + Hover Reveal CTA -->
            <div class="paket-photo-card__media">
              <img
                :src="pkt.gambar"
                :alt="pkt.nama"
                class="paket-photo-card__img"
                loading="lazy"
                @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
              />
              <div class="paket-photo-card__scrim"></div>

              <span class="paket-photo-card__region-pill">
                <MapPin :size="12" />
                {{ pkt.kabupaten }}
              </span>

              <div class="paket-photo-card__hover-cta">
                <span>{{ isEn ? 'View Details & Book' : 'Lihat Rincian & Pesan' }}</span>
                <ArrowRight :size="16" />
              </div>
            </div>

            <!-- Torn Paper Organic Bottom Strip + Tilted Stop Polaroids -->
            <div class="paket-photo-card__paper">
              <svg
                class="paket-photo-card__tear"
                viewBox="0 0 400 18"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0 10 Q16 3 34 9 T70 8 T108 11 T146 6 T186 10 T224 7 T264 11 T302 6 T342 10 T378 7 L400 9 L400 18 L0 18 Z"
                  fill="#FFFFFF"
                />
              </svg>

              <!-- 2 Tilted Mini Polaroids from Route Stops -->
              <div class="paket-photo-card__polaroids" aria-hidden="true">
                <div class="paket-polaroid paket-polaroid--back">
                  <img
                    :src="polaroidStops(pkt)[1]"
                    alt=""
                    loading="lazy"
                    @error="onImgError($event, '/assets/images/wisata-keraton.jpg')"
                  />
                </div>
                <div class="paket-polaroid paket-polaroid--front">
                  <img
                    :src="polaroidStops(pkt)[0]"
                    alt=""
                    loading="lazy"
                    @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
                  />
                </div>
              </div>

              <!-- Bold Package Banner Typography -->
              <div class="paket-photo-card__label-row">
                <span class="paket-photo-card__paket-word">{{ isEn ? 'TOUR' : 'PAKET' }}</span>
                <div class="paket-photo-card__duration-stack">
                  <strong>{{ durationHeadline(pkt) }}</strong>
                  <span>{{ isEn ? 'PACKAGE' : 'WISATA' }}</span>
                </div>
              </div>

              <h3 class="paket-photo-card__title">{{ pkt.nama }}</h3>

              <div class="paket-photo-card__footer">
                <span class="mono paket-photo-card__price">
                  {{ formatRupiahStrict(pkt.harga) }}<span>/{{ isEn ? 'pax' : 'org' }}</span>
                </span>
                <span class="paket-photo-card__coupon">
                  <Tag :size="11" />
                  {{ pkt.diskonLabel }}
                </span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>

    <!-- Cartographic Editorial Divider (Tour Packages Linen -> UMKM Ivory) -->
    <WaveDivider top-bg="var(--bg-ivory-deep)" bottom-bg="var(--bg-ivory)" label="E-KUPON" />

    <!-- How Corridor Packages & On-Site E-Coupons Work -->
    <section class="section-pad">
      <div class="container">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">{{ t('home.workflowTitle') }}</h2>
            <p class="section-header__desc">
              {{ t('home.workflowDesc') }}
            </p>
          </div>
          <RouterLink to="/daftar-mitra" class="btn btn--outline">
            {{ t('home.registerUmkmCta') }}
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div class="grid-4 workflow-grid" v-reveal>
          <article v-for="step in workflowSteps" :key="step.num" class="workflow-card">
            <div class="workflow-card__top">
              <span class="mono workflow-card__num">{{ step.num }}</span>
              <span class="workflow-card__icon" aria-hidden="true">
                <component :is="step.icon" :size="18" />
              </span>
            </div>
            <h3 class="workflow-card__title">{{ step.title }}</h3>
            <p class="workflow-card__desc">{{ step.desc }}</p>
          </article>
        </div>

        <div class="region-links-bar" v-reveal>
          <div class="region-links-bar__label mono">
            {{ t('home.regionStripLabel') }}
          </div>
          <div class="region-links-bar__pills">
            <RouterLink
              v-for="kab in meta.kabupaten"
              :key="kab.nama"
              :to="{ path: '/beranda', query: { kabupaten: kab.nama } }"
              class="region-pill"
            >
              <span>{{ localizeRegion(kab.nama) }}</span>
              <span class="mono region-pill__count">{{ kab.totalDestinasi }}</span>
            </RouterLink>
            <RouterLink to="/beranda?tab=umkm" class="region-pill region-pill--accent">
              <span>{{ t('home.directoryLink') }} ({{ meta.totalUmkm }})</span>
              <ArrowRight :size="13" />
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Cartographic Editorial Divider (UMKM -> Local Guides) -->
    <WaveDivider top-bg="var(--bg-ivory)" bottom-bg="var(--bg-ivory)" label="PEMANDU" />

    <!-- Local Tour Guides Editorial Section -->
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header" v-reveal>
          <div>
            <h2 class="section-header__title">{{ t('home.guidesTitle') }}</h2>
            <p class="section-header__desc">
              {{ t('home.guidesDesc') }}
            </p>
          </div>
          <RouterLink to="/paket" class="btn btn--outline">
            {{ t('home.viewGuidesCta') }}
            <ArrowRight :size="16" />
          </RouterLink>
        </div>

        <div class="grid-3">
          <GuideCard
            v-for="(g, idx) in localizedGuides"
            :key="g.id"
            v-reveal="idx * 90"
            :guide="g"
          />
        </div>
      </div>
    </section>

    <PackageBookingModal
      v-model="modalOpen"
      :paket="activeModalPaket"
      :guides="allGuides"
    />
  </div>
</template>
