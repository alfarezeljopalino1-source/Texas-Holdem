<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  Store,
  PlusCircle,
  Tag,
  LogOut,
  ExternalLink,
  Edit3,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Ticket,
  Settings
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { useAuth } from '../composables/useAuth';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import { formatRupiahStrict, UMKM_CATEGORIES, UMKM_FALLBACK_IMAGES, groupWisataByKabupaten } from '../utils/format';
import UmkmCard from '../components/UmkmCard.vue';
import AccountSettingsModal from '../components/AccountSettingsModal.vue';

const router = useRouter();
const { user, isMitra, isAdmin, refreshAuth, logout } = useAuth();
const { localizeUmkmCategory, localizeBookingStatus } = useI18n();
const { showToast } = useToast();

const activeTab = ref('stores');
const accountModalOpen = ref(false);
const loading = ref(true);
const overview = ref({ stats: {}, umkm: [], relatedBookings: [] });
const wisataList = ref([]);

const voucherCode = ref('');
const voucherUmkmId = ref('');
const voucherChecked = ref(null);
const voucherMsg = ref('');
const voucherErr = ref('');
const voucherBusy = ref(false);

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
  googleMapsUrl: '',
  instagram: ''
});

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
  googleMapsUrl: '',
  instagram: ''
});

const groupedWisata = computed(() => groupWisataByKabupaten(wisataList.value));

const selectedWisata = computed(
  () => wisataList.value.find((w) => w.id === newForm.value.wisataId) || wisataList.value[0] || null
);

const previewNewUmkm = computed(() => {
  const cleanPrefix = (newForm.value.nama || 'MITRA').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA';
  const disc = Number(newForm.value.diskonKupon || 15);
  return {
    id: 'preview',
    nama: newForm.value.nama || ('Nama Gerai Anda'),
    kategori: newForm.value.kategori,
    kabupaten: selectedWisata.value?.kabupaten || 'Kota Yogyakarta',
    namaWisata: selectedWisata.value?.nama || 'Keraton Yogyakarta',
    jarakMeter: 350,
    walkingMinutes: 4,
    alamat: newForm.value.alamat || ('Alamat lengkap gerai Anda'),
    menuAndalan: newForm.value.menuAndalan || ('Menu atau produk unggulan'),
    hargaRataRata: Number(newForm.value.hargaRataRata || 25000),
    diskonKupon: `${disc}%`,
    kodePromo: `${cleanPrefix}${disc}`,
    jamBuka: newForm.value.jamBuka || '08.00 - 20.00 WIB',
    noWa: newForm.value.noWa || user.value?.noWa || '6281227001101',
    googleMapsUrl: newForm.value.googleMapsUrl || 'https://maps.google.com',
    gambar: UMKM_FALLBACK_IMAGES[newForm.value.kategori]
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
    const verifiedMine = (ov.umkm || []).filter((u) => u.status === 'verified');
    if (!voucherUmkmId.value && verifiedMine.length > 0) {
      voucherUmkmId.value = verifiedMine[0].id;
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
    googleMapsUrl: u.googleMapsUrl,
    instagram: u.instagram || ''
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
    showToast('Profil gerai berhasil diperbarui!');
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
        gambar: UMKM_FALLBACK_IMAGES[newForm.value.kategori]
      }
    });
    showToast(
      'Pengajuan gerai baru terkirim & menunggu persetujuan Admin!'
    );
    newForm.value.nama = '';
    newForm.value.alamat = '';
    newForm.value.menuAndalan = '';
    newForm.value.googleMapsUrl = '';
    newForm.value.instagram = '';
    activeTab.value = 'stores';
    await loadData();
  } catch (err) {
    addError.value = err.message || 'Gagal mendaftarkan gerai.';
  } finally {
    addSubmitting.value = false;
  }
}

async function handleCheckVoucher() {
  voucherErr.value = '';
  voucherMsg.value = '';
  voucherChecked.value = null;
  if (!voucherCode.value.trim()) {
    voucherErr.value = 'Masukkan kode E-Kupon atau kode reservasi terlebih dahulu.';
    return;
  }
  voucherBusy.value = true;
  try {
    const res = await apiRequest(`/api/bookings/track?code=${encodeURIComponent(voucherCode.value.trim())}`);
    voucherChecked.value = res.data;
  } catch (err) {
    voucherErr.value = err.message || 'Kode voucher tidak ditemukan.';
  } finally {
    voucherBusy.value = false;
  }
}

