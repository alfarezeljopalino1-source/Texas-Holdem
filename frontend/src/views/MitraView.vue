<script setup>
import { ref, computed, onMounted } from 'vue';
import { CheckCircle2, ArrowRight } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import UmkmCard from '../components/UmkmCard.vue';

const wisataList = ref([]);
const loadingWisata = ref(true);

const form = ref({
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

const submitting = ref(false);
const errorMsg = ref('');
const createdUmkm = ref(null);

const FALLBACK_IMAGES = {
  Kuliner: '/assets/images/umkm-gudeg.jpg',
  Kerajinan: '/assets/images/umkm-batik.jpg',
  'Oleh-oleh': '/assets/images/umkm-bakpia.jpg'
};

const groupedWisata = computed(() => {
  const order = ['Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];
  return order
    .map((kab) => ({
      kabupaten: kab,
      items: wisataList.value.filter((w) => w.kabupaten === kab)
    }))
    .filter((g) => g.items.length > 0);
});

const selectedWisata = computed(
  () => wisataList.value.find((w) => w.id === form.value.wisataId) || null
);

const previewUmkm = computed(() => ({
  id: 'preview',
  nama: form.value.nama || 'Nama Gerai UMKM Anda',
  kategori: form.value.kategori,
  kabupaten: selectedWisata.value?.kabupaten || 'Kota Yogyakarta',
  namaWisata: selectedWisata.value?.nama || 'Keraton Yogyakarta',
  jarakMeter: 380,
  jarakKm: 0.38,
  walkingMinutes: 5,
  alamat: form.value.alamat || 'Alamat lengkap gerai di lingkar wisata',
  menuAndalan: form.value.menuAndalan || 'Menu / produk unggulan khas gerai',
  hargaRataRata: Number(form.value.hargaRataRata) || 25000,
  diskonKupon: `${Number(form.value.diskonKupon) || 15}%`,
  kodePromo: `${(form.value.nama || 'MITRA').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA'}${Number(form.value.diskonKupon) || 15}`,
  jamBuka: form.value.jamBuka || '08.00 - 20.00 WIB',
  noWa: form.value.noWa || '6281234567890',
  gambar: FALLBACK_IMAGES[form.value.kategori] || FALLBACK_IMAGES.Kuliner,
  googleMapsUrl: form.value.googleMapsUrl || 'https://maps.google.com/?q=-7.8052,110.3642',
  status: 'verified'
}));

async function loadWisata() {
  loadingWisata.value = true;
  try {
    wisataList.value = await apiRequest('/api/wisata');
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loadingWisata.value = false;
  }
}

async function handleSubmit() {
  errorMsg.value = '';
  createdUmkm.value = null;

  const digits = String(form.value.noWa).replace(/[^0-9]/g, '');
  if (digits.length < 10 || digits.length > 15) {
    errorMsg.value = 'Nomor WhatsApp harus terdiri dari 10–15 digit angka.';
    return;
  }
  if (!/^https?:\/\//i.test(String(form.value.googleMapsUrl).trim())) {
    errorMsg.value = 'Tautan Google Maps wajib diawali http:// atau https://.';
    return;
  }

  submitting.value = true;
  try {
    const res = await apiRequest('/api/umkm', {
      method: 'POST',
      body: {
        ...form.value,
        hargaRataRata: Number(form.value.hargaRataRata) || 25000,
        diskonKupon: Number(form.value.diskonKupon) || 15
      }
    });
    createdUmkm.value = res.data;
    form.value.nama = '';
    form.value.alamat = '';
    form.value.menuAndalan = '';
    form.value.noWa = '';
    form.value.googleMapsUrl = '';
  } catch (err) {
    errorMsg.value = err.message || 'Gagal mendaftarkan mitra UMKM.';
  } finally {
    submitting.value = false;
  }
}

onMounted(loadWisata);
</script>

<template>
  <div class="page-shell">
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header">
          <div>
            <h1 class="section-header__title">Gabung ke Jaringan Ring-1 Destinasi DIY</h1>
            <p class="section-header__desc">
              Gratis tanpa komisi penjualan. Daftarkan warung kuliner, studio kerajinan, atau toko
              oleh-oleh Anda agar tampil otomatis di halaman detail destinasi terdekat dan peta Leaflet.
            </p>
          </div>
        </div>

        <div v-if="createdUmkm" class="alert alert--success" style="margin-bottom: 1.75rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <div>
              <strong style="display: inline-flex; align-items: center; gap: 0.4rem;">
                <CheckCircle2 :size="18" />
                Mitra {{ createdUmkm.nama }} berhasil tersimpan ke MySQL!
              </strong>
              <p style="font-size: 0.88rem; margin-top: 0.25rem;">
                Kode Promo <span class="mono">{{ createdUmkm.kodePromo }}</span> langsung aktif di sekitar
                <strong>{{ createdUmkm.namaWisata }}</strong> ({{ createdUmkm.kabupaten }}).
              </p>
            </div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <RouterLink :to="`/destinasi/${createdUmkm.wisataId}`" class="btn btn--teal btn--sm">
                Lihat di Detail Destinasi
                <ArrowRight :size="14" />
              </RouterLink>
              <RouterLink to="/beranda?tab=umkm" class="btn btn--outline btn--sm">
                Buka Direktori UMKM
              </RouterLink>
            </div>
          </div>
        </div>

        <div class="mitra-layout">
          <form class="form-card" @submit.prevent="handleSubmit" style="display: grid; gap: 1.1rem;">
            <div>
              <h2 style="font-size: 1.5rem;">Informasi Usaha &amp; Lokasi</h2>
            </div>

            <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="umkm-nama">Nama Gerai / Usaha *</label>
                <input
                  id="umkm-nama"
                  v-model="form.nama"
                  type="text"
                  required
                  class="field__input"
                  placeholder="Contoh: Kopi Merapi Mbah Karto"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-kategori">Kategori Usaha *</label>
                <select id="umkm-kategori" v-model="form.kategori" class="field__select">
                  <option value="Kuliner">Kuliner</option>
                  <option value="Kerajinan">Kerajinan</option>
                  <option value="Oleh-oleh">Oleh-oleh</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label class="field__label" for="umkm-wisata">Destinasi Wisata Rujukan Ring-1 *</label>
              <select
                id="umkm-wisata"
                v-model="form.wisataId"
                class="field__select"
                :disabled="loadingWisata"
              >
                <optgroup
                  v-for="group in groupedWisata"
                  :key="group.kabupaten"
                  :label="`${group.kabupaten} (${group.items.length} destinasi)`"
                >
                  <option v-for="w in group.items" :key="w.id" :value="w.id">
                    {{ w.nama }} — {{ w.koridor }}
                  </option>
                </optgroup>
              </select>
            </div>

            <div class="field">
              <label class="field__label" for="umkm-alamat">Alamat Lengkap Gerai *</label>
              <input
                id="umkm-alamat"
                v-model="form.alamat"
                type="text"
                required
                class="field__input"
                placeholder="Jl. Wijilan No. 18, Kraton, Yogyakarta"
              />
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="umkm-menu">Menu / Produk Andalan *</label>
                <input
                  id="umkm-menu"
                  v-model="form.menuAndalan"
                  type="text"
                  required
                  class="field__input"
                  placeholder="Contoh: Gudeg Kendil & Es Beras Kencur"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-jam">Jam Operasional</label>
                <input
                  id="umkm-jam"
                  v-model="form.jamBuka"
                  type="text"
                  class="field__input"
                  placeholder="08.00 - 20.00 WIB"
                />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="umkm-harga">Harga Rata-Rata (Rp)</label>
                <input
                  id="umkm-harga"
                  v-model.number="form.hargaRataRata"
                  type="number"
                  min="5000"
                  step="1000"
                  class="field__input"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-diskon">Diskon E-Kupon Wisatawan (%)</label>
                <input
                  id="umkm-diskon"
                  v-model.number="form.diskonKupon"
                  type="number"
                  min="5"
                  max="50"
                  class="field__input"
                />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="umkm-wa">Nomor WhatsApp (10–15 digit) *</label>
                <input
                  id="umkm-wa"
                  v-model="form.noWa"
                  type="tel"
                  required
                  class="field__input"
                  placeholder="081234567890"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-maps">Tautan Google Maps *</label>
                <input
                  id="umkm-maps"
                  v-model="form.googleMapsUrl"
                  type="url"
                  required
                  class="field__input"
                  placeholder="https://maps.google.com/?q=-7.8052,110.3642"
                />
              </div>
            </div>

            <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
              {{ submitting ? 'Menyimpan ke Database MySQL...' : 'Daftarkan & Tayangkan Profil UMKM' }}
            </button>
          </form>

          <!-- Real-Time Card Preview -->
          <aside style="display: flex; flex-direction: column; gap: 1rem;">
            <div>
              <h3 style="font-size: 1.35rem;">Tampilan Kartu di Atlas Wisata</h3>
              <p style="font-size: 0.86rem; color: var(--ink-secondary); margin-top: 0.25rem;">
                Kartu gerai Anda akan otomatis dilengkapi status buka WIB, estimasi jalan kaki,
                serta tombol Google Maps &amp; WhatsApp.
              </p>
            </div>

            <UmkmCard :umkm="previewUmkm" :context-destination="selectedWisata?.nama || 'Yogyakarta'" />
          </aside>
        </div>
      </div>
    </section>
  </div>
</template>
