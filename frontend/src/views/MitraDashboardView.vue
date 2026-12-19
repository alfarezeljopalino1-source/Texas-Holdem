<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  Store,
  PlusCircle,
  Tag,
  LogOut,
  Globe,
  ExternalLink,
  Edit3,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Ticket
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { useAuth } from '../composables/useAuth';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import { formatRupiahStrict } from '../utils/format';
import UmkmCard from '../components/UmkmCard.vue';

const router = useRouter();
const { user, isMitra, isAdmin, refreshAuth, logout } = useAuth();
const { locale, toggleLocale, isEn, localizeUmkmCategory, localizeBookingStatus } = useI18n();
const { showToast } = useToast();

const activeTab = ref('stores'); // 'stores' | 'add' | 'activity'
const loading = ref(true);
const overview = ref({ stats: {}, umkm: [], relatedBookings: [] });
const wisataList = ref([]);

// Inline Edit state
const editingUmkm = ref(null);
const editSaving = ref(false);
const editForm = ref({
  nama: '',
  kategori: 'Kuliner',
  alamat: '',
  menuAndalan: '',
  hargaRataRata: 25000,
  diskonKupon: 15,
  jamBuka: '',
  noWa: '',
  googleMapsUrl: ''
});

// Add New Store form
const addSubmitting = ref(false);
const addError = ref('');
const newForm = ref({
  nama: '',
  kategori: 'Kuliner',
  wisataId: 'wisata-01',
  alamat: '',
  menuAndalan: '',
  hargaRataRata: 25000,
  diskonKupon: 15,
  jamBuka: '08.00 - 20.00 WIB',
  noWa: '',
  googleMapsUrl: ''
});

const FALLBACK_IMAGES = {
  Kuliner: '/assets/images/umkm-gudeg.jpg',
  Kerajinan: '/assets/images/umkm-batik.jpg',
  'Oleh-oleh': '/assets/images/umkm-bakpia.jpg'
};

const groupedWisata = computed(() => {
  const groups = new Map();
  for (const w of wisataList.value) {
    if (!groups.has(w.kabupaten)) groups.set(w.kabupaten, []);
    groups.get(w.kabupaten).push(w);
  }
  return Array.from(groups.entries()).map(([kabupaten, items]) => ({ kabupaten, items }));
});

const selectedWisata = computed(
  () => wisataList.value.find((w) => w.id === newForm.value.wisataId) || wisataList.value[0] || null
);

const previewNewUmkm = computed(() => {
  const cleanPrefix = (newForm.value.nama || 'MITRA').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA';
  const disc = Number(newForm.value.diskonKupon || 15);
  return {
    id: 'preview',
    nama: newForm.value.nama || (isEn.value ? 'Your Outlet Name' : 'Nama Gerai Anda'),
    kategori: newForm.value.kategori,
    kabupaten: selectedWisata.value?.kabupaten || 'Kota Yogyakarta',
    namaWisata: selectedWisata.value?.nama || 'Keraton Yogyakarta',
    jarakMeter: 350,
    walkingMinutes: 4,
    alamat: newForm.value.alamat || (isEn.value ? 'Complete outlet address' : 'Alamat lengkap gerai Anda'),
    menuAndalan: newForm.value.menuAndalan || (isEn.value ? 'Signature menu or product' : 'Menu atau produk unggulan'),
    hargaRataRata: Number(newForm.value.hargaRataRata || 25000),
    diskonKupon: `${disc}%`,
    kodePromo: `${cleanPrefix}${disc}`,
    jamBuka: newForm.value.jamBuka || '08.00 - 20.00 WIB',
    noWa: newForm.value.noWa || user.value?.noWa || '6281227001101',
    googleMapsUrl: newForm.value.googleMapsUrl || 'https://maps.google.com',
    gambar: FALLBACK_IMAGES[newForm.value.kategori]
  };
});