async function handleRedeemVoucher() {
  if (!voucherChecked.value || !voucherUmkmId.value) return;
  voucherErr.value = '';
  voucherMsg.value = '';
  voucherBusy.value = true;
  try {
    const res = await apiRequest(`/api/bookings/${encodeURIComponent(voucherChecked.value.kodeKupon)}/redeem`, {
      method: 'POST',
      body: { umkmId: voucherUmkmId.value }
    });
    voucherChecked.value = res.data;
    voucherMsg.value = res.message || 'Voucher berhasil ditukarkan (1× pakai)!';
    showToast('Voucher berhasil ditukarkan dan kini terkunci.');
    await loadData();
  } catch (err) {
    voucherErr.value = err.message || 'Voucher gagal ditukarkan.';
  } finally {
    voucherBusy.value = false;
  }
}

async function handleLogout() {
  await logout();
  showToast('Anda telah keluar dari sesi.', 'info');
  router.push('/');
}

onMounted(loadData);
</script>

<template>
  <div class="ws-shell ws-shell--mitra">
    <aside class="ws-sidebar ws-sidebar--teal no-print">
      <div class="ws-sidebar__head">
        <div class="brand brand--static">
          <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
          <div class="brand__text">
            <span class="brand__name" style="color: #ffffff;">Texas Holdem Tour</span>
            <span class="brand__sub" style="color: rgba(248,246,241,0.75);">
              {{ 'Portal Mitra UMKM' }}
            </span>
          </div>
        </div>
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
          <span>{{ 'Gerai Saya' }}</span>
          <span v-if="overview.umkm?.length" class="ws-nav__badge">{{ overview.umkm.length }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeTab === 'add' }"
          @click="activeTab = 'add'"
        >
          <PlusCircle :size="17" />
          <span>{{ 'Tambah Gerai Baru' }}</span>
        </button>

        <button
          type="button"
          class="ws-nav__item ws-nav__item--dark"
          :class="{ 'is-active': activeTab === 'activity' }"
          @click="activeTab = 'activity'"
        >
          <Tag :size="17" />
          <span>{{ 'Kupon & Aktivitas Wilayah' }}</span>
        </button>
      </nav>

      <div class="ws-sidebar__section-label ws-sidebar__section-label--dark">
        {{ 'Pintasan' }}
      </div>
      <div class="ws-nav">
        <button type="button" class="ws-nav__item ws-nav__item--dark" @click="accountModalOpen = true">
          <Settings :size="17" />
          <span>Pengaturan Akun</span>
        </button>
        <RouterLink to="/paket" class="ws-nav__item ws-nav__item--dark">
          <ExternalLink :size="17" />
          <span>Lihat Paket Wisata</span>
        </RouterLink>
        <RouterLink v-if="isAdmin" to="/admin" class="ws-nav__item ws-nav__item--dark">
          <ExternalLink :size="17" />
          <span>{{ 'Konsol Admin' }}</span>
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
            {{ 'Ruang Kerja Mitra UMKM Ring-1' }}
          </h1>
          <p class="ws-topbar__sub">
            {{
              'Kelola profil gerai, menu andalan, jam buka, dan kode promo E-Kupon untuk wisatawan sekitar destinasi.'
            }}
          </p>
        </div>

        <div class="ws-topbar__actions">
          <button type="button" class="btn btn--outline btn--sm" @click="loadData">
            <RefreshCw :size="14" />
            {{ 'Muat Ulang' }}
          </button>
          <button type="button" class="btn btn--primary btn--sm" @click="activeTab = 'add'">
            <PlusCircle :size="14" />
            {{ 'Tambah Gerai' }}
          </button>
        </div>
      </header>

      <div v-if="!isMitra && !isAdmin" class="ws-content">
        <div class="form-card" style="max-width: 560px;">
          <h2>{{ 'Akses Khusus Mitra UMKM' }}</h2>
          <p style="color: var(--ink-secondary); margin-top: 0.5rem;">
            {{ 'Silakan masuk dengan akun Mitra UMKM untuk mengelola gerai usaha Anda.' }}
          </p>
          <RouterLink to="/paspor" class="btn btn--primary" style="margin-top: 1.25rem;">
            {{ 'Ke Paspor Wisatawan' }}
          </RouterLink>
        </div>
      </div>

      <div v-else-if="loading" class="ws-content">
        <div class="stat-grid">
          <div v-for="n in 4" :key="n" class="stat-card skeleton-box" style="height: 112px;"></div>
        </div>
      </div>

      <div v-else class="ws-content">
        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Total Gerai Anda' }}</div>
            <div class="stat-card__value">{{ overview.stats.totalGerai || 0 }}</div>
            <div class="stat-card__sub">{{ 'terdaftar di lingkar wisata' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Aktif Terverifikasi' }}</div>
            <div class="stat-card__value" style="color: var(--accent-teal);">{{ overview.stats.verifiedGerai || 0 }}</div>
            <div class="stat-card__sub">{{ 'tayang di peta & katalog' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Menunggu Verifikasi' }}</div>
            <div class="stat-card__value" style="color: var(--accent-terracotta);">{{ overview.stats.pendingGerai || 0 }}</div>
            <div class="stat-card__sub">{{ 'dalam tinjauan admin' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">{{ 'Rata-rata Diskon' }}</div>
            <div class="stat-card__value">{{ overview.stats.avgDiskon || 0 }}%</div>
            <div class="stat-card__sub">{{ overview.stats.relatedBookingsCount || 0 }} {{ 'reservasi wilayah' }}</div>
          </div>
        </div>

        <div v-if="activeTab === 'stores'" style="display: grid; gap: 1.5rem;">
          <div v-if="editingUmkm" class="form-card" style="border-color: var(--accent-teal);">
            <div class="ws-card-head">
              <div>
                <h2 style="font-size: 1.35rem;">
                  {{ 'Ubah Profil Gerai' }}: {{ editingUmkm.nama }}
                </h2>
                <p style="font-size: 0.84rem; color: var(--ink-muted);">
                  {{ 'Kode promo akan diperbarui otomatis sesuai nama gerai dan persentase diskon.' }}
                </p>
              </div>
              <button type="button" class="btn btn--outline btn--sm" @click="editingUmkm = null">
                {{ 'Batal' }}
              </button>
            </div>

            <form @submit.prevent="saveEdit" style="display: grid; gap: 1rem; margin-top: 1rem;">
              <div class="form-grid-2">
                <div class="field">
                  <label class="field__label">{{ 'Nama Usaha' }}</label>
                  <input v-model="editForm.nama" type="text" required class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">{{ 'Kategori' }}</label>
                  <select v-model="editForm.kategori" class="field__select">
                    <option v-for="cat in UMKM_CATEGORIES" :key="cat" :value="cat">{{ localizeUmkmCategory(cat) }}</option>
                  </select>
                </div>
              </div>

              <div class="form-grid-2">
                <div class="field">
                  <label class="field__label">{{ 'Menu / Produk Andalan' }}</label>
                  <input v-model="editForm.menuAndalan" type="text" required class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">{{ 'Jam Operasional' }}</label>
                  <input v-model="editForm.jamBuka" type="text" required class="field__input" />
                </div>
              </div>

              <div class="form-grid-3">
                <div class="field">
                  <label class="field__label">{{ 'Harga Rata-Rata (Rp)' }}</label>
                  <input v-model.number="editForm.hargaRataRata" type="number" min="5000" step="1000" class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">{{ 'Diskon E-Kupon (%)' }}</label>
                  <input v-model.number="editForm.diskonKupon" type="number" min="5" max="50" class="field__input" />
                </div>
                <div class="field">
                  <label class="field__label">WhatsApp</label>
                  <input v-model="editForm.noWa" type="tel" required class="field__input" />
                </div>
              </div>

              <div class="field">
                <label class="field__label">{{ 'Alamat Gerai' }}</label>
                <input v-model="editForm.alamat" type="text" required class="field__input" />
              </div>

              <div class="field">
                <label class="field__label">Instagram (opsional)</label>
                <input v-model="editForm.instagram" type="text" class="field__input" placeholder="@namagerai" />
              </div>

              <div style="display: flex; justify-content: flex-end; gap: 0.6rem;">
                <button type="submit" class="btn btn--teal" :disabled="editSaving">
                  {{ editSaving ? ('Menyimpan...') : 'Simpan Perubahan' }}
                </button>
              </div>
            </form>
          </div>

          <div v-if="!overview.umkm || overview.umkm.length === 0" class="form-card ws-empty">
            <Store :size="36" style="opacity: 0.4; margin-inline: auto;" />
            <h3>{{ 'Belum Ada Gerai Terdaftar' }}</h3>
            <p>{{ 'Daftarkan warung kuliner, studio kerajinan, atau toko oleh-oleh Anda agar muncul di peta wisata.' }}</p>
            <button type="button" class="btn btn--primary" @click="activeTab = 'add'">
              {{ 'Daftarkan Gerai Pertama' }}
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
                      ? 'Disetujui & Tayang'
                      : u.status === 'rejected'
                        ? 'Ditolak (Ubah untuk Ajukan Ulang)'
                        : 'Menunggu Persetujuan Admin'
                  }}
                </span>

                <button type="button" class="btn btn--outline btn--sm" @click="startEdit(u)">
                  <Edit3 :size="13" />
                  {{ 'Ubah' }}
                </button>
              </div>
              <UmkmCard :umkm="u" />
            </div>
          </div>
        </div>

        <div v-else-if="activeTab === 'add'" class="mitra-layout">
          <form class="form-card" @submit.prevent="submitNewStore" style="display: grid; gap: 1rem;">
            <h2 style="font-size: 1.45rem;">{{ 'Daftarkan Gerai UMKM Baru' }}</h2>
            <div v-if="addError" class="alert alert--error">{{ addError }}</div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ 'Nama Gerai / Usaha *' }}</label>
                <input v-model="newForm.nama" type="text" required class="field__input" placeholder="Contoh: Kopi Merapi Mbah Karto" />
              </div>
              <div class="field">
                <label class="field__label">{{ 'Kategori Usaha *' }}</label>
                <select v-model="newForm.kategori" class="field__select">
                  <option v-for="cat in UMKM_CATEGORIES" :key="cat" :value="cat">{{ localizeUmkmCategory(cat) }}</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label class="field__label">{{ 'Destinasi Wisata Rujukan *' }}</label>
              <select v-model="newForm.wisataId" class="field__select">
                <optgroup v-for="group in groupedWisata" :key="group.kabupaten" :label="`${group.kabupaten} (${group.items.length})`">
                  <option v-for="w in group.items" :key="w.id" :value="w.id">{{ w.nama }} — {{ w.koridor }}</option>
                </optgroup>
              </select>
            </div>

            <div class="field">
              <label class="field__label">{{ 'Alamat Lengkap Gerai *' }}</label>
              <input v-model="newForm.alamat" type="text" required class="field__input" placeholder="Jl. Wijilan No. 18, Kraton, Yogyakarta" />
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ 'Menu / Produk Andalan *' }}</label>
                <input v-model="newForm.menuAndalan" type="text" required class="field__input" placeholder="Contoh: Gudeg Kendil" />
              </div>
              <div class="field">
                <label class="field__label">{{ 'Jam Operasional' }}</label>
                <input v-model="newForm.jamBuka" type="text" class="field__input" placeholder="08.00 - 20.00 WIB" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ 'Harga Rata-Rata (Rp)' }}</label>
                <input v-model.number="newForm.hargaRataRata" type="number" min="5000" step="1000" class="field__input" />
              </div>
              <div class="field">
                <label class="field__label">{{ 'Diskon E-Kupon (%)' }}</label>
                <input v-model.number="newForm.diskonKupon" type="number" min="5" max="50" class="field__input" />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label">{{ 'Nomor WhatsApp (10–15 digit) *' }}</label>
                <input v-model="newForm.noWa" type="tel" required class="field__input" placeholder="081234567890" />
              </div>
              <div class="field">
                <label class="field__label">{{ 'Tautan Google Maps *' }}</label>
                <input v-model="newForm.googleMapsUrl" type="url" required class="field__input" placeholder="https://maps.google.com/?q=-7.8052,110.3642" />
              </div>
            </div>

            <div class="field">
              <label class="field__label">Instagram / Media Sosial (opsional)</label>
              <input v-model="newForm.instagram" type="text" class="field__input" placeholder="@namagerai atau https://instagram.com/namagerai" />
            </div>

            <button type="submit" class="btn btn--primary btn--full" :disabled="addSubmitting">
              {{
                addSubmitting
                  ? 'Mengirim pengajuan...'
                  : 'Ajukan Gerai (Menunggu Persetujuan Admin)'
              }}
            </button>
          </form>

          <aside style="display: grid; gap: 1rem;">
            <h3 style="font-size: 1.25rem;">{{ 'Pratinjau Kartu Gerai' }}</h3>
            <UmkmCard :umkm="previewNewUmkm" :context-destination="selectedWisata?.nama || 'Yogyakarta'" />
          </aside>
        </div>

        <div v-else style="display: grid; gap: 1.25rem;">
          <div class="form-card" style="display: grid; gap: 0.9rem;">
            <div>
              <h2 style="font-size: 1.4rem;">Verifikasi &amp; Tukar E-Kupon Wisatawan (1× Pakai)</h2>
              <p style="font-size: 0.86rem; color: var(--ink-secondary); margin-top: 0.2rem;">
                Cek kode voucher tamu dari paket wisata yang melewati gerai Anda. Setiap voucher hanya dapat ditukarkan 1 kali selama perjalanan.
              </p>
            </div>

            <form class="form-grid-2" @submit.prevent="handleCheckVoucher">
              <div class="field">
                <label class="field__label">Kode E-Kupon / Kode Booking</label>
                <input v-model="voucherCode" type="text" class="field__input mono" placeholder="TH-YOG-... atau RES-..." />
              </div>
              <div class="field">
                <label class="field__label">Gerai UMKM yang Menerima</label>
                <select v-model="voucherUmkmId" class="field__select">
                  <option
                    v-for="u in (overview.umkm || []).filter((item) => item.status === 'verified')"
                    :key="u.id"
                    :value="u.id"
                  >
                    {{ u.nama }} ({{ u.diskonKupon }})
                  </option>
                </select>
              </div>
              <div style="grid-column: 1 / -1; display: flex; gap: 0.6rem; flex-wrap: wrap;">
                <button type="submit" class="btn btn--outline btn--sm" :disabled="voucherBusy">
                  Cek Status Voucher
                </button>
                <button
                  v-if="voucherChecked && voucherChecked.statusKupon !== 'terpakai' && voucherUmkmId"
                  type="button"
                  class="btn btn--primary btn--sm"
                  :disabled="voucherBusy"
                  @click="handleRedeemVoucher"
                >
                  Tandai Sudah Ditukarkan (1× Pakai)
                </button>
              </div>
            </form>

            <div v-if="voucherErr" class="alert alert--error">{{ voucherErr }}</div>
            <div v-if="voucherMsg" class="alert alert--success">{{ voucherMsg }}</div>

            <div
              v-if="voucherChecked"
              class="voucher-status-banner"
              :class="voucherChecked.statusKupon === 'terpakai' ? 'voucher-status-banner--used' : 'voucher-status-banner--active'"
            >
              <div style="display: grid; gap: 0.25rem; font-size: 0.86rem;">
                <strong>
                  {{ voucherChecked.kodeKupon }} —
                  {{ voucherChecked.statusKupon === 'terpakai' ? 'SUDAH DITUKARKAN (NONAKTIF)' : 'AKTIF (BELUM DITUKAR · 1× PAKAI)' }}
                </strong>
                <div>
                  Paket: {{ voucherChecked.namaPaket }} · {{ voucherChecked.tanggalKunjungan }} · {{ voucherChecked.jumlahOrang }} org
                </div>
                <div v-if="voucherChecked.statusKupon === 'terpakai'">
                  Ditukarkan di: <strong>{{ voucherChecked.ditukarUmkm?.nama || 'Mitra UMKM' }}</strong>
                  <span v-if="voucherChecked.ditukarWisata?.nama"> ({{ voucherChecked.ditukarWisata.nama }})</span>
                  <span v-if="voucherChecked.ditukarPada" class="mono"> · {{ voucherChecked.ditukarPada }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="form-card">
            <h2 style="font-size: 1.4rem; margin-bottom: 1rem;">
              {{ 'Reservasi Wisatawan di Wilayah Gerai Anda' }}
            </h2>
            <div v-if="!overview.relatedBookings || overview.relatedBookings.length === 0" class="ws-empty">
              <Ticket :size="32" style="opacity: 0.4; margin-inline: auto;" />
              <p>{{ 'Belum ada reservasi aktif di kabupaten gerai Anda.' }}</p>
            </div>
            <div v-else class="table-wrap">
              <table class="editorial-table">
                <thead>
                  <tr>
                    <th>{{ 'Kupon' }}</th>
                    <th>{{ 'Paket Wisata' }}</th>
                    <th>{{ 'Tanggal & Pax' }}</th>
                    <th>{{ 'Kabupaten' }}</th>
                    <th>Status Kupon</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="bk in overview.relatedBookings" :key="bk.bookingId">
                    <td class="mono" style="font-weight: 700; color: var(--accent-terracotta);">{{ bk.kodeKupon }}</td>
                    <td>{{ bk.namaPaket }}</td>
                    <td class="mono">{{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} {{ 'org' }}</td>
                    <td>{{ bk.kabupaten }}</td>
                    <td>
                      <span class="badge" :class="bk.statusKupon === 'terpakai' ? 'badge--closed' : 'badge--open'">
                        {{ bk.statusKupon === 'terpakai' ? 'Terpakai' : 'Aktif 1×' }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>

    <AccountSettingsModal v-model="accountModalOpen" />
  </div>
</template>
