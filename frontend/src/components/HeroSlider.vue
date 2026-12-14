<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRight } from 'lucide-vue-next';

const props = defineProps({
  meta: {
    type: Object,
    default: () => ({ totalDestinasi: 57, totalUmkm: 56, totalKoridor: 6 })
  }
});

const router = useRouter();

const slides = [
  {
    id: 'merapi',
    eyebrow: 'GUNUNG MERAPI & KALIURANG · SLEMAN',
    titlePrefix: 'Fajar di Kaki',
    titleItalic: 'Gunung Merapi',
    lead: 'Menyusuri lanskap vulkanik Kaliurang, arsip budaya Museum Ullen Sentalu, Obelix Village, hingga kopi arabika yang diseduh langsung warga lereng.',
    image: '/assets/images/wisata-merapi.jpg',
    location: 'Kaliurang, Sleman · 06.00 WIB',
    shortLabel: 'Gunung Merapi'
  },
  {
    id: 'prambanan',
    eyebrow: 'PRAMBANAN & OBELIX HILLS · SLEMAN',
    titlePrefix: 'Siluet Agung',
    titleItalic: 'Candi Prambanan',
    lead: 'Dari kemegahan batu andesit Candi Prambanan dan Tebing Breksi menuju senja modern di Obelix Hills bersama warung kuliner lokal Ring-1.',
    image: '/assets/images/wisata-prambanan.jpg',
    location: 'Prambanan, Sleman · 16.45 WIB',
    shortLabel: 'Prambanan & Obelix Hills'
  },
  {
    id: 'mangunan',
    eyebrow: 'HUTAN PINUS MANGUNAN · BANTUL',
    titlePrefix: 'Kabut Pagi',
    titleItalic: 'Perbukitan Mangunan',
    lead: 'Menyatu bersama teduhnya hutan pinus Imogiri, sentra gerabah Kasongan, Gumuk Pasir Parangkusumo, dan panorama laut selatan.',
    image: '/assets/images/wisata-pinus.jpg',
    location: 'Mangunan, Bantul · 07.15 WIB',
    shortLabel: 'Hutan Pinus Mangunan'
  },
  {
    id: 'obelix-seaview',
    eyebrow: 'OBELIX SEA VIEW & PANTAI SELATAN · DIY',
    titlePrefix: 'Senja Samudra',
    titleItalic: 'Obelix Sea View',
    lead: 'Menikmati panorama lepas Samudra Hindia dari tebing Obelix Sea View, HeHa Ocean View, dan gugusan pantai pasir putih Gunungkidul.',
    image: '/assets/images/wisata-obelix-seaview.jpg',
    location: 'Tebing Selatan DIY · 17.00 WIB',
    shortLabel: 'Obelix Sea View'
  }
];

const activeIndex = ref(0);
const selectedKabupaten = ref('Semua');
const selectedVibeWaktu = ref('Semua');
const selectedBudget = ref('semua');

let timer = null;

function startAutoplay() {
  stopAutoplay();
  timer = window.setInterval(() => {
    activeIndex.value = (activeIndex.value + 1) % slides.length;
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
        <img :src="slide.image" :alt="slide.shortLabel" class="hero-slide__img" />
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
          <span class="filter-dock__label">Kabupaten / Kota</span>
          <select v-model="selectedKabupaten" class="filter-dock__select">
            <option value="Semua">Seluruh 5 Wilayah DIY</option>
            <option value="Kota Yogyakarta">Kota Yogyakarta</option>
            <option value="Sleman">Sleman</option>
            <option value="Bantul">Bantul</option>
            <option value="Gunungkidul">Gunungkidul</option>
            <option value="Kulon Progo">Kulon Progo</option>
          </select>
        </label>

        <label class="filter-dock__field">
          <span class="filter-dock__label">Vibe / Waktu Terbaik</span>
          <select v-model="selectedVibeWaktu" class="filter-dock__select">
            <option value="Semua">Semua Suasana &amp; Waktu</option>
            <optgroup label="Berdasarkan Vibe">
              <option value="vibe:Budaya">Vibe: Budaya &amp; Sejarah</option>
              <option value="vibe:Kuliner">Vibe: Kuliner Lokal</option>
              <option value="vibe:Alam">Vibe: Alam &amp; Lanskap</option>
              <option value="vibe:Hidden Gem">Vibe: Hidden Gem</option>
            </optgroup>
            <optgroup label="Berdasarkan Waktu Terbaik">
              <option value="waktu:Pagi/Sunrise">Waktu: Pagi / Sunrise</option>
              <option value="waktu:Siang">Waktu: Siang Hari</option>
              <option value="waktu:Sunset">Waktu: Sore / Sunset</option>
              <option value="waktu:Malam">Waktu: Suasana Malam</option>
            </optgroup>
          </select>
        </label>

        <label class="filter-dock__field">
          <span class="filter-dock__label">Budget Tiket</span>
          <select v-model="selectedBudget" class="filter-dock__select">
            <option value="semua">Semua Rentang Harga</option>
            <option value="gratis">Gratis (Rp0)</option>
            <option value="hemat">Hemat (≤ Rp20.000)</option>
            <option value="menengah">Menengah (Rp21rb–50rb)</option>
            <option value="eksklusif">Eksklusif (&gt; Rp50.000)</option>
          </select>
        </label>

        <button type="submit" class="btn btn--primary filter-dock__cta">
          Jelajahi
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
