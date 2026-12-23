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
  Settings,
  Users,
  Sparkles,
  Store
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { useAuth } from '../composables/useAuth';
import { useWishlist } from '../composables/useWishlist';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import { formatRupiah, formatRupiahStrict, onImgError } from '../utils/format';
import TravelPassPrint from '../components/TravelPassPrint.vue';
import QrisPaymentPanel from '../components/QrisPaymentPanel.vue';
import PackagePlannerStudio from '../components/PackagePlannerStudio.vue';
import AccountSettingsModal from '../components/AccountSettingsModal.vue';

const route = useRoute();
const router = useRouter();
const { user, bookings, isAdmin, isMitra, refreshAuth, logout } = useAuth();
const { items: wishlistItems, removeWishlist } = useWishlist();
const { localizeBestTime, localizeDurationType, localizeTier, localizeRegion, localizeBooking, localizeBookingStatus } = useI18n();
const { showToast } = useToast();

const activeTab = ref('overview');
const accountModalOpen = ref(false);
const selectedBookingId = ref('');
const presetPaketId = ref('');
const presetDurasi = ref('semua');
const presetTier = ref('semua');
const paketList = ref([]);

const userInitials = computed(() => {
  const parts = String(user.value?.nama || 'Wisatawan')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'WS').slice(0, 2).toUpperCase();
});

const firstName = computed(() => {
  const first = String(user.value?.nama || 'Wisatawan').trim().split(/\s+/)[0];
  return first || 'Wisatawan';
});

const localizedBookings = computed(() => bookings.value.map((b) => localizeBooking(b)));

const featuredBooking = computed(() => {
  const active = localizedBookings.value.find((b) => b.status !== 'selesai');
  return active || localizedBookings.value[0] || null;
});

const featuredBookingPaket = computed(() => {
  if (!featuredBooking.value) return null;
  return paketList.value.find((p) => p.id === featuredBooking.value.paketId) || null;
});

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
  () => bookings.value.filter((b) => b.statusPembayaran === 'paid' && b.status !== 'selesai').length
);

const activeVouchersCount = computed(
  () => bookings.value.filter((b) => b.statusPembayaran === 'paid' && b.statusKupon !== 'terpakai').length
);

const curatedPaket = computed(() => paketList.value.slice(0, 3));

const topbarTitle = computed(() => {
  if (activeTab.value === 'packages') return 'Pilih & Pesan Paket Wisata';
  if (activeTab.value === 'passes') return 'Travel Pass & E-Kupon';
  if (activeTab.value === 'wishlist') return 'Destinasi Tersimpan';
  return '';
});

const topbarSubtitle = computed(() => {
  if (activeTab.value === 'packages') {
    return 'Semua paket merangkai beberapa destinasi searah lengkap dengan 1× voucher UMKM bebas pilih.';
  }
  if (activeTab.value === 'passes') {
    return 'Pilih reservasi di samping untuk menampilkan QR Code, rincian rute, atau cetak PDF.';
  }
  if (activeTab.value === 'wishlist') {
    return 'Daftar tempat wisata favorit yang sudah Anda tandai dari peta rute.';
  }
  return '';
});

function routePreview(pkt) {
  if (!pkt?.stops?.length) return '';
  return pkt.stops.map((s) => s.namaWisata.replace(/^Paket\s+/i, '')).join(' → ');
}

function openPackageChooser(opts = {}) {
  presetPaketId.value = opts.paketId || '';
  presetDurasi.value = opts.durasi || 'semua';
  presetTier.value = opts.tier || 'semua';
  activeTab.value = 'packages';
}

function openPass(bk) {
  if (bk?.bookingId) {
    selectedBookingId.value = bk.bookingId;
  }
  activeTab.value = 'passes';
}

function handlePortalBooked(newBooking) {
  if (newBooking?.bookingId) {
    selectedBookingId.value = newBooking.bookingId;
  }
}

function handlePaymentUpdated(updated) {
  if (!updated?.bookingId) return;
  const idx = bookings.value.findIndex((b) => b.bookingId === updated.bookingId);
  if (idx !== -1) {
    bookings.value.splice(idx, 1, updated);
  }
}

