<script setup>
import { ref, computed, onMounted } from 'vue';
import { ShieldCheck, RefreshCw, CheckCircle2, Clock } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { useAuth } from '../composables/useAuth';
import { formatRupiahStrict } from '../utils/format';

const { isAdmin, refreshAuth } = useAuth();

const overview = ref(null);
const loading = ref(true);
const errorMsg = ref('');
const statusMsg = ref('');
const umkmFilter = ref('all'); // 'all' | 'pending' | 'verified'

const filteredUmkm = computed(() => {
  const list = overview.value?.umkm || [];
  if (umkmFilter.value === 'all') return list;
  return list.filter((u) => u.status === umkmFilter.value);
});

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
    errorMsg.value = err.message || 'Gagal memuat dashboard admin.';
  } finally {
    loading.value = false;
  }
}

async function toggleUmkmStatus(u) {
  const nextStatus = u.status === 'verified' ? 'pending' : 'verified';
  statusMsg.value = '';
  try {
    await apiRequest(`/api/admin/umkm/${encodeURIComponent(u.id)}/status`, {
      method: 'PATCH',
      body: { status: nextStatus }
    });
    statusMsg.value = `Status gerai "${u.nama}" diperbarui menjadi ${nextStatus}.`;
    await loadOverview();
  } catch (err) {
    errorMsg.value = err.message;
  }
}

async function changeBookingStatus(bk, nextStatus) {
  statusMsg.value = '';
  try {
    await apiRequest(`/api/admin/bookings/${encodeURIComponent(bk.bookingId)}/status`, {
      method: 'PATCH',
      body: { status: nextStatus }
    });
    statusMsg.value = `Status reservasi ${bk.bookingId} diubah ke ${nextStatus}.`;
    await loadOverview();
  } catch (err) {
    errorMsg.value = err.message;
  }
}

onMounted(loadOverview);
</script>

