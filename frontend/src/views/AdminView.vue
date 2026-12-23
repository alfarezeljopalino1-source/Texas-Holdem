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
  ExternalLink,
  Users,
  Trash2,
  Settings
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { useAuth } from '../composables/useAuth';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import { formatRupiahStrict } from '../utils/format';
import AccountSettingsModal from '../components/AccountSettingsModal.vue';

const router = useRouter();
const { user, isAdmin, refreshAuth, logout } = useAuth();
const { localizeUmkmCategory, localizeBookingStatus } = useI18n();
const { showToast } = useToast();

const activeSection = ref('overview');
const overview = ref(null);
const usersList = ref([]);
const loading = ref(true);
const errorMsg = ref('');
const umkmFilter = ref('all');
const umkmSearch = ref('');
const bookingFilter = ref('all');
const bookingSearch = ref('');
const userRoleFilter = ref('all');
const userSearch = ref('');
const accountModalOpen = ref(false);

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
      const hay = `${bk.bookingId} ${bk.kodeKupon || ''} ${bk.namaPemesan} ${bk.namaPaket} ${bk.kabupaten}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const pendingUmkmList = computed(() => (overview.value?.umkm || []).filter((u) => u.status === 'pending'));

const filteredUsers = computed(() => {
  const q = userSearch.value.trim().toLowerCase();
  return usersList.value.filter((acc) => {
    if (userRoleFilter.value !== 'all' && acc.role !== userRoleFilter.value) return false;
    if (q) {
      const hay = `${acc.nama} ${acc.email} ${acc.noWa} ${acc.asal} ${acc.role}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

function formatShortDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function loadOverview() {
  loading.value = true;
  errorMsg.value = '';
  try {
    await refreshAuth(true);
    if (!isAdmin.value) {
      overview.value = null;
      usersList.value = [];
      return;
    }
    const [ov, us] = await Promise.all([
      apiRequest('/api/admin/overview'),
      apiRequest('/api/admin/users')
    ]);
    overview.value = ov;
    usersList.value = Array.isArray(us) ? us : [];
  } catch (err) {
    errorMsg.value = err.message || 'Gagal memuat konsol operasional.';
  } finally {
    loading.value = false;
  }
}

async function changeUserRole(acc, nextRole) {
  try {
    await apiRequest(`/api/admin/users/${encodeURIComponent(acc.id)}/role`, {
      method: 'PATCH',
      body: { role: nextRole }
    });
    showToast(`Peran akun "${acc.nama}" diubah menjadi ${nextRole}.`);
    await loadOverview();
  } catch (err) {
    showToast(err.message || 'Gagal mengubah peran akun.', 'error');
    await loadOverview();
  }
}

async function removeUser(acc) {
  if (!window.confirm(`Hapus akun "${acc.nama}" (${acc.email})? Riwayat gerai & reservasi tetap tersimpan.`)) {
    return;
  }
  try {
    await apiRequest(`/api/admin/users/${encodeURIComponent(acc.id)}`, {
      method: 'DELETE'
    });
    showToast(`Akun "${acc.nama}" berhasil dihapus.`);
    await loadOverview();
  } catch (err) {
    showToast(err.message || 'Gagal menghapus akun.', 'error');
  }
}

async function setUmkmStatus(u, nextStatus) {
  try {
    await apiRequest(`/api/admin/umkm/${encodeURIComponent(u.id)}/status`, {
      method: 'PATCH',
      body: { status: nextStatus }
    });
    const labelMap = {
      verified: 'disetujui & ditayangkan',
      pending: 'ditandai menunggu tinjauan',
      rejected: 'ditolak'
    };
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
      `Status reservasi ${bk.bookingId} diubah ke ${nextStatus}.`
    );
    await loadOverview();
  } catch (err) {
    showToast(err.message || 'Gagal mengubah status.', 'error');
  }
}

async function handleLogout() {
  await logout();
  showToast('Anda telah keluar dari sesi.', 'info');
  router.push('/');
}

