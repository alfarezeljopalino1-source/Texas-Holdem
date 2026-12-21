<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Store,
  ShieldCheck,
  LogIn,
  UserPlus,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Ticket
} from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';
import { onImgError } from '../utils/format';

const route = useRoute();
const router = useRouter();
const { dashboardPath, login, register } = useAuth();
const { showToast } = useToast();

const activeTab = ref('login');
const showLoginPass = ref(false);
const showRegPass = ref(false);
const loginForm = ref({ email: '', password: '' });
const regForm = ref({
  nama: '',
  email: '',
  password: '',
  noWa: '',
  kotaAsal: 'Yogyakarta',
  role: 'Wisatawan'
});

const submitting = ref(false);
const errorMsg = ref('');

const demoAccounts = [
  {
    key: 'wisatawan',
    label: 'Dimas Pratama',
    email: 'dimas@uii.ac.id',
    pass: 'jogja123',
    role: 'Wisatawan',
    note: 'Paspor & QR Pass',
    icon: Compass
  },
  {
    key: 'mitra',
    label: 'Ibu Lindu',
    email: 'mitra@wijilan.id',
    pass: 'mitra123',
    role: 'Mitra UMKM',
    note: 'Gerai & e-kupon',
    icon: Store
  },
  {
    key: 'admin',
    label: 'Alfarezel J.',
    email: 'admin@texasholdem.id',
    pass: 'admin123',
    role: 'Admin',
    note: 'Moderasi & akun',
    icon: ShieldCheck
  }
];

function resolvePostLoginDestination() {
  const redir = typeof route.query.redirect === 'string' ? route.query.redirect : '';
  if (redir && redir.startsWith('/') && redir !== '/login') {
    return redir;
  }
  return dashboardPath.value;
}

async function handleLogin() {
  errorMsg.value = '';
  submitting.value = true;
  try {
    const res = await login(loginForm.value);
    showToast(`Selamat datang, ${res.user?.nama || ''}!`);
    router.replace(resolvePostLoginDestination());
  } catch (err) {
    errorMsg.value = err.message || 'Gagal masuk ke akun.';
  } finally {
    submitting.value = false;
  }
}

async function handleRegister() {
  errorMsg.value = '';
  submitting.value = true;
  try {
    const res = await register(regForm.value);
    showToast('Akun berhasil dibuat!');
    router.replace(res?.user ? resolvePostLoginDestination() : '/paspor');
  } catch (err) {
    errorMsg.value = err.message || 'Pendaftaran gagal.';
  } finally {
    submitting.value = false;
  }
}

async function quickLogin(acc) {
  loginForm.value.email = acc.email;
  loginForm.value.password = acc.pass;
  await handleLogin();
}

onMounted(() => {
  if (route.query.tab === 'register') {
    activeTab.value = 'register';
  }
});
</script>