async function loadData() {
  loading.value = true;
  try {
    await refreshAuth(true);
    if (!isMitra.value && !isAdmin.value) return;
    const [ov, wList] = await Promise.all([apiRequest('/api/mitra/overview'), apiRequest('/api/wisata')]);
    overview.value = ov;
    wisataList.value = wList;
    if (wList.length > 0 && !wList.some((w) => w.id === newForm.value.wisataId)) {
      newForm.value.wisataId = wList[0].id;
    }
    if (!newForm.value.noWa && user.value?.noWa) {
      newForm.value.noWa = user.value.noWa;
    }
  } catch (err) {
    showToast(err.message || 'Gagal memuat portal mitra.', 'error');
  } finally {
    loading.value = false;
  }
}

function startEdit(u) {
  editingUmkm.value = u;
  editForm.value = {
    nama: u.nama,
    kategori: u.kategori,
    alamat: u.alamat,
    menuAndalan: u.menuAndalan,
    hargaRataRata: u.hargaRataRata,
    diskonKupon: u.diskonPersen || 15,
    jamBuka: u.jamBuka,
    noWa: u.noWa,
    googleMapsUrl: u.googleMapsUrl
  };
}

async function saveEdit() {
  if (!editingUmkm.value) return;
  editSaving.value = true;
  try {
    await apiRequest(`/api/mitra/umkm/${encodeURIComponent(editingUmkm.value.id)}`, {
      method: 'PATCH',
      body: editForm.value
    });
    showToast(isEn.value ? 'Outlet updated successfully!' : 'Profil gerai berhasil diperbarui!');
    editingUmkm.value = null;
    await loadData();
  } catch (err) {
    showToast(err.message || 'Gagal memperbarui gerai.', 'error');
  } finally {
    editSaving.value = false;
  }
}

async function submitNewStore() {
  addError.value = '';
  addSubmitting.value = true;
  try {
    await apiRequest('/api/umkm', {
      method: 'POST',
      body: {
        ...newForm.value,
        gambar: FALLBACK_IMAGES[newForm.value.kategori]
      }
    });
    showToast(
      isEn.value
        ? 'Outlet submitted and awaiting Admin approval!'
        : 'Pengajuan gerai baru terkirim & menunggu persetujuan Admin!'
    );
    newForm.value.nama = '';
    newForm.value.alamat = '';
    newForm.value.menuAndalan = '';
    newForm.value.googleMapsUrl = '';
    activeTab.value = 'stores';
    await loadData();
  } catch (err) {
    addError.value = err.message || 'Gagal mendaftarkan gerai.';
  } finally {
    addSubmitting.value = false;
  }
}

async function handleLogout() {
  await logout();
  showToast(isEn.value ? 'Signed out.' : 'Anda telah keluar dari sesi.', 'info');
  router.push('/');
}

onMounted(loadData);
</script>