onMounted(loadOverview);
</script>

<template>
  <div class="ws-shell ws-shell--admin">
    <aside class="ws-sidebar ws-sidebar--slate no-print">
      <div class="ws-sidebar__head">
        <div class="brand brand--static">
          <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
          <div class="brand__text">
            <span class="brand__name" style="color: #ffffff;">Texas Holdem Tour</span>
            <span class="brand__sub" style="color: #f6cfa9;">
              {{ 'Konsol Pengelola' }}
            </span>
          </div>
        </div>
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
          <span>{{ 'Ringkasan Ekosistem' }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeSection === 'umkm' }"
          @click="activeSection = 'umkm'"
        >
          <Store :size="17" />
          <span>{{ 'Moderasi Mitra UMKM' }}</span>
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
          <span>Reservasi &amp; E-Kupon</span>
          <span v-if="overview?.stats?.totalBookings" class="ws-nav__badge">
            {{ overview.stats.totalBookings }}
          </span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeSection === 'users' }"
          @click="activeSection = 'users'"
        >
          <Users :size="17" />
          <span>Kelola Akun</span>
          <span v-if="usersList.length > 0" class="ws-nav__badge">
            {{ usersList.length }}
          </span>
        </button>
      </nav>

      <div class="ws-sidebar__section-label ws-sidebar__section-label--dark">
        Pintasan
      </div>
      <div class="ws-nav">
        <button type="button" class="ws-nav__item ws-nav__item--dark" @click="accountModalOpen = true">
          <Settings :size="17" />
          <span>Pengaturan Akun</span>
        </button>
        <RouterLink to="/" class="ws-nav__item ws-nav__item--dark">
          <ExternalLink :size="17" />
          <span>Lihat Situs Publik</span>
        </RouterLink>
      </div>

      <div class="ws-sidebar__foot">
        <button type="button" class="btn btn--ghost-light btn--sm" @click="handleLogout">
          <LogOut :size="15" />
          Keluar
        </button>
      </div>
    </aside>

    <section class="ws-main">
      <header class="ws-topbar no-print">
        <div>
          <h1 class="ws-topbar__title">
            {{
              activeSection === 'overview'
                ? 'Pusat Operasional & Moderasi'
                : activeSection === 'umkm'
                  ? 'Moderasi & Verifikasi Mitra UMKM'
                  : activeSection === 'users'
                    ? 'Manajemen Akun & Peran'
                    : 'Manajemen Reservasi & E-Kupon'
            }}
          </h1>
          <p class="ws-topbar__sub">
            {{
              'Tinjau pendaftar mitra UMKM, pantau reservasi koridor, dan jaga kualitas sebaran destinasi 5 kabupaten.'
            }}
          </p>
        </div>

        <div class="ws-topbar__actions">
          <button v-if="isAdmin" type="button" class="btn btn--outline btn--sm" @click="loadOverview">
            <RefreshCw :size="14" />
            {{ 'Muat Ulang Data' }}
          </button>
        </div>
      </header>

      <div class="ws-content">
        <div v-if="loading" class="stat-grid">
          <div v-for="n in 4" :key="n" class="stat-card skeleton-box" style="height: 112px;"></div>
        </div>

        <div v-else-if="!isAdmin" class="form-card" style="max-width: 560px;">
          <h2>{{ 'Akses Terbatas Khusus Pengelola' }}</h2>
          <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
            {{ 'Silakan masuk menggunakan akun Admin untuk mengelola verifikasi mitra dan reservasi.' }}
          </p>
          <RouterLink to="/login" class="btn btn--primary" style="margin-top: 1.25rem;">
            {{ 'Masuk Akun Admin' }}
          </RouterLink>
        </div>

        <template v-else-if="overview">
          <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>

          <div class="stat-grid">
            <div class="stat-card">
              <div class="stat-card__label">{{ 'Destinasi 5 DIY' }}</div>
              <div class="stat-card__value">{{ overview.stats.totalWisata }}</div>
              <div class="stat-card__sub">{{ overview.stats.totalPaket }} {{ 'paket wisata aktif' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-card__label">{{ 'UMKM Terverifikasi' }}</div>
              <div class="stat-card__value" style="color: var(--accent-teal);">{{ overview.stats.verifiedUmkm }}</div>
              <div class="stat-card__sub">{{ 'dari' }} {{ overview.stats.totalUmkm }} {{ 'total gerai' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-card__label">{{ 'Menunggu Verifikasi' }}</div>
              <div class="stat-card__value" style="color: var(--accent-terracotta);">{{ overview.stats.pendingUmkm }}</div>
              <div class="stat-card__sub">{{ 'perlu tinjauan admin' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-card__label">{{ 'Total Reservasi' }}</div>
              <div class="stat-card__value">{{ overview.stats.totalBookings }}</div>
              <div class="stat-card__sub">
                {{ overview.bookings.filter((b) => b.statusPembayaran === 'paid').length }} lunas ·
                {{ overview.bookings.filter((b) => b.statusPembayaran !== 'paid').length }} belum bayar
              </div>
            </div>
          </div>

          <template v-if="activeSection === 'overview'">
            <div v-if="overview.stats.byKabupaten" class="form-card" style="padding: 1.25rem 1.5rem;">
              <h2 style="font-size: 1.15rem; margin-bottom: 0.85rem;">
                {{ 'Sebaran Destinasi per Kabupaten/Kota' }}
              </h2>
              <div class="chip-bar" style="margin-top: 0;">
                <span v-for="(cnt, kab) in overview.stats.byKabupaten" :key="kab" class="badge badge--vibe mono">
                  {{ kab }}: {{ cnt }} {{ 'destinasi' }}
                </span>
              </div>
            </div>

            <div class="ws-two-col">
              <div class="form-card">
                <div class="ws-card-head">
                  <h2>{{ 'Antrean Verifikasi UMKM' }}</h2>
                  <button type="button" class="btn btn--outline btn--sm" @click="activeSection = 'umkm'; umkmFilter = 'pending'">
                    {{ 'Kelola Semua' }}
                  </button>
                </div>
                <div v-if="pendingUmkmList.length === 0" class="ws-empty">
                  <CheckCircle2 :size="30" style="color: var(--accent-teal); margin-inline: auto;" />
                  <p>{{ 'Semua gerai mitra sudah terverifikasi.' }}</p>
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
                        {{ 'Setujui' }}
                      </button>
                      <button type="button" class="btn btn--outline btn--sm" @click="setUmkmStatus(u, 'rejected')">
                        <XCircle :size="14" />
                        {{ 'Tolak' }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-card">
                <div class="ws-card-head">
                  <h2>{{ 'Reservasi Terbaru' }}</h2>
                  <button type="button" class="btn btn--outline btn--sm" @click="activeSection = 'bookings'">
                    {{ 'Lihat Tabel' }}
                  </button>
                </div>
                <div class="ws-list">
                  <div v-for="bk in overview.bookings.slice(0, 4)" :key="bk.bookingId" class="ws-booking-row">
                    <div>
                      <strong
                        class="mono"
                        :style="{ color: bk.statusPembayaran === 'paid' ? 'var(--accent-terracotta)' : 'var(--status-warn)' }"
                      >
                        {{ bk.statusPembayaran === 'paid' && bk.kodeKupon ? bk.kodeKupon : bk.bookingId }}
                      </strong>
                      <div style="font-weight: 600;">{{ bk.namaPemesan }} · {{ bk.namaPaket }}</div>
                      <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted);">
                        {{ bk.tanggalKunjungan }} · {{ formatRupiahStrict(bk.totalEstimasi) }}
                      </div>
                    </div>
                    <span
                      class="badge"
                      :class="
                        bk.statusPembayaran === 'paid'
                          ? 'badge--teal'
                          : bk.statusPembayaran === 'expired'
                            ? 'badge--closed'
                            : 'badge--warn'
                      "
                    >
                      {{
                        bk.statusPembayaran === 'paid'
                          ? localizeBookingStatus(bk.status)
                          : bk.statusPembayaran === 'expired'
                            ? 'Kedaluwarsa'
                            : 'Menunggu Bayar'
                      }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <div v-if="activeSection === 'umkm'" style="display: grid; gap: 1rem;">
            <div class="ws-toolbar">
              <div style="position: relative; flex: 1; min-width: 220px;">
                <Search :size="16" style="position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--ink-muted);" />
                <input
                  v-model="umkmSearch"
                  type="search"
                  class="field__input"
                  style="padding-left: 2.4rem;"
                  :placeholder="'Cari nama gerai, kabupaten, atau kode promo...'"
                />
              </div>

              <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                <button
                  v-for="tab in [
                    { id: 'all', label: 'Semua' },
                    { id: 'pending', label: `Pending (${overview.stats.pendingUmkm || 0})` },
                    { id: 'verified', label: `Verified (${overview.stats.verifiedUmkm || 0})` },
                    { id: 'rejected', label: `${'Ditolak'} (${overview.stats.rejectedUmkm || 0})` }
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
                    <th>{{ 'Kode' }}</th>
                    <th>{{ 'Nama Usaha & Menu' }}</th>
                    <th>{{ 'Kabupaten' }}</th>
                    <th>{{ 'Kategori' }}</th>
                    <th>Promo</th>
                    <th>Status</th>
                    <th>{{ 'Aksi' }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="filteredUmkm.length === 0">
                    <td colspan="7" style="text-align: center; padding: 2rem; color: var(--ink-muted);">
                      {{ 'Tidak ada gerai yang cocok dengan pencarian.' }}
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
                            ? 'Disetujui'
                            : u.status === 'rejected'
                              ? 'Ditolak'
                              : 'Menunggu'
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
                          {{ 'Setujui' }}
                        </button>
                        <button
                          v-if="u.status === 'pending'"
                          type="button"
                          class="btn btn--outline btn--sm"
                          @click="setUmkmStatus(u, 'rejected')"
                        >
                          <XCircle :size="14" />
                          {{ 'Tolak' }}
                        </button>
                        <button
                          v-if="u.status === 'verified'"
                          type="button"
                          class="btn btn--outline btn--sm"
                          @click="setUmkmStatus(u, 'pending')"
                        >
                          <Clock :size="14" />
                          {{ 'Tahan' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-if="activeSection === 'bookings'" style="display: grid; gap: 1rem;">
            <div class="ws-toolbar">
              <div style="position: relative; flex: 1; min-width: 220px;">
                <Search :size="16" style="position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--ink-muted);" />
                <input
                  v-model="bookingSearch"
                  type="search"
                  class="field__input"
                  style="padding-left: 2.4rem;"
                  :placeholder="'Cari kode kupon, pemesan, atau paket...'"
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
                  {{ st === 'all' ? ('Semua') : localizeBookingStatus(st) }}
                </button>
              </div>
            </div>

            <div class="table-wrap">
              <table class="editorial-table">
                <thead>
                  <tr>
                    <th>{{ 'Booking / Kupon' }}</th>
                    <th>{{ 'Pemesan' }}</th>
                    <th>{{ 'Paket Wisata' }}</th>
                    <th>{{ 'Tanggal & Pax' }}</th>
                    <th>{{ 'Total Paket' }}</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="filteredBookings.length === 0">
                    <td colspan="6" style="text-align: center; padding: 2rem; color: var(--ink-muted);">
                      {{ 'Belum ada reservasi yang cocok.' }}
                    </td>
                  </tr>
                  <tr v-for="bk in filteredBookings" :key="bk.bookingId">
                    <td>
                      <div class="mono" style="font-weight: 700;">{{ bk.bookingId }}</div>
                      <div
                        v-if="bk.statusPembayaran === 'paid' && bk.kodeKupon"
                        class="mono"
                        style="font-size: 0.76rem; color: var(--accent-terracotta);"
                      >
                        {{ bk.kodeKupon }}
                      </div>
                      <span
                        v-else
                        class="badge"
                        :class="bk.statusPembayaran === 'expired' ? 'badge--closed' : 'badge--warn'"
                        style="margin-top: 0.25rem; font-size: 0.68rem;"
                      >
                        {{ bk.statusPembayaran === 'expired' ? 'QR Kedaluwarsa' : 'Menunggu QRIS' }}
                      </span>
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
                    <td class="mono">{{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} {{ 'org' }}</td>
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

          <div v-if="activeSection === 'users'" style="display: grid; gap: 1rem;">
            <div class="ws-toolbar">
              <div style="position: relative; flex: 1; min-width: 220px;">
                <Search :size="16" style="position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: var(--ink-muted);" />
                <input
                  v-model="userSearch"
                  type="search"
                  class="field__input"
                  style="padding-left: 2.4rem;"
                  placeholder="Cari nama, email, kota, atau WhatsApp..."
                />
              </div>

              <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                <button
                  v-for="r in ['all', 'Admin', 'Mitra UMKM', 'Wisatawan']"
                  :key="r"
                  type="button"
                  class="filter-chip"
                  :class="{ 'is-active': userRoleFilter === r }"
                  @click="userRoleFilter = r"
                >
                  {{ r === 'all' ? 'Semua Peran' : r }}
                </button>
              </div>
            </div>

            <div class="table-wrap">
              <table class="editorial-table">
                <thead>
                  <tr>
                    <th>Nama &amp; Email</th>
                    <th>WhatsApp &amp; Kota</th>
                    <th>Aktivitas</th>
                    <th>Terdaftar</th>
                    <th>Peran Akses</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="filteredUsers.length === 0">
                    <td colspan="6" style="text-align: center; padding: 2rem; color: var(--ink-muted);">
                      Tidak ada akun yang cocok dengan filter.
                    </td>
                  </tr>
                  <tr v-for="acc in filteredUsers" :key="acc.id">
                    <td>
                      <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
                        <strong>{{ acc.nama }}</strong>
                        <span v-if="Number(acc.id) === Number(user?.id)" class="badge badge--teal">Akun Anda</span>
                        <span class="badge" :class="acc.authProvider === 'google' ? 'badge--terracotta' : 'badge--vibe'">
                          {{ acc.authProvider === 'google' ? 'Google' : 'Email' }}
                        </span>
                      </div>
                      <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted);">{{ acc.email }}</div>
                    </td>
                    <td>
                      <div class="mono" style="font-size: 0.8rem;">{{ acc.noWa }}</div>
                      <div style="font-size: 0.76rem; color: var(--ink-muted);">{{ acc.asal || 'Yogyakarta' }}</div>
                    </td>
                    <td class="mono" style="font-size: 0.78rem;">
                      {{ acc.totalUmkm }} gerai · {{ acc.totalBookings }} booking
                    </td>
                    <td class="mono" style="font-size: 0.78rem;">{{ formatShortDate(acc.createdAt) }}</td>
                    <td>
                      <select
                        :value="acc.role"
                        class="field__select"
                        style="padding: 0.35rem 0.65rem; min-width: 132px;"
                        :disabled="Number(acc.id) === Number(user?.id)"
                        @change="changeUserRole(acc, $event.target.value)"
                      >
                        <option value="Wisatawan">Wisatawan</option>
                        <option value="Mitra UMKM">Mitra UMKM</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        class="btn btn--outline btn--sm"
                        :disabled="Number(acc.id) === Number(user?.id)"
                        @click="removeUser(acc)"
                      >
                        <Trash2 :size="14" />
                        Hapus
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
      </div>
    </section>

    <AccountSettingsModal v-model="accountModalOpen" />
  </div>
</template>
