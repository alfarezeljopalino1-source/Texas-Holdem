<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRight } from 'lucide-vue-next';
import { useI18n } from '../composables/useI18n';
import { onImgError } from '../utils/format';

const { t, isEn } = useI18n();

const props = defineProps({
  meta: {
    type: Object,
    default: () => ({ totalDestinasi: 57, totalUmkm: 56, totalKoridor: 6 })
  }
});

const router = useRouter();

const slides = computed(() =>
  isEn.value
    ? [
        {
          id: 'merapi',
          titlePrefix: 'Dawn at the Foot of',
          titleItalic: 'Mount Merapi',
          lead: 'Explore Kaliurang volcanic ridges, Ullen Sentalu cultural archives, Obelix Village, and hillside Arabica coffee brewed by slope growers.',
          image: '/assets/images/wisata-merapi.jpg',
          shortLabel: 'Mount Merapi'
        },
        {
          id: 'prambanan',
          titlePrefix: 'Majestic Silhouette of',
          titleItalic: 'Prambanan Temple',
          lead: 'From ancient stone sanctuaries at Prambanan and Breksi Cliff to panoramic dusk at Obelix Hills beside Ring-1 local eateries.',
          image: '/assets/images/wisata-prambanan.jpg',
          shortLabel: 'Prambanan & Obelix Hills'
        },
        {
          id: 'mangunan',
          titlePrefix: 'Morning Mist in',
          titleItalic: 'Mangunan Hills',
          lead: 'Wander through cool Imogiri pine canopies, Kasongan terracotta workshops, Parangkusumo Sand Dunes, and southern sea cliffs.',
          image: '/assets/images/wisata-pinus.jpg',
          shortLabel: 'Mangunan Pine Forest'
        },
        {
          id: 'obelix-seaview',
          titlePrefix: 'Ocean Dusk at',
          titleItalic: 'Obelix Sea View',
          lead: 'Take in sweeping Indian Ocean horizons from Obelix Sea View, HeHa Ocean View, and Gunungkidul white-sand coves.',
          image: '/assets/images/wisata-obelix-seaview.jpg',
          shortLabel: 'Obelix Sea View'
        }
      ]
    : [
        {
          id: 'merapi',
          titlePrefix: 'Fajar di Kaki',
          titleItalic: 'Gunung Merapi',
          lead: 'Menyusuri lanskap vulkanik Kaliurang, arsip budaya Museum Ullen Sentalu, Obelix Village, hingga kopi arabika yang diseduh langsung warga lereng.',
          image: '/assets/images/wisata-merapi.jpg',
          shortLabel: 'Gunung Merapi'
        },
        {
          id: 'prambanan',
          titlePrefix: 'Siluet Agung',
          titleItalic: 'Candi Prambanan',
          lead: 'Dari kemegahan batu andesit Candi Prambanan dan Tebing Breksi menuju senja modern di Obelix Hills bersama warung kuliner lokal Ring-1.',
          image: '/assets/images/wisata-prambanan.jpg',
          shortLabel: 'Prambanan & Obelix Hills'
        },
        {
          id: 'mangunan',
          titlePrefix: 'Kabut Pagi',
          titleItalic: 'Perbukitan Mangunan',
          lead: 'Menyatu bersama teduhnya hutan pinus Imogiri, sentra gerabah Kasongan, Gumuk Pasir Parangkusumo, dan panorama laut selatan.',
          image: '/assets/images/wisata-pinus.jpg',
          shortLabel: 'Hutan Pinus Mangunan'
        },
        {
          id: 'obelix-seaview',
          titlePrefix: 'Senja Samudra',
          titleItalic: 'Obelix Sea View',
          lead: 'Menikmati panorama lepas Samudra Hindia dari tebing Obelix Sea View, HeHa Ocean View, dan gugusan pantai pasir putih Gunungkidul.',
          image: '/assets/images/wisata-obelix-seaview.jpg',
          shortLabel: 'Obelix Sea View'
        }
      ]
);

const activeIndex = ref(0);
const selectedKabupaten = ref('Semua');
const selectedVibeWaktu = ref('Semua');
const selectedBudget = ref('semua');

let timer = null;

function startAutoplay() {
  stopAutoplay();
  timer = window.setInterval(() => {
    activeIndex.value = (activeIndex.value + 1) % slides.value.length;
  }, 6500);
}

function stopAutoplay() {
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
}

function submitFilter() {
  const query = {};
  if (selectedKabupaten.value !== 'Semua') {
    query.kabupaten = selectedKabupaten.value;
  }
  if (selectedVibeWaktu.value !== 'Semua') {
    const [kind, val] = selectedVibeWaktu.value.split(':');
    if (kind === 'vibe') query.vibe = val;
    if (kind === 'waktu') query.jamTerbaik = val;
  }
  if (selectedBudget.value !== 'semua') {
    query.budget = selectedBudget.value;
  }
  router.push({ path: '/beranda', query });
}