async function handlePaymentPaid(updated) {
  handlePaymentUpdated(updated);
  if (updated?.bookingId) {
    selectedBookingId.value = updated.bookingId;
  }
  await refreshAuth(true);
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
  router.push('/login');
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

async function loadPackages() {
  try {
    const res = await apiRequest('/api/paket');
    paketList.value = Array.isArray(res) ? res : [];
  } catch {
  }
}

watch(() => route.query, syncTabFromQuery);

onMounted(async () => {
  syncTabFromQuery();
  await Promise.all([refreshAuth(true), loadPackages()]);
  if (bookings.value.length > 0 && !selectedBookingId.value) {
    selectedBookingId.value = bookings.value[0].bookingId;
  }
});
</script>

<template>
  <div class="paspor-shell">
    <aside class="paspor-sidebar no-print">
      <div class="paspor-sidebar__brand">
        <div class="brand brand--static">
          <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
          <div class="brand__text">
            <span class="brand__name" style="color: #f8f6f1;">Texas Holdem Tour</span>
            <span class="brand__sub" style="color: #d7ae7a;">Paspor Wisatawan</span>
          </div>
        </div>
      </div>

      <div v-if="user" class="paspor-profile">
        <div class="paspor-profile__avatar mono">
          <img
            v-if="user.avatarUrl"
            :src="user.avatarUrl"
            :alt="user.nama"
            class="paspor-profile__avatar-img"
            referrerpolicy="no-referrer"
          />
          <template v-else>{{ userInitials }}</template>
        </div>
        <div class="paspor-profile__info">
          <div class="paspor-profile__name">{{ user.nama }}</div>
          <div class="paspor-profile__email">{{ user.email }}</div>
        </div>
        <button
          type="button"
          class="paspor-profile__gear"
          aria-label="Pengaturan Akun"
          title="Pengaturan Akun"
          @click="accountModalOpen = true"
        >
          <Settings :size="15" />
        </button>
      </div>

      <nav class="paspor-nav" aria-label="Menu Paspor Wisatawan">
        <button
          type="button"
          class="paspor-nav__item"
          :class="{ 'is-active': activeTab === 'overview' }"
          @click="activeTab = 'overview'"
        >
          <LayoutDashboard :size="17" />
          <span>Beranda Paspor</span>
        </button>

        <button
          type="button"
          class="paspor-nav__item"
          :class="{ 'is-active': activeTab === 'packages' }"
          @click="openPackageChooser()"
        >
          <Calendar :size="17" />
          <span>Pesan Paket</span>
          <span v-if="paketList.length > 0" class="paspor-nav__count mono">{{ paketList.length }}</span>
        </button>

        <button
          type="button"
          class="paspor-nav__item"
          :class="{ 'is-active': activeTab === 'passes' }"
          @click="activeTab = 'passes'"
        >
          <Ticket :size="17" />
          <span>Pass &amp; E-Kupon</span>
          <span v-if="bookings.length > 0" class="paspor-nav__count paspor-nav__count--amber mono">
            {{ bookings.length }}
          </span>
        </button>

        <button
          type="button"
          class="paspor-nav__item"
          :class="{ 'is-active': activeTab === 'wishlist' }"
          @click="activeTab = 'wishlist'"
        >
          <Bookmark :size="17" />
          <span>Simpanan</span>
          <span v-if="wishlistItems.length > 0" class="paspor-nav__count mono">{{ wishlistItems.length }}</span>
        </button>
      </nav>

      <div class="paspor-sidebar__group-label">Pintasan</div>
      <div class="paspor-nav">
        <RouterLink to="/beranda" class="paspor-nav__item">
          <Compass :size="17" />
          <span>Peta Rute</span>
        </RouterLink>
        <RouterLink v-if="isMitra" to="/mitra/dashboard" class="paspor-nav__item">
          <Store :size="17" />
          <span>Portal Mitra</span>
        </RouterLink>
        <RouterLink v-if="isAdmin" to="/admin" class="paspor-nav__item">
          <ExternalLink :size="17" />
          <span>Konsol Admin</span>
        </RouterLink>
      </div>

      <div class="paspor-sidebar__foot">
        <button type="button" class="paspor-logout-btn" @click="handleLogout">
          <LogOut :size="15" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </aside>

    <main class="paspor-main">
      <header v-if="activeTab !== 'overview'" class="paspor-topbar no-print">
        <div>
          <h1 class="paspor-topbar__title">{{ topbarTitle }}</h1>
          <p class="paspor-topbar__sub">{{ topbarSubtitle }}</p>
        </div>

        <button
          v-if="activeTab !== 'packages'"
          type="button"
          class="btn btn--primary btn--sm"
          @click="openPackageChooser()"
        >
          <Calendar :size="14" />
          <span>Pesan Paket Baru</span>
        </button>
      </header>

      <div v-if="activeTab === 'overview'" class="paspor-overview">
        <section class="paspor-hero">
          <img
            src="/assets/images/wisata-prambanan.jpg"
            alt="Panorama Yogyakarta"
            class="paspor-hero__bg"
            @error="onImgError($event, '/assets/images/hero-jogja.jpg')"
          />
          <div class="paspor-hero__scrim" aria-hidden="true"></div>
          <svg class="paspor-hero__arcs" viewBox="0 0 900 320" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path d="M-40 260 C180 180, 420 310, 680 190 C780 140, 860 110, 940 130" stroke="rgba(215,174,122,0.22)" stroke-width="1.2" />
            <circle cx="800" cy="70" r="130" stroke="rgba(215,174,122,0.14)" stroke-width="1" stroke-dasharray="4 7" />
          </svg>

          <div class="paspor-hero__inner">
            <div class="paspor-hero__top">
              <div>
                <p class="paspor-hero__kicker">Paspor Perjalanan · {{ user?.asal || 'Yogyakarta' }}</p>
                <h1 class="paspor-hero__title">Halo, {{ firstName }}.</h1>
                <p class="paspor-hero__sub">
                  Kelola tiket QR aktif, pantau voucher UMKM 1× pakai, atau pesan rute multi-wisata baru langsung dari sini.
                </p>
              </div>

              <div class="paspor-hero__actions">
                <button type="button" class="btn btn--primary" @click="openPackageChooser()">
                  <span>Pesan Paket Baru</span>
                  <ArrowRight :size="16" />
                </button>
                <button
                  v-if="featuredBooking"
                  type="button"
                  class="btn btn--ghost-light"
                  @click="openPass(featuredBooking)"
                >
                  <Printer v-if="featuredBooking.statusPembayaran === 'paid'" :size="15" />
                  <Ticket v-else :size="15" />
                  <span>{{ featuredBooking.statusPembayaran === 'paid' ? 'Buka QR Pass' : 'Bayar QRIS' }}</span>
                </button>
              </div>
            </div>

            <div class="paspor-metrics">
              <div class="paspor-metric">
                <strong class="mono">{{ activePassesCount }}</strong>
                <span>Pass aktif</span>
              </div>
              <span class="paspor-metric__sep" aria-hidden="true"></span>
              <div class="paspor-metric">
                <strong class="mono">{{ activeVouchersCount }}</strong>
                <span>Voucher siap pakai</span>
              </div>
              <span class="paspor-metric__sep" aria-hidden="true"></span>
              <div class="paspor-metric">
                <strong class="mono">{{ formatRupiahStrict(totalBookingValue) }}</strong>
                <span>Total reservasi</span>
              </div>
              <span class="paspor-metric__sep" aria-hidden="true"></span>
              <div class="paspor-metric">
                <strong class="mono">{{ wishlistItems.length }}</strong>
                <span>Destinasi disimpan</span>
              </div>
            </div>
          </div>
        </section>

        <section class="paspor-mid-grid">
          <div v-if="featuredBooking" class="paspor-ticket">
            <div class="paspor-ticket__main">
              <div class="paspor-ticket__head">
                <span class="paspor-ticket__code mono">
                  {{ featuredBooking.statusPembayaran === 'paid' && featuredBooking.kodeKupon ? featuredBooking.kodeKupon : `ID ${featuredBooking.bookingId}` }}
                </span>
                <div class="paspor-ticket__badges">
                  <template v-if="featuredBooking.statusPembayaran === 'paid'">
                    <span
                      class="badge"
                      :class="featuredBooking.statusKupon === 'terpakai' ? 'badge--closed' : 'badge--open'"
                    >
                      {{ featuredBooking.statusKupon === 'terpakai' ? 'Voucher terpakai' : 'Voucher aktif 1×' }}
                    </span>
                    <span class="badge badge--vibe">{{ localizeBookingStatus(featuredBooking.status) }}</span>
                  </template>
                  <span
                    v-else
                    class="badge"
                    :class="featuredBooking.statusPembayaran === 'expired' ? 'badge--closed' : 'badge--warn'"
                  >
                    {{ featuredBooking.statusPembayaran === 'expired' ? 'QR kedaluwarsa' : 'Menunggu bayar QRIS' }}
                  </span>
                </div>
              </div>

              <h2 class="paspor-ticket__title">{{ featuredBooking.namaPaket }}</h2>
              <p v-if="featuredBookingPaket" class="paspor-ticket__route">
                {{ routePreview(featuredBookingPaket) }}
              </p>

              <div class="paspor-ticket__meta mono">
                <span><Calendar :size="13" /> {{ featuredBooking.tanggalKunjungan }}</span>
                <span><Users :size="13" /> {{ featuredBooking.jumlahOrang }} orang</span>
                <span>{{ formatRupiahStrict(featuredBooking.totalEstimasi) }}</span>
              </div>
            </div>

            <div class="paspor-ticket__stub">
              <div class="paspor-ticket__seal">
                <span class="mono">{{ featuredBooking.statusPembayaran === 'paid' ? 'DIY' : 'QRIS' }}</span>
                <small>{{ featuredBooking.statusPembayaran === 'paid' ? 'PASS' : 'PAY' }}</small>
              </div>
              <button
                type="button"
                class="btn btn--sm btn--full"
                :class="featuredBooking.statusPembayaran === 'paid' ? 'btn--slate' : 'btn--teal'"
                @click="openPass(featuredBooking)"
              >
                <Printer v-if="featuredBooking.statusPembayaran === 'paid'" :size="14" />
                <Ticket v-else :size="14" />
                <span>{{ featuredBooking.statusPembayaran === 'paid' ? 'Cetak / QR' : 'Bayar QRIS' }}</span>
              </button>
              <button
                v-if="localizedBookings.length > 1"
                type="button"
                class="paspor-ticket__more"
                @click="activeTab = 'passes'"
              >
                Lihat semua {{ localizedBookings.length }} pass
              </button>
            </div>
          </div>

          <div v-else class="paspor-ticket paspor-ticket--empty">
            <div class="paspor-ticket__main">
              <div class="paspor-ticket__empty-icon">
                <Ticket :size="22" />
              </div>
              <h2 class="paspor-ticket__title">Belum ada Travel Pass aktif</h2>
              <p class="paspor-ticket__route">
                Pilih satu paket multi-wisata di bawah untuk langsung menerbitkan QR Travel Pass beserta 1× voucher UMKM bebas pilih.
              </p>
            </div>
            <div class="paspor-ticket__stub">
              <button type="button" class="btn btn--primary btn--sm btn--full" @click="openPackageChooser()">
                <span>Mulai Pesan</span>
                <ArrowRight :size="14" />
              </button>
            </div>
          </div>

          <aside class="paspor-side-panel">
            <template v-if="wishlistItems.length > 0">
              <div class="paspor-side-panel__head">
                <h3>Simpanan Anda</h3>
                <button type="button" class="paspor-text-link" @click="activeTab = 'wishlist'">
                  Lihat semua
                </button>
              </div>
              <div class="paspor-saved-list">
                <RouterLink
                  v-for="item in wishlistItems.slice(0, 3)"
                  :key="item.id"
                  :to="`/destinasi/${item.id}`"
                  class="paspor-saved-item"
                >
                  <img
                    :src="item.gambar"
                    :alt="item.nama"
                    class="paspor-saved-item__img"
                    @error="onImgError($event, '/assets/images/wisata-keraton.jpg')"
                  />
                  <div class="paspor-saved-item__body">
                    <strong>{{ item.nama }}</strong>
                    <span class="mono">{{ item.kabupaten }}</span>
                  </div>
                  <ArrowRight :size="14" class="paspor-saved-item__arrow" />
                </RouterLink>
              </div>
            </template>

            <template v-else>
              <div class="paspor-side-panel__head">
                <h3>Cara kerja perjalanan</h3>
              </div>
              <ol class="paspor-steps">
                <li>
                  <span class="paspor-steps__num mono">1</span>
                  <div>
                    <strong>Pilih rute multi-wisata</strong>
                    <span>Setiap paket mengunjungi 2–4 tempat searah.</span>
                  </div>
                </li>
                <li>
                  <span class="paspor-steps__num mono">2</span>
                  <div>
                    <strong>Terbitkan QR &amp; voucher</strong>
                    <span>Bayar via Xendit QRIS sebelum tiket terbit.</span>
                  </div>
                </li>
                <li>
                  <span class="paspor-steps__num mono">3</span>
                  <div>
                    <strong>Tukar 1× di UMKM mana pun</strong>
                    <span>Bebas pilih 1 gerai di sepanjang rute paket.</span>
                  </div>
                </li>
              </ol>
            </template>
          </aside>
        </section>

        <section class="paspor-curated">
          <div class="paspor-curated__head">
            <div>
              <h2 class="paspor-curated__title">Pilihan Paket Favorit</h2>
              <p class="paspor-curated__sub">
                Klik kartu mana pun untuk langsung melihat urutan pemberhentian, daftar UMKM, dan pesan.
              </p>
            </div>
            <button type="button" class="paspor-all-btn" @click="openPackageChooser()">
              <span>Semua {{ paketList.length || 14 }} paket</span>
              <ArrowRight :size="15" />
            </button>
          </div>

          <div v-if="curatedPaket.length === 0" class="paspor-curated__grid">
            <div v-for="n in 3" :key="n" class="skeleton-box" style="height: 280px; border-radius: 18px;"></div>
          </div>

          <div v-else class="paspor-curated__grid">
            <article
              v-for="pkt in curatedPaket"
              :key="pkt.id"
              class="paspor-pick-card"
              @click="openPackageChooser({ paketId: pkt.id })"
            >
              <div class="paspor-pick-card__media">
                <img
                  :src="pkt.gambar"
                  :alt="pkt.nama"
                  class="paspor-pick-card__img"
                  loading="lazy"
                  @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
                />
                <div class="paspor-pick-card__scrim"></div>
                <span class="paspor-pick-card__region">
                  <MapPin :size="11" />
                  {{ localizeRegion(pkt.kabupaten) }}
                </span>
                <span class="paspor-pick-card__dur mono">
                  <Clock :size="11" />
                  {{ localizeDurationType(pkt.durasiTipe) }}
                </span>
              </div>

              <div class="paspor-pick-card__body">
                <div class="paspor-pick-card__meta">
                  <span>{{ localizeTier(pkt.tierBudget) }}</span>
                  <span>· {{ (pkt.stops || []).length }} wisata · {{ pkt.totalUmkmRute || 0 }} UMKM</span>
                </div>
                <h3 class="paspor-pick-card__title">{{ pkt.nama }}</h3>
                <div class="paspor-pick-card__foot">
                  <div>
                    <strong class="mono">{{ formatRupiahStrict(pkt.harga) }}</strong>
                    <span class="paspor-pick-card__unit">/org</span>
                  </div>
                  <span class="paspor-pick-card__cta">
                    Pesan <ArrowRight :size="13" />
                  </span>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section v-if="localizedBookings.length > 1" class="paspor-history">
          <div class="paspor-curated__head">
            <h2 class="paspor-curated__title" style="font-size: 1.25rem;">Riwayat Reservasi Lainnya</h2>
            <button type="button" class="paspor-text-link" @click="activeTab = 'passes'">
              Kelola semua pass
            </button>
          </div>
          <div class="paspor-history__list">
            <div v-for="bk in localizedBookings.slice(1, 4)" :key="bk.bookingId" class="paspor-history__row">
              <div>
                <div class="paspor-history__top">
                  <strong
                    class="mono"
                    :style="{ color: bk.statusPembayaran === 'paid' ? 'var(--accent-terracotta)' : 'var(--status-warn)' }"
                  >
                    {{ bk.statusPembayaran === 'paid' && bk.kodeKupon ? bk.kodeKupon : `ID ${bk.bookingId}` }}
                  </strong>
                  <span
                    class="badge"
                    :class="
                      bk.statusPembayaran !== 'paid'
                        ? bk.statusPembayaran === 'expired'
                          ? 'badge--closed'
                          : 'badge--warn'
                        : bk.statusKupon === 'terpakai'
                          ? 'badge--closed'
                          : 'badge--open'
                    "
                  >
                    {{
                      bk.statusPembayaran !== 'paid'
                        ? bk.statusPembayaran === 'expired'
                          ? 'Kedaluwarsa'
                          : 'Menunggu bayar'
                        : bk.statusKupon === 'terpakai'
                          ? 'Terpakai'
                          : 'Aktif 1×'
                    }}
                  </span>
                </div>
                <div class="paspor-history__name">{{ bk.namaPaket }}</div>
                <div class="mono paspor-history__meta">
                  {{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} org · {{ formatRupiahStrict(bk.totalEstimasi) }}
                </div>
              </div>
              <button
                type="button"
                class="btn btn--sm"
                :class="bk.statusPembayaran === 'paid' ? 'btn--outline' : 'btn--teal'"
                @click="openPass(bk)"
              >
                <Printer v-if="bk.statusPembayaran === 'paid'" :size="14" />
                <Ticket v-else :size="14" />
                {{ bk.statusPembayaran === 'paid' ? 'Buka Pass' : 'Bayar QRIS' }}
              </button>
            </div>
          </div>
        </section>
      </div>

      <div v-else-if="activeTab === 'packages'" class="paspor-tab-body">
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

      <div v-else-if="activeTab === 'passes'" class="paspor-tab-body">
        <div v-if="localizedBookings.length === 0" class="form-card ws-empty">
          <Ticket :size="36" style="opacity: 0.4; margin-inline: auto;" />
          <h3>Belum Ada Travel Pass</h3>
          <p>Pilih paket wisata untuk menerbitkan Travel Pass dan e-kupon UMKM 1× pakai.</p>
          <button type="button" class="btn btn--primary" @click="openPackageChooser()">
            Pesan Paket Wisata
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
                <span class="mono" style="font-weight: 700; font-size: 0.86rem;">
                  {{ bk.statusPembayaran === 'paid' && bk.kodeKupon ? bk.kodeKupon : `ID ${bk.bookingId}` }}
                </span>
                <span
                  class="badge"
                  :class="
                    bk.statusPembayaran !== 'paid'
                      ? bk.statusPembayaran === 'expired'
                        ? 'badge--closed'
                        : 'badge--warn'
                      : bk.statusKupon === 'terpakai'
                        ? 'badge--closed'
                        : 'badge--open'
                  "
                >
                  {{
                    bk.statusPembayaran !== 'paid'
                      ? bk.statusPembayaran === 'expired'
                        ? 'Kedaluwarsa'
                        : 'Menunggu bayar'
                      : bk.statusKupon === 'terpakai'
                        ? 'Terpakai'
                        : 'Aktif 1×'
                  }}
                </span>
              </div>
              <div class="corridor-tab__name">{{ bk.namaPaket }}</div>
              <div class="corridor-tab__meta">
                {{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} org · {{ formatRupiahStrict(bk.totalEstimasi) }}
              </div>
            </button>
          </div>

          <div v-if="selectedBooking">
            <QrisPaymentPanel
              v-if="selectedBooking.statusPembayaran !== 'paid'"
              :booking="selectedBooking"
              @paid="handlePaymentPaid"
              @updated="handlePaymentUpdated"
              @close="activeTab = 'overview'"
            />
            <TravelPassPrint v-else :booking="selectedBooking" />
          </div>
        </div>
      </div>

      <div v-else class="paspor-tab-body">
        <div v-if="wishlistItems.length === 0" class="form-card ws-empty">
          <Sparkles :size="36" style="opacity: 0.4; margin-inline: auto;" />
          <h3>Belum ada destinasi tersimpan</h3>
          <p>Tandai tempat wisata favorit di Peta Rute untuk menyusun daftar kunjungan Anda.</p>
          <RouterLink to="/beranda" class="btn btn--primary">
            Jelajahi Peta Rute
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
                    aria-label="Hapus dari simpanan"
                    @click="removeWishlist(item.id)"
                  >
                    <Trash2 :size="14" />
                  </button>
                  <RouterLink :to="`/destinasi/${item.id}`" class="btn btn--primary btn--sm">
                    Detail
                  </RouterLink>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </main>

    <AccountSettingsModal v-model="accountModalOpen" />
  </div>
</template>