<template>
  <div class="auth-gate">
    <aside class="auth-gate__visual">
      <img
        src="/assets/images/wisata-obelix-hills.jpg"
        alt="Panorama Senja Yogyakarta"
        class="auth-gate__bg"
        @error="onImgError($event, '/assets/images/hero-jogja.jpg')"
      />
      <div class="auth-gate__scrim" aria-hidden="true"></div>

      <svg class="auth-gate__contours" viewBox="0 0 640 900" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-80 210 C120 140, 260 280, 460 190 C560 145, 620 90, 720 120" stroke="rgba(215,174,122,0.18)" stroke-width="1.2" />
        <path d="M-60 250 C140 185, 290 325, 480 235 C580 190, 640 140, 740 165" stroke="rgba(248,246,241,0.1)" stroke-width="1" />
        <path d="M-90 710 C110 610, 290 780, 500 660 C600 605, 660 560, 740 590" stroke="rgba(215,174,122,0.16)" stroke-width="1.2" />
        <path d="M-70 760 C130 665, 310 830, 520 710 C620 655, 680 610, 750 635" stroke="rgba(248,246,241,0.09)" stroke-width="1" />
        <circle cx="520" cy="180" r="145" stroke="rgba(215,174,122,0.11)" stroke-width="1" stroke-dasharray="4 7" />
        <circle cx="520" cy="180" r="96" stroke="rgba(248,246,241,0.09)" stroke-width="1" />
      </svg>

      <div class="auth-gate__visual-inner">
        <div class="auth-gate__top">
          <RouterLink to="/" class="auth-gate__back">
            <ArrowLeft :size="15" />
            <span>Kembali ke Beranda</span>
          </RouterLink>
          <span class="auth-gate__coords mono">7.7829° S · 110.3671° E</span>
        </div>

        <div class="auth-gate__story">
          <div class="brand brand--static auth-gate__brand">
            <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo auth-gate__logo" />
            <div class="brand__text">
              <span class="brand__name" style="color: #f8f6f1; font-size: 1.2rem;">Texas Holdem Tour</span>
              <span class="brand__sub" style="color: #d7ae7a;">Daerah Istimewa Yogyakarta</span>
            </div>
          </div>

          <h1 class="auth-gate__headline">
            Gerbang perjalanan menuju lima wilayah istimewa Yogyakarta.
          </h1>
          <p class="auth-gate__lead">
            Akses Paspor QR lintas perangkat, kelola gerai &amp; verifikasi e-kupon 1× pakai, atau atur seluruh ekosistem mitra dalam satu ruang kerja.
          </p>

          <div class="auth-pass-peek" aria-hidden="true">
            <div class="auth-pass-peek__left">
              <div class="auth-pass-peek__tag">
                <Ticket :size="13" />
                <span>Kartu Akses Terpadu</span>
              </div>
              <strong>Paket Multi-Wisata &amp; E-Kupon</strong>
              <span class="auth-pass-peek__meta mono">Kota Jogja · Sleman · Bantul · GK · KP</span>
            </div>
            <div class="auth-pass-peek__stamp">
              <span class="mono">DIY</span>
              <small>RESMI</small>
            </div>
          </div>
        </div>

        <div class="auth-gate__stats">
          <div class="auth-gate__stat">
            <strong class="mono">75</strong>
            <span>Destinasi</span>
          </div>
          <span class="auth-gate__stat-sep" aria-hidden="true"></span>
          <div class="auth-gate__stat">
            <strong class="mono">72</strong>
            <span>UMKM Mitra</span>
          </div>
          <span class="auth-gate__stat-sep" aria-hidden="true"></span>
          <div class="auth-gate__stat">
            <strong class="mono">14</strong>
            <span>Paket Rute</span>
          </div>
          <span class="auth-gate__copy-right">© 2026</span>
        </div>
      </div>
    </aside>

    <section class="auth-gate__panel">
      <div class="auth-gate__panel-inner">
        <div class="auth-gate__mobile-bar">
          <RouterLink to="/" class="btn btn--outline btn--sm">
            <ArrowLeft :size="15" />
            Beranda
          </RouterLink>
          <span class="auth-gate__mobile-brand">Texas Holdem Tour</span>
        </div>

        <div class="auth-folio">
          <div class="auth-folio__top">
            <div class="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'login'"
                class="auth-tab"
                :class="{ 'is-active': activeTab === 'login' }"
                @click="activeTab = 'login'; errorMsg = ''"
              >
                <LogIn :size="15" />
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'register'"
                class="auth-tab"
                :class="{ 'is-active': activeTab === 'register' }"
                @click="activeTab = 'register'; errorMsg = ''"
              >
                <UserPlus :size="15" />
                Daftar Baru
              </button>
            </div>
          </div>

          <header class="auth-folio__head">
            <h2 class="auth-folio__title">
              {{ activeTab === 'login' ? 'Selamat datang kembali' : 'Buat akun baru' }}
            </h2>
            <p class="auth-folio__sub">
              {{
                activeTab === 'login'
                  ? 'Sistem akan membuka dashboard otomatis sesuai peran akun Anda.'
                  : 'Pilih peran di bawah untuk mulai memakai portal.'
              }}
            </p>
          </header>

          <div class="auth-hybrid-note">
            <Info :size="14" class="auth-hybrid-note__icon" />
            <span>
              Untuk memesan paket wisata dan menerima e-kupon 1× pakai, silakan <strong>masuk atau daftar akun</strong> terlebih dahulu.
            </span>
          </div>

          <div v-if="errorMsg" class="alert alert--error" style="margin-top: 0.75rem;">{{ errorMsg }}</div>

          <form v-if="activeTab === 'login'" class="auth-form auth-folio__form" @submit.prevent="handleLogin">
            <div class="field">
              <label class="field__label" for="login-email">Alamat email</label>
              <input
                id="login-email"
                v-model="loginForm.email"
                type="email"
                required
                autocomplete="email"
                class="field__input auth-input"
                placeholder="nama@email.com"
              />
            </div>

            <div class="field">
              <label class="field__label" for="login-pass">Kata sandi</label>
              <div class="password-field">
                <input
                  id="login-pass"
                  v-model="loginForm.password"
                  :type="showLoginPass ? 'text' : 'password'"
                  required
                  autocomplete="current-password"
                  class="field__input auth-input password-field__input"
                  placeholder="Masukkan kata sandi"
                />
                <button
                  type="button"
                  class="password-field__toggle"
                  :aria-label="showLoginPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  @click="showLoginPass = !showLoginPass"
                >
                  <EyeOff v-if="showLoginPass" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </div>
            </div>

            <button type="submit" class="auth-submit-btn" :disabled="submitting">
              <span>{{ submitting ? 'Memproses...' : 'Masuk ke Ruang Kerja' }}</span>
              <ArrowRight :size="17" />
            </button>
          </form>

          <form v-else class="auth-form auth-folio__form" @submit.prevent="handleRegister">
            <div class="auth-role-picker" role="radiogroup" aria-label="Pilih peran akun">
              <button
                type="button"
                role="radio"
                :aria-checked="regForm.role === 'Wisatawan'"
                class="auth-role-card"
                :class="{ 'is-selected': regForm.role === 'Wisatawan' }"
                @click="regForm.role = 'Wisatawan'"
              >
                <Compass :size="17" />
                <div>
                  <strong>Wisatawan</strong>
                  <span>Paspor &amp; riwayat</span>
                </div>
              </button>
              <button
                type="button"
                role="radio"
                :aria-checked="regForm.role === 'Mitra UMKM'"
                class="auth-role-card"
                :class="{ 'is-selected': regForm.role === 'Mitra UMKM' }"
                @click="regForm.role = 'Mitra UMKM'"
              >
                <Store :size="17" />
                <div>
                  <strong>Mitra UMKM</strong>
                  <span>Gerai &amp; kupon</span>
                </div>
              </button>
            </div>

            <div class="field">
              <label class="field__label" for="reg-nama">Nama lengkap</label>
              <input
                id="reg-nama"
                v-model="regForm.nama"
                type="text"
                required
                class="field__input auth-input"
                placeholder="Naufal Hakim"
              />
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="reg-email">Email</label>
                <input
                  id="reg-email"
                  v-model="regForm.email"
                  type="email"
                  required
                  autocomplete="email"
                  class="field__input auth-input"
                  placeholder="nama@email.com"
                />
              </div>

              <div class="field">
                <label class="field__label" for="reg-wa">WhatsApp</label>
                <input
                  id="reg-wa"
                  v-model="regForm.noWa"
                  type="tel"
                  required
                  class="field__input auth-input"
                  placeholder="081234567890"
                />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="reg-kota">Kota asal</label>
                <input
                  id="reg-kota"
                  v-model="regForm.kotaAsal"
                  type="text"
                  class="field__input auth-input"
                  placeholder="Yogyakarta"
                />
              </div>

              <div class="field">
                <label class="field__label" for="reg-pass">Kata sandi (min. 6)</label>
                <div class="password-field">
                  <input
                    id="reg-pass"
                    v-model="regForm.password"
                    :type="showRegPass ? 'text' : 'password'"
                    required
                    minlength="6"
                    autocomplete="new-password"
                    class="field__input auth-input password-field__input"
                    placeholder="Min. 6 karakter"
                  />
                  <button
                    type="button"
                    class="password-field__toggle"
                    :aria-label="showRegPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                    @click="showRegPass = !showRegPass"
                  >
                    <EyeOff v-if="showRegPass" :size="16" />
                    <Eye v-else :size="16" />
                  </button>
                </div>
              </div>
            </div>

            <button type="submit" class="auth-submit-btn" :disabled="submitting">
              <CheckCircle2 :size="17" />
              <span>{{ submitting ? 'Mendaftarkan...' : 'Buat Akun & Masuk' }}</span>
            </button>
          </form>

          <div class="auth-demo-strip">
            <div class="auth-demo-strip__divider">
              <span>Akses demo cepat · 1 klik masuk</span>
            </div>
            <div class="auth-demo-grid">
              <button
                v-for="acc in demoAccounts"
                :key="acc.email"
                type="button"
                class="auth-demo-tile"
                :class="`auth-demo-tile--${acc.key}`"
                @click="quickLogin(acc)"
              >
                <span class="auth-demo-tile__icon">
                  <component :is="acc.icon" :size="15" />
                </span>
                <strong class="auth-demo-tile__role">{{ acc.role }}</strong>
                <span class="auth-demo-tile__name">{{ acc.label }}</span>
                <span class="auth-demo-tile__note">{{ acc.note }}</span>
              </button>
            </div>
          </div>
        </div>

        <p class="auth-gate__attribution">
          Kemitraan Disperindagkop UKM DIY · Didukung Pemda DIY · Kelompok 8 Informatika UII
        </p>
      </div>
    </section>
  </div>
</template>
