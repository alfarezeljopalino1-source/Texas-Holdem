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
const selectedDurasi = ref('semua');
const selectedTier = ref('semua');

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
  if (selectedDurasi.value !== 'semua') {
    query.durasi = selectedDurasi.value;
  }
  if (selectedTier.value !== 'semua') {
    query.tier = selectedTier.value;
  }
  router.push({ path: '/paket', query });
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
        <Transition name="hero-copy" mode="out-in">
          <div :key="slides[activeIndex].id" class="hero-editorial__group">
            <h1 class="hero-editorial__title">
              {{ slides[activeIndex].titlePrefix }}
              <em>{{ slides[activeIndex].titleItalic }}</em>
            </h1>

            <p class="hero-editorial__lead">
              {{ slides[activeIndex].lead }}
            </p>
          </div>
        </Transition>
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
          <span class="filter-dock__label">{{ t('hero.duration') }}</span>
          <select v-model="selectedDurasi" class="filter-dock__select">
            <option value="semua">{{ t('hero.allDurations') }}</option>
            <option value="full-day">{{ isEn ? 'Full Day Route' : '1 Hari Penuh' }}</option>
            <option value="half-day">{{ isEn ? 'Express Half Day' : 'Setengah Hari (Half-Day)' }}</option>
          </select>
        </label>

        <label class="filter-dock__field">
          <span class="filter-dock__label">{{ t('hero.budget') }}</span>
          <select v-model="selectedTier" class="filter-dock__select">
            <option value="semua">{{ t('hero.allBudget') }}</option>
            <option value="hemat">{{ isEn ? 'Budget Tier' : 'Paket Hemat' }}</option>
            <option value="menengah">{{ isEn ? 'Mid-range Tier' : 'Paket Menengah' }}</option>
            <option value="eksklusif">{{ isEn ? 'Exclusive Tier' : 'Paket Eksklusif' }}</option>
          </select>
        </label>

        <button type="submit" class="btn btn--primary filter-dock__cta">
          {{ t('hero.exploreCta') }}
          <ArrowRight :size="17" />
        </button>
      </form>
    </div>
  </section>
</template>
