<script setup>
import { ref, computed, onMounted } from 'vue';
import { Clock, ArrowRight, LayoutDashboard, ShieldCheck, FileCheck2, MapPin } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';
import { useI18n } from '../composables/useI18n';
import UmkmCard from '../components/UmkmCard.vue';

const { isMitra } = useAuth();
const { showToast } = useToast();
const { t, isEn, localizeUmkmCategory } = useI18n();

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
  nama: form.value.nama || (isEn.value ? 'Your UMKM Outlet Name' : 'Nama Gerai UMKM Anda'),
  kategori: form.value.kategori,
  kabupaten: selectedWisata.value?.kabupaten || 'Kota Yogyakarta',
  namaWisata: selectedWisata.value?.nama || 'Keraton Yogyakarta',
  jarakMeter: 380,
  jarakKm: 0.38,
  walkingMinutes: 5,
  alamat: form.value.alamat || (isEn.value ? 'Complete address near tourist gate' : 'Alamat lengkap gerai di lingkar wisata'),
  menuAndalan: form.value.menuAndalan || (isEn.value ? 'Signature dish or handcrafted product' : 'Menu / produk unggulan khas gerai'),
  hargaRataRata: Number(form.value.hargaRataRata) || 25000,
  diskonKupon: `${Number(form.value.diskonKupon) || 15}%`,
  kodePromo: `${(form.value.nama || 'MITRA').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA'}${Number(form.value.diskonKupon) || 15}`,
  jamBuka: form.value.jamBuka || '08.00 - 20.00 WIB',
  noWa: form.value.noWa || '6281227001101',
  gambar: FALLBACK_IMAGES[form.value.kategori] || FALLBACK_IMAGES.Kuliner,
  googleMapsUrl: form.value.googleMapsUrl || 'https://maps.google.com/?q=-7.8052,110.3642',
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
    errorMsg.value = isEn.value
      ? 'WhatsApp number must contain 10–15 digits.'
      : 'Nomor WhatsApp harus terdiri dari 10–15 digit angka.';
    return;
  }
  if (!/^https?:\/\//i.test(String(form.value.googleMapsUrl).trim())) {
    errorMsg.value = isEn.value
      ? 'Google Maps link must start with http:// or https://.'
      : 'Tautan Google Maps wajib diawali http:// atau https://.';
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
    showToast(
      isEn.value
        ? `${res.data?.nama || 'UMKM'} submitted and awaiting Admin approval!`
        : `Pendaftaran ${res.data?.nama || 'UMKM'} terkirim & menunggu persetujuan Admin!`
    );
    form.value.nama = '';
    form.value.alamat = '';
    form.value.menuAndalan = '';
    form.value.noWa = '';
    form.value.googleMapsUrl = '';
  } catch (err) {
    errorMsg.value = err.message || (isEn.value ? 'Failed to register UMKM partner.' : 'Gagal mendaftarkan mitra UMKM.');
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
              <strong class="mono">01 · {{ isEn ? 'SUBMIT DETAILS' : 'ISI FORMULIR' }}</strong>
              <p>{{ isEn ? 'Fill in business info, promo discount, and map pin.' : 'Lengkapi data usaha, diskon kupon, dan tautan Maps.' }}</p>
            </div>
          </div>
          <div class="approval-step">
            <span class="approval-step__icon approval-step__icon--warn"><ShieldCheck :size="16" /></span>
            <div>
              <strong class="mono">02 · {{ isEn ? 'ADMIN REVIEW' : 'PERSETUJUAN ADMIN' }}</strong>
              <p>{{ isEn ? 'Our team verifies authenticity before publishing.' : 'Admin memeriksa keaslian usaha & lokasi sebelum disetujui.' }}</p>
            </div>
          </div>
          <div class="approval-step">
            <span class="approval-step__icon approval-step__icon--teal"><MapPin :size="16" /></span>
            <div>
              <strong class="mono">03 · {{ isEn ? 'GO LIVE' : 'TAYANG DI PETA' }}</strong>
              <p>{{ isEn ? 'Once approved, your card appears on nearby landmarks.' : 'Setelah disetujui, gerai langsung tampil di atlas & katalog.' }}</p>
            </div>
          </div>
        </div>

        <div v-if="createdUmkm" class="alert alert--warn" style="margin-bottom: 1.75rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <div>
              <strong style="display: inline-flex; align-items: center; gap: 0.45rem;">
                <Clock :size="18" />
                {{
                  isEn
                    ? `Submission for ${createdUmkm.nama} received — awaiting Admin approval!`
                    : `Pengajuan ${createdUmkm.nama} diterima — menunggu persetujuan Admin!`
                }}
              </strong>
              <p style="font-size: 0.88rem; margin-top: 0.3rem;">
                {{ isEn ? 'Draft promo code' : 'Calon kode promo' }} <span class="mono">{{ createdUmkm.kodePromo }}</span>
                {{ isEn ? 'for Ring-1' : 'untuk Ring-1' }}
                <strong>{{ createdUmkm.namaWisata }}</strong> ({{ createdUmkm.kabupaten }}).
                {{
                  isEn
                    ? 'Your outlet will appear on the public map and catalog once approved by an Admin.'
                    : 'Gerai akan otomatis tampil di katalog & peta publik setelah disetujui oleh Admin.'
                }}
              </p>
            </div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <RouterLink v-if="isMitra" to="/mitra/dashboard" class="btn btn--teal btn--sm">
                {{ isEn ? 'Track Status in Portal' : 'Pantau Status di Portal' }}
                <ArrowRight :size="14" />
              </RouterLink>
              <RouterLink v-else to="/login" class="btn btn--outline btn--sm">
                {{ isEn ? 'Sign In to Partner Portal' : 'Masuk Portal Mitra' }}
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
                  {{ isEn ? 'Outlet / Business Name *' : 'Nama Gerai / Usaha *' }}
                </label>
                <input
                  id="umkm-nama"
                  v-model="form.nama"
                  type="text"
                  required
                  class="field__input"
                  :placeholder="isEn ? 'E.g. Kopi Merapi Mbah Karto' : 'Contoh: Kopi Merapi Mbah Karto'"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-kategori">
                  {{ isEn ? 'Business Category *' : 'Kategori Usaha *' }}
                </label>
                <select id="umkm-kategori" v-model="form.kategori" class="field__select">
                  <option value="Kuliner">{{ localizeUmkmCategory('Kuliner') }}</option>
                  <option value="Kerajinan">{{ localizeUmkmCategory('Kerajinan') }}</option>
                  <option value="Oleh-oleh">{{ localizeUmkmCategory('Oleh-oleh') }}</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label class="field__label" for="umkm-wisata">
                {{ isEn ? 'Nearest Ring-1 Destination *' : 'Destinasi Wisata Rujukan Ring-1 *' }}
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
                  :label="`${group.kabupaten} (${group.items.length} ${isEn ? 'destinations' : 'destinasi'})`"
                >
                  <option v-for="w in group.items" :key="w.id" :value="w.id">
                    {{ w.nama }} — {{ w.koridor }}
                  </option>
                </optgroup>
              </select>
            </div>

            <div class="field">
              <label class="field__label" for="umkm-alamat">
                {{ isEn ? 'Full Outlet Address *' : 'Alamat Lengkap Gerai *' }}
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
                  {{ isEn ? 'Signature Menu / Product *' : 'Menu / Produk Andalan *' }}
                </label>
                <input
                  id="umkm-menu"
                  v-model="form.menuAndalan"
                  type="text"
                  required
                  class="field__input"
                  :placeholder="isEn ? 'E.g. Gudeg Kendil & Ginger Herb Drink' : 'Contoh: Gudeg Kendil & Es Beras Kencur'"
                />
              </div>

              <div class="field">
                <label class="field__label" for="umkm-jam">
                  {{ isEn ? 'Opening Hours' : 'Jam Operasional' }}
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
                  {{ isEn ? 'Average Price (IDR)' : 'Harga Rata-Rata (Rp)' }}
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
                  {{ isEn ? 'Traveler E-Coupon Discount (%)' : 'Diskon E-Kupon Wisatawan (%)' }}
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
                  {{ isEn ? 'WhatsApp Number (10–15 digits) *' : 'Nomor WhatsApp (10–15 digit) *' }}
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
                  {{ isEn ? 'Google Maps Link *' : 'Tautan Google Maps *' }}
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
              {{ isEn ? 'Initial Status: Pending Admin Approval' : 'Status Awal: Menunggu Persetujuan Admin' }}
            </div>

            <UmkmCard :umkm="previewUmkm" :context-destination="selectedWisata?.nama || 'Yogyakarta'" />
          </aside>
        </div>
      </div>
    </section>
  </div>
</template>
