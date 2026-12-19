<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Ticket,
  Bookmark,
  Compass,
  MapPin,
  Printer,
  LogOut,
  ExternalLink,
  Trash2,
  Calendar,
  LayoutDashboard,
  ArrowRight,
  Clock,
  Sparkles,
  Sun
} from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useWishlist } from '../composables/useWishlist';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import { formatRupiah, formatRupiahStrict, onImgError } from '../utils/format';
import TravelPassPrint from '../components/TravelPassPrint.vue';
import PackagePlannerStudio from '../components/PackagePlannerStudio.vue';

const route = useRoute();
const router = useRouter();
const { user, bookings, isAdmin, isMitra, refreshAuth, logout } = useAuth();
const { items: wishlistItems, removeWishlist } = useWishlist();
const { localizeBestTime, localizeBooking, localizeBookingStatus } = useI18n();
const { showToast } = useToast();

const activeTab = ref('overview'); // 'overview' | 'packages' | 'passes' | 'wishlist'
const selectedBookingId = ref('');
const presetPaketId = ref('');
const presetDurasi = ref('semua');
const presetTier = ref('semua');

const localizedBookings = computed(() => bookings.value.map((b) => localizeBooking(b)));

const selectedBooking = computed(
  () =>
    localizedBookings.value.find((b) => b.bookingId === selectedBookingId.value) ||
    localizedBookings.value[0] ||
    null
);

const totalBookingValue = computed(() =>
  bookings.value.reduce((acc, b) => acc + Number(b.totalEstimasi || 0), 0)
);

const activePassesCount = computed(
  () => bookings.value.filter((b) => b.status !== 'selesai').length
);

const topbarTitle = computed(() => {
  if (activeTab.value === 'packages') {
    return 'Pilih Paket Liburan Yogyakarta Anda';
  }
  if (activeTab.value === 'passes') {
    return 'Travel Pass & E-Kupon Anda';
  }
  if (activeTab.value === 'wishlist') {
    return 'Destinasi Tersimpan';
  }
  return `Selamat datang kembali, ${user.value?.nama || 'Wisatawan'}`;
});

const topbarSubtitle = computed(() => {
  if (activeTab.value === 'packages') {
    return 'Bandingkan paket setengah hari & 1 hari penuh, lihat peta koridor interaktif, simulasi budget rombongan, dan terbitkan Travel Pass langsung di sini.';
  }
  if (activeTab.value === 'passes') {
    return 'Tunjukkan QR Code atau cetak PDF saat berkunjung untuk klaim diskon UMKM langsung di lokasi.';
  }
  if (activeTab.value === 'wishlist') {
    return 'Destinasi pilihan yang Anda simpan dari peta dan direktori wisata.';
  }
  return 'Pilih paket liburan baru, pantau Travel Pass QR aktif, dan kelola destinasi tersimpan Anda dalam satu portal.';
});

function openPackageChooser(opts = {}) {
  presetPaketId.value = opts.paketId || '';
  presetDurasi.value = opts.durasi || 'semua';
  presetTier.value = opts.tier || 'semua';
  activeTab.value = 'packages';
}

function openPass(bk) {
  selectedBookingId.value = bk.bookingId;
  activeTab.value = 'passes';
}

function handlePortalBooked(newBooking) {
  if (newBooking?.bookingId) {
    selectedBookingId.value = newBooking.bookingId;
  }
}

function openPassFromBooking(newBooking) {
  if (newBooking?.bookingId) {
    selectedBookingId.value = newBooking.bookingId;
  }
  activeTab.value = 'passes';
}

async function handleLogout() {
  await logout();
  showToast('Anda telah keluar dari sesi.', 'info');
  router.push('/');
}

function syncTabFromQuery() {
  const tab = String(route.query.tab || '');
  if (['overview', 'packages', 'passes', 'wishlist'].includes(tab)) {
    activeTab.value = tab;
  }
  if (typeof route.query.paket === 'string' && route.query.paket) {
    presetPaketId.value = route.query.paket;
    activeTab.value = 'packages';
  }
}