<template>
  <div class="ws-shell ws-shell--mitra">
    <!-- Left Botanical Teal Partner Sidebar -->
    <aside class="ws-sidebar ws-sidebar--teal no-print">
      <div class="ws-sidebar__head">
        <RouterLink to="/" class="brand">
          <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
          <div class="brand__text">
            <span class="brand__name" style="color: #ffffff;">Texas Holdem Tour</span>
            <span class="brand__sub" style="color: rgba(248,246,241,0.75);">
              {{ isEn ? 'UMKM Partner Hub' : 'Portal Mitra UMKM' }}
            </span>
          </div>
        </RouterLink>
      </div>

      <div v-if="user" class="ws-user-card ws-user-card--dark">
        <div class="ws-user-card__avatar ws-user-card__avatar--amber">
          {{ user.nama?.slice(0, 2).toUpperCase() || 'MT' }}
        </div>
        <div style="min-width: 0;">
          <div class="ws-user-card__name" style="color: #ffffff;">{{ user.nama }}</div>
          <div class="ws-user-card__meta" style="color: rgba(248,246,241,0.72);">{{ user.email }}</div>
        </div>
      </div>

      <nav class="ws-nav" aria-label="Menu Portal Mitra">
        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeTab === 'stores' }"
          @click="activeTab = 'stores'"
        >
          <Store :size="17" />
          <span>{{ isEn ? 'My Outlets' : 'Gerai Saya' }}</span>
          <span v-if="overview.umkm?.length" class="ws-nav__badge">{{ overview.umkm.length }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeTab === 'add' }"
          @click="activeTab = 'add'"
        >
          <PlusCircle :size="17" />
          <span>{{ isEn ? 'Add New Outlet' : 'Tambah Gerai Baru' }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeTab === 'activity' }"
          @click="activeTab = 'activity'"
        >
          <Tag :size="17" />
          <span>{{ isEn ? 'Promo & Regional Trips' : 'Kupon & Aktivitas Wilayah' }}</span>
        </button>
      </nav>

      <div class="ws-sidebar__section-label ws-sidebar__section-label--dark">
        {{ isEn ? 'Shortcuts' : 'Pintasan' }}
      </div>
      <div class="ws-nav">
        <RouterLink to="/beranda?tab=umkm" class="ws-nav__item ws-nav__item--dark">
          <ExternalLink :size="17" />
          <span>{{ isEn ? 'Public UMKM Directory' : 'Lihat Direktori Publik' }}</span>
        </RouterLink>
        <RouterLink v-if="isAdmin" to="/admin" class="ws-nav__item ws-nav__item--dark">
          <ExternalLink :size="17" />
          <span>{{ isEn ? 'Admin Console' : 'Konsol Admin' }}</span>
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

    <!-- Main Partner Workspace -->
    <section class="ws-main">
      <header class="ws-topbar no-print">
        <div>
          <h1 class="ws-topbar__title">
            {{ isEn ? 'UMKM Partner Workspace' : 'Ruang Kerja Mitra UMKM Ring-1' }}
          </h1>
          <p class="ws-topbar__sub">
            {{
              isEn
                ? 'Manage your store menu, opening hours, E-Coupon promo codes, and visibility around Yogyakarta landmarks.'
                : 'Kelola profil gerai, menu andalan, jam buka, dan kode promo E-Kupon untuk wisatawan sekitar destinasi.'
            }}
          </p>
        </div>

        <div class="ws-topbar__actions">
          <button type="button" class="btn btn--outline btn--sm" @click="loadData">
            <RefreshCw :size="14" />
            {{ isEn ? 'Refresh' : 'Muat Ulang' }}
          </button>
          <button type="button" class="btn btn--primary btn--sm" @click="activeTab = 'add'">
            <PlusCircle :size="14" />
            {{ isEn ? 'Add Outlet' : 'Tambah Gerai' }}
          </button>
        </div>
      </header>

      <div v-if="!isMitra && !isAdmin" class="ws-content">
        <div class="form-card" style="max-width: 560px;">
          <h2>{{ isEn ? 'Partner Access Required' : 'Akses Khusus Mitra UMKM' }}</h2>
          <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
            {{ isEn ? 'Please sign in with a Mitra UMKM account to manage merchant outlets.' : 'Silakan masuk dengan akun Mitra UMKM untuk mengelola gerai usaha Anda.' }}
          </p>
          <RouterLink to="/paspor" class="btn btn--primary" style="margin-top: 1.25rem;">
            {{ isEn ? 'Go to Traveler Passport' : 'Ke Paspor Wisatawan' }}
          </RouterLink>
        </div>
      </div>

      <div v-else-if="loading" class="ws-content">
        <div class="stat-grid">
          <div v-for="n in 4" :key="n" class="stat-card skeleton-box" style="height: 112px;"></div>
        </div>
      </div>

      <div v-else class="ws-content">
        <!-- KPI Cards -->
        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-card__label">{{ isEn ? 'Your Outlets' : 'Total Gerai Anda' }}</div>
            <div class="stat-card__value">{{ overview.stats.totalGerai || 0 }}</div>
            <div class="stat-card__sub">{{ isEn ? 'registered in Ring-1' : 'terdaftar di lingkar wisata' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ isEn ? 'Live & Verified' : 'Aktif Terverifikasi' }}</div>
            <div class="stat-card__value" style="color: var(--accent-teal);">{{ overview.stats.verifiedGerai || 0 }}</div>
            <div class="stat-card__sub">{{ isEn ? 'visible on map' : 'tayang di peta & katalog' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ isEn ? 'Pending Review' : 'Menunggu Verifikasi' }}</div>
            <div class="stat-card__value" style="color: var(--accent-terracotta);">{{ overview.stats.pendingGerai || 0 }}</div>
            <div class="stat-card__sub">{{ isEn ? 'under moderation' : 'dalam tinjauan admin' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ isEn ? 'Avg Coupon Discount' : 'Rata-rata Diskon' }}</div>
            <div class="stat-card__value">{{ overview.stats.avgDiskon || 0 }}%</div>
            <div class="stat-card__sub">{{ overview.stats.relatedBookingsCount || 0 }} {{ isEn ? 'regional bookings' : 'reservasi wilayah' }}</div>
          </div>
        </div>

        <!-- TAB 1: My Outlets -->
        <div v-if="activeTab === 'stores'" style="display: grid; gap: 1.5rem;">
          <!-- Inline Edit Panel when Editing -->
          <div v-if="editingUmkm" class="form-card" style="border-color: var(--accent-teal);">
            <div class="ws-card-head">
              <div>
                <h2 style="font-size: 1.35rem;">
                  {{ isEn ? 'Edit Outlet' : 'Ubah Profil Gerai' }}: {{ editingUmkm.nama }}
                </h2>
                <p style="font-size: 0.84rem; color: var(--ink-muted);">
                  {{ isEn ? 'Promo code updates automatically when you change the discount or outlet name.' : 'Kode promo akan diperbarui otomatis sesuai nama gerai dan persentase diskon.' }}
                </p>
              </div>
              <button type="button" class="btn btn--outline btn--sm" @click="editingUmkm = null">
                {{ isEn ? 'Cancel' : 'Batal' }}
              </button>
            </div>

            <form @submit.prevent="saveEdit" style="display: grid; gap: 1rem; margin-top: 1rem;">
              <div class="form-grid-2">
                <div class="field">
                  <label class="field__label">{{ isEn ? 'Outlet Name' : 'Nama Usaha' }}</label>
                  <input v-model="editForm.nama" type="text" required class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">{{ isEn ? 'Category' : 'Kategori' }}</label>
                  <select v-model="editForm.kategori" class="field__select">
                    <option value="Kuliner">{{ localizeUmkmCategory('Kuliner') }}</option>
                    <option value="Kerajinan">{{ localizeUmkmCategory('Kerajinan') }}</option>
                    <option value="Oleh-oleh">{{ localizeUmkmCategory('Oleh-oleh') }}</option>
                  </select>
                </div>
              </div>

              <div class="form-grid-2">
                <div class="field">
                  <label class="field__label">{{ isEn ? 'Signature Item / Menu' : 'Menu / Produk Andalan' }}</label>
                  <input v-model="editForm.menuAndalan" type="text" required class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">{{ isEn ? 'Opening Hours' : 'Jam Operasional' }}</label>
                  <input v-model="editForm.jamBuka" type="text" required class="field__input" />
                </div>
              </div>

              <div class="form-grid-3">
                <div class="field">
                  <label class="field__label">{{ isEn ? 'Avg Price (IDR)' : 'Harga Rata-Rata (Rp)' }}</label>
                  <input v-model.number="editForm.hargaRataRata" type="number" min="5000" step="1000" class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">{{ isEn ? 'E-Coupon Discount (%)' : 'Diskon E-Kupon (%)' }}</label>
                  <input v-model.number="editForm.diskonKupon" type="number" min="5" max="50" class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">WhatsApp</label>
                  <input v-model="editForm.noWa" type="tel" required class="field__input" />
                </div>
              </div>

              <div class="field">
                <label class="field__label">{{ isEn ? 'Address' : 'Alamat Gerai' }}</label>
                <input v-model="editForm.alamat" type="text" required class="field__input" />
              </div>

              <div style="display: flex; justify-content: flex-end; gap: 0.6rem;">
                <button type="submit" class="btn btn--teal" :disabled="editSaving">
                  {{ editSaving ? (isEn ? 'Saving...' : 'Menyimpan...') : isEn ? 'Save Changes' : 'Simpan Perubahan' }}
                </button>
              </div>
            </form>
          </div>

          <div v-if="!overview.umkm || overview.umkm.length === 0" class="form-card ws-empty">
            <Store :size="36" style="opacity: 0.4; margin-inline: auto;" />
            <h3>{{ isEn ? 'No Outlets Registered Yet' : 'Belum Ada Gerai Terdaftar' }}</h3>
            <p>{{ isEn ? 'Register your culinary stall, craft workshop, or souvenir shop to reach travelers.' : 'Daftarkan warung kuliner, studio kerajinan, atau toko oleh-oleh Anda agar muncul di peta wisata.' }}</p>
            <button type="button" class="btn btn--primary" @click="activeTab = 'add'">
              {{ isEn ? 'Add First Outlet' : 'Daftarkan Gerai Pertama' }}
            </button>
          </div>

          <div v-else class="grid-3">
            <div v-for="u in overview.umkm" :key="u.id" class="mitra-store-wrap">
              <div class="mitra-store-status-bar">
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
                  <CheckCircle2 v-if="u.status === 'verified'" :size="12" />
                  <XCircle v-else-if="u.status === 'rejected'" :size="12" />
                  <Clock v-else :size="12" />
                  {{
                    u.status === 'verified'
                      ? isEn ? 'Verified & Live' : 'Disetujui & Tayang'
                      : u.status === 'rejected'
                        ? isEn ? 'Rejected — Edit to Resubmit' : 'Ditolak (Ubah untuk Ajukan Ulang)'
                        : isEn ? 'Pending Admin Approval' : 'Menunggu Persetujuan Admin'
                  }}
                </span>

                <button type="button" class="btn btn--outline btn--sm" @click="startEdit(u)">
                  <Edit3 :size="13" />
                  {{ isEn ? 'Edit' : 'Ubah' }}
                </button>
              </div>
              <UmkmCard :umkm="u" />
            </div>
          </div>
        </div>

        <!-- TAB 2: Add New Outlet -->
        <div v-else-if="activeTab === 'add'" class="mitra-layout">
          <form class="form-card" @submit.prevent="submitNewStore" style="display: grid; gap: 1rem;">
            <h2 style="font-size: 1.45rem;">{{ isEn ? 'Register New Ring-1 Outlet' : 'Daftarkan Gerai UMKM Baru' }}</h2>
            <div v-if="addError" class="alert alert--error">{{ addError }}</div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ isEn ? 'Outlet Name *' : 'Nama Gerai / Usaha *' }}</label>
                <input v-model="newForm.nama" type="text" required class="field__input" placeholder="Contoh: Kopi Merapi Mbah Karto" />
              </div>
              <div class="field">
                <label class="field__label">{{ isEn ? 'Category *' : 'Kategori Usaha *' }}</label>
                <select v-model="newForm.kategori" class="field__select">
                  <option value="Kuliner">{{ localizeUmkmCategory('Kuliner') }}</option>
                  <option value="Kerajinan">{{ localizeUmkmCategory('Kerajinan') }}</option>
                  <option value="Oleh-oleh">{{ localizeUmkmCategory('Oleh-oleh') }}</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label class="field__label">{{ isEn ? 'Nearest Landmark *' : 'Destinasi Wisata Rujukan *' }}</label>
              <select v-model="newForm.wisataId" class="field__select">
                <optgroup v-for="group in groupedWisata" :key="group.kabupaten" :label="`${group.kabupaten} (${group.items.length})`">
                  <option v-for="w in group.items" :key="w.id" :value="w.id">{{ w.nama }} — {{ w.koridor }}</option>
                </optgroup>
              </select>
            </div>

            <div class="field">
              <label class="field__label">{{ isEn ? 'Full Address *' : 'Alamat Lengkap Gerai *' }}</label>
              <input v-model="newForm.alamat" type="text" required class="field__input" placeholder="Jl. Wijilan No. 18, Kraton, Yogyakarta" />
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ isEn ? 'Signature Menu / Product *' : 'Menu / Produk Andalan *' }}</label>
                <input v-model="newForm.menuAndalan" type="text" required class="field__input" placeholder="Contoh: Gudeg Kendil" />
              </div>
              <div class="field">
                <label class="field__label">{{ isEn ? 'Opening Hours' : 'Jam Operasional' }}</label>
                <input v-model="newForm.jamBuka" type="text" class="field__input" placeholder="08.00 - 20.00 WIB" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ isEn ? 'Avg Price (IDR)' : 'Harga Rata-Rata (Rp)' }}</label>
                <input v-model.number="newForm.hargaRataRata" type="number" min="5000" step="1000" class="field__input" />
              </div>
              <div class="field">
                <label class="field__label">{{ isEn ? 'E-Coupon Discount (%)' : 'Diskon E-Kupon (%)' }}</label>
                <input v-model.number="newForm.diskonKupon" type="number" min="5" max="50" class="field__input" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ isEn ? 'WhatsApp (10–15 digits) *' : 'Nomor WhatsApp (10–15 digit) *' }}</label>
                <input v-model="newForm.noWa" type="tel" required class="field__input" placeholder="081234567890" />
              </div>
              <div class="field">
                <label class="field__label">{{ isEn ? 'Google Maps Link *' : 'Tautan Google Maps *' }}</label>
                <input v-model="newForm.googleMapsUrl" type="url" required class="field__input" placeholder="https://maps.google.com/?q=-7.8052,110.3642" />
              </div>
            </div>

            <button type="submit" class="btn btn--primary btn--full" :disabled="addSubmitting">
              {{
                addSubmitting
                  ? isEn ? 'Submitting for review...' : 'Mengirim pengajuan...'
                  : isEn ? 'Submit Outlet for Admin Approval' : 'Ajukan Gerai (Menunggu Persetujuan Admin)'
              }}
            </button>
          </form>

          <aside style="display: grid; gap: 1rem;">
            <h3 style="font-size: 1.25rem;">{{ isEn ? 'Live Store Card Preview' : 'Pratinjau Kartu Gerai' }}</h3>
            <UmkmCard :umkm="previewNewUmkm" :context-destination="selectedWisata?.nama || 'Yogyakarta'" />
          </aside>
        </div>

        <!-- TAB 3: Promo & Regional Trips -->
        <div v-else class="form-card">
          <h2 style="font-size: 1.4rem; margin-bottom: 1rem;">
            {{ isEn ? 'Active Travel Passes in Your Regency' : 'Reservasi Wisatawan di Wilayah Gerai Anda' }}
          </h2>
          <div v-if="!overview.relatedBookings || overview.relatedBookings.length === 0" class="ws-empty">
            <Ticket :size="32" style="opacity: 0.4; margin-inline: auto;" />
            <p>{{ isEn ? 'No bookings in your regency yet.' : 'Belum ada reservasi aktif di kabupaten gerai Anda.' }}</p>
          </div>
          <div v-else class="table-wrap">
            <table class="editorial-table">
              <thead>
                <tr>
                  <th>{{ isEn ? 'Coupon' : 'Kupon' }}</th>
                  <th>{{ isEn ? 'Package' : 'Paket Wisata' }}</th>
                  <th>{{ isEn ? 'Date & Group' : 'Tanggal & Pax' }}</th>
                  <th>{{ isEn ? 'Region' : 'Kabupaten' }}</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="bk in overview.relatedBookings" :key="bk.bookingId">
                  <td class="mono" style="font-weight: 700; color: var(--accent-terracotta);">{{ bk.kodeKupon }}</td>
                  <td>{{ bk.namaPaket }}</td>
                  <td class="mono">{{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} {{ isEn ? 'pax' : 'org' }}</td>
                  <td>{{ bk.kabupaten }}</td>
                  <td><span class="badge badge--teal">{{ localizeBookingStatus(bk.status) }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
