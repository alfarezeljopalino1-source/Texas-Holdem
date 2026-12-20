<script setup>
import { ref, computed, onMounted } from 'vue';
import { Clock, ArrowRight, LayoutDashboard, ShieldCheck, FileCheck2, MapPin } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { UMKM_CATEGORIES, UMKM_FALLBACK_IMAGES, groupWisataByKabupaten } from '../utils/format';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';
import { useI18n } from '../composables/useI18n';
import UmkmCard from '../components/UmkmCard.vue';

const { isMitra } = useAuth();
const { showToast } = useToast();
const { t, localizeUmkmCategory } = useI18n();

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
  googleMapsUrl: '',
  instagram: '',
  produkList: [
    { nama: '', harga: '' },
    { nama: '', harga: '' },
    { nama: '', harga: '' }
  ]
});

const submitting = ref(false);
const errorMsg = ref('');
const createdUmkm = ref(null);

const groupedWisata = computed(() => groupWisataByKabupaten(wisataList.value));

const selectedWisata = computed(
  () => wisataList.value.find((w) => w.id === form.value.wisataId) || null
);

const previewUmkm = computed(() => ({
  id: 'preview',
  nama: form.value.nama || ('Nama Gerai UMKM Anda'),
  kategori: form.value.kategori,
  kabupaten: selectedWisata.value?.kabupaten || 'Kota Yogyakarta',
  namaWisata: selectedWisata.value?.nama || 'Keraton Yogyakarta',
  jarakMeter: 380,
  jarakKm: 0.38,
  walkingMinutes: 5,
  alamat: form.value.alamat || ('Alamat lengkap gerai di lingkar wisata'),
  menuAndalan: form.value.menuAndalan || ('Menu / produk unggulan khas gerai'),
  hargaRataRata: Number(form.value.hargaRataRata) || 25000,
  diskonKupon: `${Number(form.value.diskonKupon) || 15}%`,
  kodePromo: `${(form.value.nama || 'MITRA').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA'}${Number(form.value.diskonKupon) || 15}`,
  jamBuka: form.value.jamBuka || '08.00 - 20.00 WIB',
  noWa: form.value.noWa || '6281227001101',
  gambar: UMKM_FALLBACK_IMAGES[form.value.kategori] || UMKM_FALLBACK_IMAGES.Kuliner,
  googleMapsUrl: form.value.googleMapsUrl || 'https://maps.google.com/?q=-7.8052,110.3642',
  instagram: form.value.instagram
    ? form.value.instagram.startsWith('http')
      ? form.value.instagram
      : `https://instagram.com/${form.value.instagram.replace(/^@/, '')}`
    : null,
  produkList: form.value.produkList.filter((p) => p.nama.trim()),
  status: 'pending'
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
        diskonKupon: Number(form.value.diskonKupon) || 15,
        produkList: form.value.produkList
          .filter((p) => String(p.nama || '').trim())
          .map((p) => ({ nama: String(p.nama).trim(), harga: Number(p.harga) || 0 }))
      }
    });
    createdUmkm.value = res.data;
    showToast(
      `Pendaftaran ${res.data?.nama || 'UMKM'} terkirim & menunggu persetujuan Admin!`
    );
    form.value.nama = '';
    form.value.alamat = '';
    form.value.menuAndalan = '';
    form.value.noWa = '';
    form.value.googleMapsUrl = '';
    form.value.instagram = '';
    form.value.produkList = [
      { nama: '', harga: '' },
      { nama: '', harga: '' },
      { nama: '', harga: '' }
    ];
  } catch (err) {
    errorMsg.value = err.message || ('Gagal mendaftarkan mitra UMKM.');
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
            <h1 class="section-header__title">{{ t('mitra.title') }}</h1>
            <p class="section-header__desc">{{ t('mitra.desc') }}</p>
          </div>
          <RouterLink v-if="isMitra" to="/mitra/dashboard" class="btn btn--teal btn--sm">
            <LayoutDashboard :size="15" />
            {{ t('mitra.managePortalBtn') }}
          </RouterLink>
        </div>

        <div class="approval-flow-strip" v-reveal>
          <div class="approval-step">
            <span class="approval-step__icon"><FileCheck2 :size="16" /></span>
            <div>
              <strong class="mono">01 · {{ 'ISI FORMULIR' }}</strong>
              <p>{{ 'Lengkapi data usaha, diskon kupon, dan tautan Maps.' }}</p>
            </div>
          </div>
          <div class="approval-step">
            <span class="approval-step__icon approval-step__icon--warn"><ShieldCheck :size="16" /></span>
            <div>
              <strong class="mono">02 · {{ 'PERSETUJUAN ADMIN' }}</strong>
              <p>{{ 'Admin memeriksa keaslian usaha & lokasi sebelum disetujui.' }}</p>
            </div>
          </div>
          <div class="approval-step">
            <span class="approval-step__icon approval-step__icon--teal"><MapPin :size="16" /></span>
            <div>
              <strong class="mono">03 · {{ 'TAYANG DI PETA' }}</strong>
              <p>{{ 'Setelah disetujui, gerai langsung tampil di atlas & katalog.' }}</p>
            </div>
          </div>
        </div>

        <div v-if="createdUmkm" class="alert alert--warn" style="margin-bottom: 1.75rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <div>
              <strong style="display: inline-flex; align-items: center; gap: 0.45rem;">
                <Clock :size="18" />
                {{
                  `Pengajuan ${createdUmkm.nama} diterima — menunggu persetujuan Admin!`
                }}
              </strong>
              <p style="font-size: 0.88rem; margin-top: 0.3rem;">
                {{ 'Calon kode promo' }} <span class="mono">{{ createdUmkm.kodePromo }}</span>
                {{ 'untuk Ring-1' }}
                <strong>{{ createdUmkm.namaWisata }}</strong> ({{ createdUmkm.kabupaten }}).
                {{
                  'Gerai akan otomatis tampil di katalog & peta publik setelah disetujui oleh Admin.'
                }}
              </p>
            </div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <RouterLink v-if="isMitra" to="/mitra/dashboard" class="btn btn--teal btn--sm">
                {{ 'Pantau Status di Portal' }}
                <ArrowRight :size="14" />
              </RouterLink>
              <RouterLink v-else to="/login" class="btn btn--outline btn--sm">
                {{ 'Masuk Portal Mitra' }}
              </RouterLink>
            </div>
          </div>
        </div>

        <div class="mitra-layout">
          <form class="form-card" @submit.prevent="handleSubmit" style="display: grid; gap: 1.1rem;">
            <div>
              <h2 style="font-size: 1.5rem;">{{ t('mitra.formHeading') }}</h2>
            </div>

            <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="umkm-nama">
                  {{ 'Nama Gerai / Usaha *' }}
                </label>
                <input
                  id="umkm-nama"
                  v-model="form.nama"
                  type="text"
                  required
                  class="field__input"
                  :placeholder="'Contoh: Kopi Merapi Mbah Karto'"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-kategori">
                  {{ 'Kategori Usaha *' }}
                </label>
                <select id="umkm-kategori" v-model="form.kategori" class="field__select">
                  <option v-for="cat in UMKM_CATEGORIES" :key="cat" :value="cat">
                    {{ localizeUmkmCategory(cat) }}
                  </option>
                </select>
              </div>
            </div>

            <div class="field">
              <label class="field__label" for="umkm-wisata">
                {{ 'Destinasi Wisata Rujukan Ring-1 *' }}
              </label>
              <select
                id="umkm-wisata"
                v-model="form.wisataId"
                class="field__select"
                :disabled="loadingWisata"
              >
                <optgroup
                  v-for="group in groupedWisata"
                  :key="group.kabupaten"
                  :label="`${group.kabupaten} (${group.items.length} ${'destinasi'})`"
                >
                  <option v-for="w in group.items" :key="w.id" :value="w.id">
                    {{ w.nama }} — {{ w.koridor }}
                  </option>
                </optgroup>
              </select>
            </div>

            <div class="field">
              <label class="field__label" for="umkm-alamat">
                {{ 'Alamat Lengkap Gerai *' }}
              </label>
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
                <label class="field__label" for="umkm-menu">
                  {{ 'Menu / Produk Andalan *' }}
                </label>
                <input
                  id="umkm-menu"
                  v-model="form.menuAndalan"
                  type="text"
                  required
                  class="field__input"
                  :placeholder="'Contoh: Gudeg Kendil & Es Beras Kencur'"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-jam">
                  {{ 'Jam Operasional' }}
                </label>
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
                <label class="field__label" for="umkm-harga">
                  {{ 'Harga Rata-Rata (Rp)' }}
                </label>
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
                <label class="field__label" for="umkm-diskon">
                  {{ 'Diskon E-Kupon Wisatawan (%)' }}
                </label>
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
                <label class="field__label" for="umkm-wa">
                  {{ 'Nomor WhatsApp (10–15 digit) *' }}
                </label>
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
                <label class="field__label" for="umkm-maps">
                  {{ 'Tautan Google Maps *' }}
                </label>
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

            <div class="field">
              <label class="field__label" for="umkm-ig">
                Instagram / Media Sosial (opsional)
              </label>
              <input
                id="umkm-ig"
                v-model="form.instagram"
                type="text"
                class="field__input"
                placeholder="@namagerai atau https://instagram.com/namagerai"
              />
            </div>

            <div class="field" style="gap: 0.55rem;">
              <label class="field__label">
                Katalog Produk &amp; Daftar Harga (opsional, maks. 3 item)
              </label>
              <div
                v-for="(prod, idx) in form.produkList"
                :key="idx"
                class="form-grid-2"
              >
                <input
                  v-model="prod.nama"
                  type="text"
                  class="field__input"
                  :placeholder="`Nama produk ${idx + 1}`"
                />
                <input
                  v-model.number="prod.harga"
                  type="number"
                  min="0"
                  step="1000"
                  class="field__input"
                  placeholder="Harga (Rp)"
                />
              </div>
            </div>

            <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
              {{ submitting ? t('mitra.submittingBtn') : t('mitra.submitBtn') }}
            </button>
          </form>

          <aside style="display: flex; flex-direction: column; gap: 1rem;">
            <div>
              <h3 style="font-size: 1.35rem;">{{ t('mitra.previewHeading') }}</h3>
              <p style="font-size: 0.86rem; color: var(--ink-secondary); margin-top: 0.25rem;">
                {{ t('mitra.previewDesc') }}
              </p>
            </div>
            <div class="badge badge--warn" style="width: fit-content;">
              <Clock :size="12" />
              {{ 'Status Awal: Menunggu Persetujuan Admin' }}
            </div>

            <UmkmCard :umkm="previewUmkm" :context-destination="selectedWisata?.nama || 'Yogyakarta'" />
          </aside>
        </div>
      </div>
    </section>
  </div>
</template>