<template>
  <div class="page-shell">
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header">
          <div>
            <span class="eyebrow eyebrow--teal">
              <ShieldCheck :size="14" />
              PANEL ADMIN OPERASIONAL
            </span>
            <h1 class="section-header__title">Moderasi Mitra UMKM &amp; Reservasi Koridor</h1>
          </div>

          <button v-if="isAdmin" type="button" class="btn btn--outline btn--sm" @click="loadOverview">
            <RefreshCw :size="15" /> Muat Ulang Data
          </button>
        </div>

        <div v-if="loading" class="form-card">
          <p class="mono" style="color: var(--ink-muted);">Memverifikasi otorisasi Admin &amp; memuat MySQL...</p>
        </div>

        <div v-else-if="!isAdmin" class="form-card" style="max-width: 600px;">
          <h2>Akses Terbatas Khusus Admin</h2>
          <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
            Silakan masuk menggunakan akun Admin (<span class="mono">admin@texasholdem.id</span> /
            <span class="mono">admin123</span>) pada halaman Portal Login untuk mengelola data.
          </p>
          <RouterLink to="/login" class="btn btn--primary" style="margin-top: 1.25rem;">
            Masuk sebagai Admin
          </RouterLink>
        </div>

        <div v-else-if="overview" style="display: grid; gap: 2rem;">
          <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>
          <div v-if="statusMsg" class="alert alert--success">{{ statusMsg }}</div>

          <!-- KPI Cards -->
          <div class="stat-grid">
            <div class="stat-card">
              <span class="eyebrow">DESTINASI 5 DIY</span>
              <div class="stat-card__value">{{ overview.stats.totalWisata }}</div>
              <div style="font-size: 0.8rem; color: var(--ink-muted);">{{ overview.stats.totalPaket }} Paket Koridor</div>
            </div>
            <div class="stat-card">
              <span class="eyebrow eyebrow--teal">UMKM TERVERIFIKASI</span>
              <div class="stat-card__value">{{ overview.stats.verifiedUmkm }}</div>
              <div style="font-size: 0.8rem; color: var(--ink-muted);">dari {{ overview.stats.totalUmkm }} total gerai</div>
            </div>
            <div class="stat-card">
              <span class="eyebrow">MENUNGGU VERIFIKASI</span>
              <div class="stat-card__value" style="color: var(--accent-terracotta);">
                {{ overview.stats.pendingUmkm }}
              </div>
              <div style="font-size: 0.8rem; color: var(--ink-muted);">perlu moderasi admin</div>
            </div>
            <div class="stat-card">
              <span class="eyebrow eyebrow--teal">TOTAL RESERVASI</span>
              <div class="stat-card__value">{{ overview.stats.totalBookings }}</div>
              <div style="font-size: 0.8rem; color: var(--ink-muted);">e-kupon terbit aktif</div>
            </div>
          </div>

          <!-- Per-Kabupaten Breakdown -->
          <div v-if="overview.stats.byKabupaten" class="chip-bar" style="margin-top: 0;">
            <span
              v-for="(cnt, kab) in overview.stats.byKabupaten"
              :key="kab"
              class="badge badge--vibe mono"
            >
              {{ kab }}: {{ cnt }} destinasi
            </span>
          </div>

          <!-- UMKM Moderation Table -->
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1rem; flex-wrap: wrap;">
              <h2 style="font-size: 1.55rem;">Daftar Mitra UMKM ({{ filteredUmkm.length }})</h2>
              <div style="display: flex; gap: 0.45rem;">
                <button
                  v-for="tab in [
                    { id: 'all', label: 'Semua' },
                    { id: 'pending', label: `Pending (${overview.stats.pendingUmkm})` },
                    { id: 'verified', label: 'Verified' }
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
                    <th>Kode</th>
                    <th>Nama Usaha &amp; Menu</th>
                    <th>Kabupaten</th>
                    <th>Kategori</th>
                    <th>Promo</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="u in filteredUmkm" :key="u.id">
                    <td class="mono">{{ u.id }}</td>
                    <td>
                      <strong>{{ u.nama }}</strong>
                      <div style="font-size: 0.78rem; color: var(--ink-muted);">{{ u.menuAndalan }}</div>
                    </td>
                    <td>{{ u.kabupaten }}</td>
                    <td>{{ u.kategori }}</td>
                    <td class="mono">{{ u.kodePromo }} ({{ u.diskonKupon }})</td>
                    <td>
                      <span class="badge" :class="u.status === 'verified' ? 'badge--open' : 'badge--closed'">
                        {{ u.status }}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        class="btn btn--sm"
                        :class="u.status === 'verified' ? 'btn--outline' : 'btn--teal'"
                        @click="toggleUmkmStatus(u)"
                      >
                        <CheckCircle2 v-if="u.status !== 'verified'" :size="14" />
                        <Clock v-else :size="14" />
                        {{ u.status === 'verified' ? 'Set Pending' : 'Verifikasi' }}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Bookings Management Table -->
          <div>
            <h2 style="font-size: 1.55rem; margin-bottom: 1rem;">
              Manajemen Reservasi &amp; E-Kupon ({{ overview.bookings.length }})
            </h2>
            <div class="table-wrap">
              <table class="editorial-table">
                <thead>
                  <tr>
                    <th>Booking / Kupon</th>
                    <th>Pemesan</th>
                    <th>Paket Koridor</th>
                    <th>Tanggal &amp; Pax</th>
                    <th>Total Paket</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="bk in overview.bookings" :key="bk.bookingId">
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
                      <div style="font-size: 0.76rem; color: var(--ink-muted);">{{ bk.koridor || bk.wisataUtama }}</div>
                    </td>
                    <td class="mono">{{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} org</td>
                    <td class="mono">{{ formatRupiahStrict(bk.totalEstimasi) }}</td>
                    <td>
                      <select
                        :value="bk.status"
                        class="field__select"
                        style="padding: 0.35rem 0.65rem; min-width: 120px;"
                        @change="changeBookingStatus(bk, $event.target.value)"
                      >
                        <option value="pending">pending</option>
                        <option value="confirmed">confirmed</option>
                        <option value="selesai">selesai</option>
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
