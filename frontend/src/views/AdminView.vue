<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  LayoutDashboard,
  Store,
  Ticket,
  Search,
  LogOut,
  Globe,
  ExternalLink
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { useAuth } from '../composables/useAuth';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import { formatRupiahStrict } from '../utils/format';

const router = useRouter();
const { user, isAdmin, refreshAuth, logout } = useAuth();
const { locale, toggleLocale, isEn, localizeUmkmCategory, localizeBookingStatus } = useI18n();
const { showToast } = useToast();

const activeSection = ref('overview'); // 'overview' | 'umkm' | 'bookings'
const overview = ref(null);
const loading = ref(true);
const errorMsg = ref('');
const umkmFilter = ref('all'); // 'all' | 'pending' | 'verified'
const umkmSearch = ref('');
const bookingFilter = ref('all'); // 'all' | 'pending' | 'confirmed' | 'selesai'
const bookingSearch = ref('');

const filteredUmkm = computed(() => {
  const list = overview.value?.umkm || [];
  const q = umkmSearch.value.trim().toLowerCase();
  return list.filter((u) => {
    if (umkmFilter.value !== 'all' && u.status !== umkmFilter.value) return false;
    if (q) {
      const hay = `${u.id} ${u.nama} ${u.kabupaten} ${u.menuAndalan} ${u.kodePromo}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const filteredBookings = computed(() => {
  const list = overview.value?.bookings || [];
  const q = bookingSearch.value.trim().toLowerCase();
  return list.filter((bk) => {
    if (bookingFilter.value !== 'all' && bk.status !== bookingFilter.value) return false;
    if (q) {
      const hay = `${bk.bookingId} ${bk.kodeKupon} ${bk.namaPemesan} ${bk.namaPaket} ${bk.kabupaten}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const pendingUmkmList = computed(() => (overview.value?.umkm || []).filter((u) => u.status === 'pending'));

async function loadOverview() {
  loading.value = true;
  errorMsg.value = '';
  try {
    await refreshAuth(true);
    if (!isAdmin.value) {
      overview.value = null;
      return;
    }
    overview.value = await apiRequest('/api/admin/overview');
  } catch (err) {
    errorMsg.value = err.message || 'Gagal memuat konsol operasional.';
  } finally {
    loading.value = false;
  }
}

async function setUmkmStatus(u, nextStatus) {
  try {
    await apiRequest(`/api/admin/umkm/${encodeURIComponent(u.id)}/status`, {
      method: 'PATCH',
      body: { status: nextStatus }
    });
    const labelMap = isEn.value
      ? { verified: 'approved & published', pending: 'moved to pending review', rejected: 'rejected' }
      : { verified: 'disetujui & ditayangkan', pending: 'ditandai menunggu tinjauan', rejected: 'ditolak' };
    showToast(`Gerai "${u.nama}" ${labelMap[nextStatus] || nextStatus}.`);
    await loadOverview();
  } catch (err) {
    showToast(err.message || 'Gagal memperbarui status.', 'error');
  }
}

async function changeBookingStatus(bk, nextStatus) {
  try {
    await apiRequest(`/api/admin/bookings/${encodeURIComponent(bk.bookingId)}/status`, {
      method: 'PATCH',
      body: { status: nextStatus }
    });
    showToast(
      isEn.value
        ? `Reservation ${bk.bookingId} changed to ${nextStatus}.`
        : `Status reservasi ${bk.bookingId} diubah ke ${nextStatus}.`
    );
    await loadOverview();
  } catch (err) {
    showToast(err.message || 'Gagal mengubah status.', 'error');
  }
}

async function handleLogout() {
  await logout();
  showToast(isEn.value ? 'Signed out.' : 'Anda telah keluar dari sesi.', 'info');
  router.push('/');
}

onMounted(loadOverview);
</script>

<template>
  <div class="ws-shell ws-shell--admin">
    <!-- Left Dark Obsidian Operations Sidebar -->
    <aside class="ws-sidebar ws-sidebar--slate no-print">
      <div class="ws-sidebar__head">
        <RouterLink to="/" class="brand">
          <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
          <div class="brand__text">
            <span class="brand__name" style="color: #ffffff;">Texas Holdem Tour</span>
            <span class="brand__sub" style="color: #f6cfa9;">
              {{ isEn ? 'Admin Operations' : 'Konsol Pengelola' }}
            </span>
          </div>
        </RouterLink>
      </div>

      <div v-if="user" class="ws-user-card ws-user-card--dark">
        <div class="ws-user-card__avatar ws-user-card__avatar--amber">
          <ShieldCheck :size="18" />
        </div>
        <div style="min-width: 0;">
          <div class="ws-user-card__name" style="color: #ffffff;">{{ user.nama }}</div>
          <div class="ws-user-card__meta" style="color: rgba(248,246,241,0.72);">{{ user.email }}</div>
        </div>
      </div>

      <nav class="ws-nav" aria-label="Menu Admin">
        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeSection === 'overview' }"
          @click="activeSection = 'overview'"
        >
          <LayoutDashboard :size="17" />
          <span>{{ isEn ? 'Ecosystem Overview' : 'Ringkasan Ekosistem' }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeSection === 'umkm' }"
          @click="activeSection = 'umkm'"
        >
          <Store :size="17" />
          <span>{{ isEn ? 'UMKM Moderation' : 'Moderasi Mitra UMKM' }}</span>
          <span v-if="overview?.stats?.pendingUmkm > 0" class="ws-nav__badge ws-nav__badge--warn">
            {{ overview.stats.pendingUmkm }}
          </span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeSection === 'bookings' }"
          @click="activeSection = 'bookings'"
        >
          <Ticket :size="17" />
          <span>{{ isEn ? 'Reservations & Passes' : 'Reservasi & E-Kupon' }}</span>
          <span v-if="overview?.stats?.totalBookings" class="ws-nav__badge">
            {{ overview.stats.totalBookings }}
          </span>
        </button>
      </nav>

      <div class="ws-sidebar__section-label ws-sidebar__section-label--dark">
        {{ isEn ? 'Shortcuts' : 'Pintasan' }}
      </div>
      <div class="ws-nav">
        <RouterLink to="/" class="ws-nav__item ws-nav__item--dark">
          <ExternalLink :size="17" />
          <span>{{ isEn ? 'View Public Atlas' : 'Lihat Situs Publik' }}</span>
        </RouterLink>
      </div>

      <div class="ws-sidebar__foot">
        <button type="button" class="nav-lang-btn nav-lang-btn--light" @click="toggleLocale">
          <Globe :size="14" />
          <span>{{ locale.toUpperCase() }}</span>
        </button>
        <button type="button" class="btn btn--ghost-light btn--sm" @click="handleLogout">
          <LogOut :size="15" />
          {{ isEn ? 'Sign Out' : 'Keluar' }}
        </button>
      </div>
    </aside>

    <!-- Main Admin Console Canvas -->
    <section class="ws-main">
      <header class="ws-topbar no-print">
        <div>
          <h1 class="ws-topbar__title">
            {{
              activeSection === 'overview'
                ? isEn ? 'Operations Command Center' : 'Pusat Operasional & Moderasi'
                : activeSection === 'umkm'
                  ? isEn ? 'UMKM Partner Verification' : 'Moderasi & Verifikasi Mitra UMKM'
                  : isEn ? 'Reservations & Travel Pass Queue' : 'Manajemen Reservasi & E-Kupon'
            }}
          </h1>
          <p class="ws-topbar__sub">
            {{
              isEn
                ? 'Review merchant submissions, oversee corridor reservations, and monitor coverage across 5 DIY regencies.'
                : 'Tinjau pendaftar mitra UMKM, pantau reservasi koridor, dan jaga kualitas sebaran destinasi 5 kabupaten.'
            }}
          </p>
        </div>

        <div class="ws-topbar__actions">
          <button v-if="isAdmin" type="button" class="btn btn--outline btn--sm" @click="loadOverview">
            <RefreshCw :size="14" />
            {{ isEn ? 'Refresh Data' : 'Muat Ulang Data' }}
          </button>
        </div>
      </header>

      <div class="ws-content">
        <div v-if="loading" class="stat-grid">
          <div v-for="n in 4" :key="n" class="stat-card skeleton-box" style="height: 112px;"></div>
        </div>

        <div v-else-if="!isAdmin" class="form-card" style="max-width: 560px;">
          <h2>{{ isEn ? 'Restricted Admin Access' : 'Akses Terbatas Khusus Pengelola' }}</h2>
          <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
            {{ isEn ? 'Sign in with an Admin account to access moderation tools.' : 'Silakan masuk menggunakan akun Admin untuk mengelola verifikasi mitra dan reservasi.' }}
          </p>
          <RouterLink to="/login" class="btn btn--primary" style="margin-top: 1.25rem;">
            {{ isEn ? 'Sign In as Admin' : 'Masuk Akun Admin' }}
          </RouterLink>
        </div>

        <template v-else-if="overview">
          <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>

          <!-- KPI Cards (Always visible at top or in overview) -->
          <div class="stat-grid">
            <div class="stat-card">
              <div class="stat-card__label">{{ isEn ? 'DIY Destinations' : 'Destinasi 5 DIY' }}</div>
              <div class="stat-card__value">{{ overview.stats.totalWisata }}</div>
              <div class="stat-card__sub">{{ overview.stats.totalPaket }} {{ isEn ? 'curated packages' : 'paket wisata aktif' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-card__label">{{ isEn ? 'Verified UMKM' : 'UMKM Terverifikasi' }}</div>
              <div class="stat-card__value" style="color: var(--accent-teal);">{{ overview.stats.verifiedUmkm }}</div>
              <div class="stat-card__sub">{{ isEn ? 'of' : 'dari' }} {{ overview.stats.totalUmkm }} {{ isEn ? 'total outlets' : 'total gerai' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-card__label">{{ isEn ? 'Pending Moderation' : 'Menunggu Verifikasi' }}</div>
              <div class="stat-card__value" style="color: var(--accent-terracotta);">{{ overview.stats.pendingUmkm }}</div>
              <div class="stat-card__sub">{{ isEn ? 'requires review' : 'perlu tinjauan admin' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-card__label">{{ isEn ? 'Active Reservations' : 'Total Reservasi' }}</div>
              <div class="stat-card__value">{{ overview.stats.totalBookings }}</div>
              <div class="stat-card__sub">{{ isEn ? 'Travel Passes issued' : 'E-Kupon terbit aktif' }}</div>
            </div>
          </div>

          <!-- OVERVIEW SECTION -->
          <template v-if="activeSection === 'overview'">
            <div v-if="overview.stats.byKabupaten" class="form-card" style="padding: 1.25rem 1.5rem;">
              <h2 style="font-size: 1.15rem; margin-bottom: 0.85rem;">
                {{ isEn ? 'Destination Coverage Across 5 Regencies' : 'Sebaran Destinasi per Kabupaten/Kota' }}
              </h2>
              <div class="chip-bar" style="margin-top: 0;">
                <span v-for="(cnt, kab) in overview.stats.byKabupaten" :key="kab" class="badge badge--vibe mono">
                  {{ kab }}: {{ cnt }} {{ isEn ? 'places' : 'destinasi' }}
                </span>
              </div>
            </div>

            <div class="ws-two-col">
              <div class="form-card">
                <div class="ws-card-head">
                  <h2>{{ isEn ? 'Pending UMKM Queue' : 'Antrean Verifikasi UMKM' }}</h2>
                  <button type="button" class="btn btn--outline btn--sm" @click="activeSection = 'umkm'; umkmFilter = 'pending'">
                    {{ isEn ? 'Open All' : 'Kelola Semua' }}
                  </button>
                </div>
                <div v-if="pendingUmkmList.length === 0" class="ws-empty">
                  <CheckCircle2 :size="30" style="color: var(--accent-teal); margin-inline: auto;" />
                  <p>{{ isEn ? 'All merchant outlets are verified!' : 'Semua gerai mitra sudah terverifikasi.' }}</p>
                </div>
                <div v-else class="ws-list">
                  <div v-for="u in pendingUmkmList" :key="u.id" class="ws-booking-row">
                    <div>
                      <strong>{{ u.nama }}</strong>
                      <div style="font-size: 0.8rem; color: var(--ink-muted);">{{ u.kabupaten }} · {{ localizeUmkmCategory(u.kategori) }}</div>
                    </div>
                    <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
                      <button type="button" class="btn btn--teal btn--sm" @click="setUmkmStatus(u, 'verified')">
                        <CheckCircle2 :size="14" />
                        {{ isEn ? 'Approve' : 'Setujui' }}
                      </button>
                      <button type="button" class="btn btn--outline btn--sm" @click="setUmkmStatus(u, 'rejected')">
                        <XCircle :size="14" />
                        {{ isEn ? 'Reject' : 'Tolak' }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-card">
                <div class="ws-card-head">
                  <h2>{{ isEn ? 'Latest Reservations' : 'Reservasi Terbaru' }}</h2>
                  <button type="button" class="btn btn--outline btn--sm" @click="activeSection = 'bookings'">
                    {{ isEn ? 'Open Table' : 'Lihat Tabel' }}
                  </button>
                </div>
                <div class="ws-list">
                  <div v-for="bk in overview.bookings.slice(0, 4)" :key="bk.bookingId" class="ws-booking-row">
                    <div>
                      <strong class="mono" style="color: var(--accent-terracotta);">{{ bk.kodeKupon }}</strong>
                      <div style="font-weight: 600;">{{ bk.namaPemesan }} · {{ bk.namaPaket }}</div>
                      <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted);">
                        {{ bk.tanggalKunjungan }} · {{ formatRupiahStrict(bk.totalEstimasi) }}
                      </div>
                    </div>
                    <span class="badge badge--teal">{{ localizeBookingStatus(bk.status) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- UMKM MODERATION SECTION -->
          <div v-if="activeSection === 'umkm'" style="display: grid; gap: 1rem;">
            <div class="ws-toolbar">
              <div style="position: relative; flex: 1; min-width: 220px;">
                <Search :size="16" style="position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--ink-muted);" />
                <input
                  v-model="umkmSearch"
                  type="search"
                  class="field__input"
                  style="padding-left: 2.4rem;"
                  :placeholder="isEn ? 'Search outlet name, regency, or promo...' : 'Cari nama gerai, kabupaten, atau kode promo...'"
                />
              </div>

              <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                <button
                  v-for="tab in [
                    { id: 'all', label: isEn ? 'All' : 'Semua' },
                    { id: 'pending', label: `Pending (${overview.stats.pendingUmkm || 0})` },
                    { id: 'verified', label: `Verified (${overview.stats.verifiedUmkm || 0})` },
                    { id: 'rejected', label: `${isEn ? 'Rejected' : 'Ditolak'} (${overview.stats.rejectedUmkm || 0})` }
                  ]"
                  :key="tab.id"
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': umkmFilter === tab.id }"
                  @click="umkmFilter = tab.id"
                >
                  {{ tab.label }}
                </button>
              </div>
            </div>

            <div class="table-wrap">
              <table class="editorial-table">
                <thead>
                  <tr>
                    <th>{{ isEn ? 'Code' : 'Kode' }}</th>
                    <th>{{ isEn ? 'Outlet & Signature' : 'Nama Usaha & Menu' }}</th>
                    <th>{{ isEn ? 'Regency' : 'Kabupaten' }}</th>
                    <th>{{ isEn ? 'Category' : 'Kategori' }}</th>
                    <th>Promo</th>
                    <th>Status</th>
                    <th>{{ isEn ? 'Action' : 'Aksi' }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="filteredUmkm.length === 0">
                    <td colspan="7" style="text-align: center; padding: 2rem; color: var(--ink-muted);">
                      {{ isEn ? 'No outlets match your search.' : 'Tidak ada gerai yang cocok dengan pencarian.' }}
                    </td>
                  </tr>
                  <tr v-for="u in filteredUmkm" :key="u.id">
                    <td class="mono">{{ u.id }}</td>
                    <td>
                      <strong>{{ u.nama }}</strong>
                      <div style="font-size: 0.78rem; color: var(--ink-muted);">{{ u.menuAndalan }}</div>
                    </td>
                    <td>{{ u.kabupaten }}</td>
                    <td>{{ localizeUmkmCategory(u.kategori) }}</td>
                    <td class="mono">{{ u.kodePromo }} ({{ u.diskonKupon }})</td>
                    <td>
                      <span
                        class="badge"
                        :class="
                          u.status === 'verified'
                            ? 'badge--open'
                            : u.status === 'rejected'
                              ? 'badge--closed'
                              : 'badge--warn'
                        "
                      >
                        {{
                          u.status === 'verified'
                            ? isEn ? 'Approved' : 'Disetujui'
                            : u.status === 'rejected'
                              ? isEn ? 'Rejected' : 'Ditolak'
                              : isEn ? 'Pending' : 'Menunggu'
                        }}
                      </span>
                    </td>
                    <td>
                      <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
                        <button
                          v-if="u.status !== 'verified'"
                          type="button"
                          class="btn btn--teal btn--sm"
                          @click="setUmkmStatus(u, 'verified')"
                        >
                          <CheckCircle2 :size="14" />
                          {{ isEn ? 'Approve' : 'Setujui' }}
                        </button>
                        <button
                          v-if="u.status === 'pending'"
                          type="button"
                          class="btn btn--outline btn--sm"
                          @click="setUmkmStatus(u, 'rejected')"
                        >
                          <XCircle :size="14" />
                          {{ isEn ? 'Reject' : 'Tolak' }}
                        </button>
                        <button
                          v-if="u.status === 'verified'"
                          type="button"
                          class="btn btn--outline btn--sm"
                          @click="setUmkmStatus(u, 'pending')"
                        >
                          <Clock :size="14" />
                          {{ isEn ? 'Hold' : 'Tahan' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- BOOKINGS SECTION -->
          <div v-if="activeSection === 'bookings'" style="display: grid; gap: 1rem;">
            <div class="ws-toolbar">
              <div style="position: relative; flex: 1; min-width: 220px;">
                <Search :size="16" style="position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--ink-muted);" />
                <input
                  v-model="bookingSearch"
                  type="search"
                  class="field__input"
                  style="padding-left: 2.4rem;"
                  :placeholder="isEn ? 'Search coupon, guest name, or package...' : 'Cari kode kupon, pemesan, atau paket...'"
                />
              </div>

              <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                <button
                  v-for="st in ['all', 'pending', 'confirmed', 'selesai']"
                  :key="st"
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': bookingFilter === st }"
                  @click="bookingFilter = st"
                >
                  {{ st === 'all' ? (isEn ? 'All' : 'Semua') : localizeBookingStatus(st) }}
                </button>
              </div>
            </div>

            <div class="table-wrap">
              <table class="editorial-table">
                <thead>
                  <tr>
                    <th>{{ isEn ? 'Booking / Coupon' : 'Booking / Kupon' }}</th>
                    <th>{{ isEn ? 'Guest' : 'Pemesan' }}</th>
                    <th>{{ isEn ? 'Package' : 'Paket Wisata' }}</th>
                    <th>{{ isEn ? 'Date & Group' : 'Tanggal & Pax' }}</th>
                    <th>{{ isEn ? 'Total' : 'Total Paket' }}</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="filteredBookings.length === 0">
                    <td colspan="6" style="text-align: center; padding: 2rem; color: var(--ink-muted);">
                      {{ isEn ? 'No matching reservations.' : 'Belum ada reservasi yang cocok.' }}
                    </td>
                  </tr>
                  <tr v-for="bk in filteredBookings" :key="bk.bookingId">
                    <td>
                      <div class="mono" style="font-weight: 700;">{{ bk.bookingId }}</div>
                      <div class="mono" style="font-size: 0.76rem; color: var(--accent-terracotta);">{{ bk.kodeKupon }}</div>
                    </td>
                    <td>
                      <strong>{{ bk.namaPemesan }}</strong>
                      <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted);">{{ bk.noWa }}</div>
                    </td>
                    <td>
                      <div>{{ bk.namaPaket }}</div>
                      <div style="font-size: 0.76rem; color: var(--ink-muted);">
                        {{ bk.koridor || bk.wisataUtama }}
                        <span v-if="bk.includeGuide && bk.guide"> · Guide: {{ bk.guide.nama }}</span>
                      </div>
                    </td>
                    <td class="mono">{{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} {{ isEn ? 'pax' : 'org' }}</td>
                    <td class="mono">{{ formatRupiahStrict(bk.totalEstimasi) }}</td>
                    <td>
                      <select
                        :value="bk.status"
                        class="field__select"
                        style="padding: 0.35rem 0.65rem; min-width: 120px;"
                        @change="changeBookingStatus(bk, $event.target.value)"
                      >
                        <option value="pending">{{ localizeBookingStatus('pending') }}</option>
                        <option value="confirmed">{{ localizeBookingStatus('confirmed') }}</option>
                        <option value="selesai">{{ localizeBookingStatus('selesai') }}</option>
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>