onMounted(() => {
  startAutoplay();
});

onUnmounted(() => {
  stopAutoplay();
});
</script>

<template>
  <section class="hero-slider" aria-label="Sorotan Editorial Yogyakarta">
    <div class="hero-slides">
      <div
        v-for="(slide, idx) in slides"
        :key="slide.id"
        class="hero-slide"
        :class="{ 'is-active': idx === activeIndex }"
      >
        <img :src="slide.image" :alt="slide.shortLabel" class="hero-slide__img" @error="onImgError($event, '/assets/images/hero-jogja.jpg')" />
      </div>
    </div>

    <div class="hero-slider__scrim" aria-hidden="true"></div>

    <div class="container hero-slider__content">
      <div class="hero-editorial">
        <h1 class="hero-editorial__title">
          {{ slides[activeIndex].titlePrefix }}
          <em>{{ slides[activeIndex].titleItalic }}</em>
        </h1>

        <p class="hero-editorial__lead">
          {{ slides[activeIndex].lead }}
        </p>
      </div>

      <!-- Floating Filter Dock -->
      <form class="filter-dock" @submit.prevent="submitFilter" aria-label="Filter cepat perjalanan">
        <label class="filter-dock__field">
          <span class="filter-dock__label">{{ t('hero.regency') }}</span>
          <select v-model="selectedKabupaten" class="filter-dock__select">
            <option value="Semua">{{ t('hero.allRegencies') }}</option>
            <option value="Kota Yogyakarta">{{ isEn ? 'Yogyakarta City' : 'Kota Yogyakarta' }}</option>
            <option value="Sleman">Sleman</option>
            <option value="Bantul">Bantul</option>
            <option value="Gunungkidul">Gunungkidul</option>
            <option value="Kulon Progo">Kulon Progo</option>
          </select>
        </label>

        <label class="filter-dock__field">
          <span class="filter-dock__label">{{ t('hero.vibeTime') }}</span>
          <select v-model="selectedVibeWaktu" class="filter-dock__select">
            <option value="Semua">{{ t('hero.allVibeTime') }}</option>
            <optgroup :label="isEn ? 'By Vibe' : 'Berdasarkan Vibe'">
              <option value="vibe:Budaya">{{ isEn ? 'Culture & History' : 'Budaya & Sejarah' }}</option>
              <option value="vibe:Kuliner">{{ isEn ? 'Local Culinary' : 'Kuliner Lokal' }}</option>
              <option value="vibe:Alam">{{ isEn ? 'Nature & Landscape' : 'Alam & Lanskap' }}</option>
              <option value="vibe:Hidden Gem">Hidden Gem</option>
            </optgroup>
            <optgroup :label="isEn ? 'By Best Time' : 'Berdasarkan Waktu Terbaik'">
              <option value="waktu:Pagi/Sunrise">{{ isEn ? 'Morning / Sunrise' : 'Pagi / Sunrise' }}</option>
              <option value="waktu:Siang">{{ isEn ? 'Midday' : 'Siang Hari' }}</option>
              <option value="waktu:Sunset">{{ isEn ? 'Afternoon / Sunset' : 'Sore / Sunset' }}</option>
              <option value="waktu:Malam">{{ isEn ? 'Evening / Night' : 'Suasana Malam' }}</option>
            </optgroup>
          </select>
        </label>

        <label class="filter-dock__field">
          <span class="filter-dock__label">{{ t('hero.budget') }}</span>
          <select v-model="selectedBudget" class="filter-dock__select">
            <option value="semua">{{ t('hero.allBudget') }}</option>
            <option value="gratis">{{ t('hero.free') }}</option>
            <option value="hemat">{{ t('hero.hemat') }}</option>
            <option value="menengah">{{ t('hero.menengah') }}</option>
            <option value="eksklusif">{{ t('hero.eksklusif') }}</option>
          </select>
        </label>

        <button type="submit" class="btn btn--primary filter-dock__cta">
          {{ t('hero.exploreCta') }}
          <ArrowRight :size="17" />
        </button>
      </form>

      <!-- Non-clickable Segmented Visual Progress Indicator -->
      <div class="hero-progress hero-progress--static" aria-hidden="true">
        <div
          v-for="(slide, idx) in slides"
          :key="slide.id"
          class="hero-progress__item"
          :class="{
            'is-active': idx === activeIndex,
            'is-past': idx < activeIndex
          }"
        >
          <span class="hero-progress__track">
            <span :key="`${idx}-${activeIndex}`" class="hero-progress__fill"></span>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