watch(() => route.query, syncTabFromQuery);

onMounted(async () => {
  syncTabFromQuery();
  await refreshAuth(true);
  if (bookings.value.length > 0 && !selectedBookingId.value) {
    selectedBookingId.value = bookings.value[0].bookingId;
  }
});
</script>

<template>
  <div class="ws-shell ws-shell--traveler">
    <!-- Left Personal Travel Sidebar -->
    <aside class="ws-sidebar ws-sidebar--ivory no-print">
      <div class="ws-sidebar__head">
        <RouterLink to="/" class="brand">
          <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
          <div class="brand__text">
            <span class="brand__name">Texas Holdem Tour</span>
            <span class="brand__sub">{{ 'Portal Wisatawan' }}</span>
          </div>
        </RouterLink>
      </div>

      <div v-if="user" class="ws-user-card">
        <div class="ws-user-card__avatar">
          {{ user.nama?.slice(0, 2).toUpperCase() || 'WS' }}
        </div>
        <div style="min-width: 0;">
          <div class="ws-user-card__name">{{ user.nama }}</div>
          <div class="ws-user-card__meta">{{ user.email }}</div>
        </div>
      </div>

      <nav class="ws-nav" :aria-label="'Menu Portal Wisatawan'">
        <button
          type="button"
          class="ws-nav__item"
          :class="{ 'is-active': activeTab === 'overview' }"
          @click="activeTab = 'overview'"
        >
          <LayoutDashboard :size="17" />
          <span>{{ 'Ringkasan Trip' }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item"
          :class="{ 'is-active': activeTab === 'packages' }"
          @click="openPackageChooser()"
        >
          <Calendar :size="17" />
          <span>{{ 'Pilih Paket Liburan' }}</span>
          <span class="ws-nav__badge">8</span>
        </button>

        <button
          type="button"
          class="ws-nav__item"
          :class="{ 'is-active': activeTab === 'passes' }"
          @click="activeTab = 'passes'"
        >
          <Ticket :size="17" />
          <span>{{ 'Travel Pass & E-Kupon' }}</span>
          <span v-if="bookings.length > 0" class="ws-nav__badge">{{ bookings.length }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item"
          :class="{ 'is-active': activeTab === 'wishlist' }"
          @click="activeTab = 'wishlist'"
        >
          <Bookmark :size="17" />
          <span>{{ 'Destinasi Tersimpan' }}</span>
          <span v-if="wishlistItems.length > 0" class="ws-nav__badge">{{ wishlistItems.length }}</span>
        </button>
      </nav>

      <div class="ws-sidebar__section-label">{{ 'Jelajahi Atlas' }}</div>
      <div class="ws-nav">
        <RouterLink to="/beranda" class="ws-nav__item">
          <Compass :size="17" />
          <span>{{ 'Peta & Direktori' }}</span>
        </RouterLink>
        <RouterLink v-if="isMitra" to="/mitra/dashboard" class="ws-nav__item">
          <ExternalLink :size="17" />
          <span>{{ 'Buka Portal Mitra' }}</span>
        </RouterLink>
        <RouterLink v-if="isAdmin" to="/admin" class="ws-nav__item">
          <ExternalLink :size="17" />
          <span>{{ 'Buka Konsol Admin' }}</span>
        </RouterLink>
      </div>

      <div class="ws-sidebar__foot">
        <button type="button" class="btn btn--outline btn--sm" @click="handleLogout">
          <LogOut :size="15" />
          Keluar
        </button>
      </div>
    </aside>

    <!-- Main Traveler Workspace Canvas -->
    <section class="ws-main">
      <header class="ws-topbar no-print">
        <div>
          <h1 class="ws-topbar__title">{{ topbarTitle }}</h1>
          <p class="ws-topbar__sub">{{ topbarSubtitle }}</p>
        </div>

        <div class="ws-topbar__actions">
          <RouterLink to="/" class="btn btn--outline btn--sm">
            <ExternalLink :size="14" />
            {{ 'Beranda Publik' }}
          </RouterLink>
          <button
            v-if="activeTab !== 'packages'"
            type="button"
            class="btn btn--primary btn--sm"
            @click="openPackageChooser()"
          >
            <Calendar :size="14" />
            {{ 'Pilih Paket Liburan' }}
          </button>
        </div>
      </header>

      <!-- TAB 1: Overview + Quick Package Finder -->
      <div v-if="activeTab === 'overview'" class="ws-content">
        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Travel Pass Aktif' }}</div>
            <div class="stat-card__value">{{ activePassesCount }}</div>
            <div class="stat-card__sub">{{ 'siap digunakan di lokasi' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Total Reservasi' }}</div>
            <div class="stat-card__value">{{ bookings.length }}</div>
            <div class="stat-card__sub">{{ 'riwayat & mendatang' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Destinasi Tersimpan' }}</div>
            <div class="stat-card__value" style="color: var(--accent-teal);">{{ wishlistItems.length }}</div>
            <div class="stat-card__sub">{{ 'di daftar simpan Anda' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Nilai Rencana Trip' }}</div>
            <div class="stat-card__value" style="font-size: 1.65rem; color: var(--accent-terracotta);">
              {{ formatRupiahStrict(totalBookingValue) }}
            </div>
            <div class="stat-card__sub">{{ 'pembayaran di lokasi' }}</div>
          </div>
        </div>

        <!-- Clear Package Chooser Launcher inside Overview -->
        <div class="form-card portal-finder-card">
          <div class="ws-card-head" style="margin-bottom: 0.75rem;">
            <div>
              <h2>{{ 'Mulai Pilih Paket Liburan Anda' }}</h2>
              <p style="font-size: 0.88rem; color: var(--ink-secondary); margin-top: 0.25rem;">
                {{
                  'Pilih tipe perjalanan yang paling pas—bandingkan rute, kupon UMKM Ring-1, dan kalkulator budget langsung di dalam portal.'
                }}
              </p>
            </div>
            <button type="button" class="btn btn--primary btn--sm" @click="openPackageChooser()">
              {{ 'Bandingkan Semua 8 Paket' }}
              <ArrowRight :size="14" />
            </button>
          </div>

          <div class="portal-intent-grid">
            <button
              type="button"
              class="portal-intent-tile"
              @click="openPackageChooser({ durasi: 'half-day' })"
            >
              <div class="portal-intent-tile__icon">
                <Clock :size="18" />
              </div>
              <div>
                <div class="portal-intent-tile__title">
                  {{ 'Setengah Hari Ekspres (4–5 jam)' }}
                </div>
                <div class="portal-intent-tile__desc">
                  {{ 'Senja Breksi & Obelix atau Fajar Mangunan mulai Rp55rb/org' }}
                </div>
              </div>
              <ArrowRight :size="15" class="portal-intent-tile__arrow" />
            </button>

            <button
              type="button"
              class="portal-intent-tile"
              @click="openPackageChooser({ paketId: 'pkt-01', durasi: 'full-day' })"
            >
              <div class="portal-intent-tile__icon portal-intent-tile__icon--teal">
                <Sparkles :size="18" />
              </div>
              <div>
                <div class="portal-intent-tile__title">
                  {{ 'Budaya & Sejarah Mataram' }}
                </div>
                <div class="portal-intent-tile__desc">
                  {{ 'Keraton, Taman Sari, Candi Prambanan hingga Malioboro' }}
                </div>
              </div>
              <ArrowRight :size="15" class="portal-intent-tile__arrow" />
            </button>

            <button
              type="button"
              class="portal-intent-tile"
              @click="openPackageChooser({ paketId: 'pkt-04', durasi: 'full-day' })"
            >
              <div class="portal-intent-tile__icon">
                <Sun :size="18" />
              </div>
              <div>
                <div class="portal-intent-tile__title">
                  {{ 'Alam Merapi, Pinus & Pantai Selatan' }}
                </div>
                <div class="portal-intent-tile__desc">
                  {{ 'Merapi, Obelix Sea View, Goa Pindul & Perbukitan Menoreh' }}
                </div>
              </div>
              <ArrowRight :size="15" class="portal-intent-tile__arrow" />
            </button>
          </div>
        </div>

        <div class="ws-two-col">
          <!-- Recent Reservations Panel -->
          <div class="form-card">
            <div class="ws-card-head">
              <h2>{{ 'Perjalanan Terbaru Anda' }}</h2>
              <button type="button" class="btn btn--outline btn--sm" @click="activeTab = 'passes'">
                {{ 'Lihat Semua' }}
              </button>
            </div>

            <div v-if="localizedBookings.length === 0" class="ws-empty">
              <Ticket :size="32" style="opacity: 0.4; margin-inline: auto;" />
              <p>{{ 'Belum ada reservasi paket wisata.' }}</p>
              <button type="button" class="btn btn--primary btn--sm" @click="openPackageChooser()">
                {{ 'Pilih Paket Wisata' }}
              </button>
            </div>

            <div v-else class="ws-list">
              <div v-for="bk in localizedBookings.slice(0, 4)" :key="bk.bookingId" class="ws-booking-row">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                    <strong class="mono" style="color: var(--accent-terracotta);">{{ bk.kodeKupon }}</strong>
                    <span class="badge badge--teal">{{ localizeBookingStatus(bk.status) }}</span>
                  </div>
                  <div style="font-weight: 700; margin-top: 0.25rem;">{{ bk.namaPaket }}</div>
                  <div class="mono" style="font-size: 0.78rem; color: var(--ink-muted); margin-top: 0.2rem;">
                    {{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} {{ 'org' }} · {{ formatRupiahStrict(bk.totalEstimasi) }}
                  </div>
                </div>
                <button type="button" class="btn btn--slate btn--sm" @click="openPass(bk)">
                  <Printer :size="14" />
                  {{ 'Buka Pass' }}
                </button>
              </div>
            </div>
          </div>

          <!-- Saved Wishlist Preview -->
          <div class="form-card">
            <div class="ws-card-head">
              <h2>{{ 'Wishlist Destinasi' }}</h2>
              <button type="button" class="btn btn--outline btn--sm" @click="activeTab = 'wishlist'">
                {{ 'Kelola' }}
              </button>
            </div>

            <div v-if="wishlistItems.length === 0" class="ws-empty">
              <Bookmark :size="32" style="opacity: 0.4; margin-inline: auto;" />
              <p>{{ 'Belum ada destinasi yang disimpan.' }}</p>
              <RouterLink to="/beranda" class="btn btn--outline btn--sm">
                {{ 'Jelajahi Peta' }}
              </RouterLink>
            </div>

            <div v-else class="ws-list">
              <div v-for="item in wishlistItems.slice(0, 4)" :key="item.id" class="drawer-item">
                <img
                  :src="item.gambar"
                  :alt="item.nama"
                  class="drawer-item__img"
                  @error="onImgError($event, '/assets/images/wisata-keraton.jpg')"
                />
                <div style="min-width: 0;">
                  <div class="mono" style="font-size: 0.7rem; color: var(--accent-terracotta);">
                    {{ item.kabupaten }} · {{ localizeBestTime(item.jamTerbaik) }}
                  </div>
                  <RouterLink :to="`/destinasi/${item.id}`" style="font-weight: 700; font-size: 0.92rem; display: block;">
                    {{ item.nama }}
                  </RouterLink>
                  <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted);">
                    {{ formatRupiah(item.hargaTiket) }}
                  </div>
                </div>
                <RouterLink :to="`/destinasi/${item.id}`" class="btn btn--outline btn--sm" :aria-label="'Buka detail'">
                  <ArrowRight :size="14" />
                </RouterLink>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: Clear In-Portal Holiday Package Selector & Budget Studio -->
      <div v-else-if="activeTab === 'packages'" class="ws-content">
        <PackagePlannerStudio
          :portal-mode="true"
          :initial-paket-id="presetPaketId"
          :initial-durasi="presetDurasi"
          :initial-tier="presetTier"
          :show-guides-directory="false"
          @booked="handlePortalBooked"
          @open-passes="openPassFromBooking"
        />
      </div>

      <!-- TAB 3: Travel Passes & E-Coupons -->
      <div v-else-if="activeTab === 'passes'" class="ws-content">
        <div v-if="localizedBookings.length === 0" class="form-card ws-empty">
          <Ticket :size="36" style="opacity: 0.4; margin-inline: auto;" />
          <h3>{{ 'Belum Ada Travel Pass' }}</h3>
          <p>{{ 'Pilih paket wisata untuk menerbitkan Travel Pass dan E-Kupon UMKM.' }}</p>
          <button type="button" class="btn btn--primary" @click="openPackageChooser()">
            {{ 'Pilih Paket Wisata' }}
          </button>
        </div>

        <div v-else class="ws-passes-layout">
          <div class="ws-list no-print">
            <button
              v-for="bk in localizedBookings"
              :key="bk.bookingId"
              type="button"
              class="corridor-tab"
              :class="{ 'is-active': selectedBooking?.bookingId === bk.bookingId }"
              @click="selectedBookingId = bk.bookingId"
            >
              <div class="corridor-tab__top">
                <span class="mono" style="font-weight: 700; font-size: 0.86rem;">{{ bk.kodeKupon }}</span>
                <span class="badge badge--teal">{{ localizeBookingStatus(bk.status) }}</span>
              </div>
              <div class="corridor-tab__name">{{ bk.namaPaket }}</div>
              <div class="corridor-tab__meta">
                {{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} {{ 'org' }} · {{ formatRupiahStrict(bk.totalEstimasi) }}
              </div>
            </button>
          </div>

          <div v-if="selectedBooking">
            <TravelPassPrint :booking="selectedBooking" />
          </div>
        </div>
      </div>

      <!-- TAB 4: Saved Wishlist -->
      <div v-else class="ws-content">
        <div v-if="wishlistItems.length === 0" class="form-card ws-empty">
          <MapPin :size="36" style="opacity: 0.4; margin-inline: auto;" />
          <h3>{{ 'Daftar Simpan Masih Kosong' }}</h3>
          <p>{{ 'Tandai destinasi favorit dari katalog peta untuk merencanakan kunjungan.' }}</p>
          <RouterLink to="/beranda" class="btn btn--primary">
            {{ 'Jelajahi Destinasi' }}
          </RouterLink>
        </div>

        <div v-else class="grid-3">
          <article v-for="item in wishlistItems" :key="item.id" class="dest-card">
            <div class="dest-card__media">
              <RouterLink :to="`/destinasi/${item.id}`">
                <img
                  :src="item.gambar"
                  :alt="item.nama"
                  class="dest-card__img"
                  @error="onImgError($event, '/assets/images/wisata-keraton.jpg')"
                />
              </RouterLink>
            </div>
            <div class="dest-card__body">
              <div class="dest-card__meta-row">
                <span>{{ item.kabupaten }}</span>
                <span class="mono">{{ localizeBestTime(item.jamTerbaik) }}</span>
              </div>
              <h3 class="dest-card__title">
                <RouterLink :to="`/destinasi/${item.id}`">{{ item.nama }}</RouterLink>
              </h3>
              <div class="dest-card__footer">
                <div class="dest-card__price">{{ formatRupiah(item.hargaTiket) }}</div>
                <div style="display: flex; gap: 0.45rem;">
                  <button
                    type="button"
                    class="btn btn--outline btn--sm"
                    :aria-label="'Hapus dari wishlist'"
                    @click="removeWishlist(item.id)"
                  >
                    <Trash2 :size="14" />
                  </button>
                  <RouterLink :to="`/destinasi/${item.id}`" class="btn btn--primary btn--sm">
                    {{ 'Detail' }}
                  </RouterLink>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  </div>
</template>
