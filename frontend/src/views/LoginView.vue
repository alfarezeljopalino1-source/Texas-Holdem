<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  Compass,
  Store,
  ShieldCheck,
  LogIn,
  UserPlus,
  CheckCircle2,
  MapPin,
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
    label: 'Rinda Aditia',
    email: 'rinda@uii.ac.id',
    pass: 'jogja123',
    role: 'Wisatawan',
    descId: 'Paspor perjalanan, daftar simpan & Travel Pass QR',
    descEn: 'Travel passport, saved places & QR Travel Pass',
    icon: Compass
  },
  {
    label: 'Ibu Lindu (Gudeg Wijilan)',
    email: 'mitra@wijilan.id',
    pass: 'mitra123',
    role: 'Mitra UMKM',
    descId: 'Kelola gerai, kode promo & pendaftaran UMKM baru',
    descEn: 'Manage outlets, promo codes & new UMKM entries',
    icon: Store
  },
  {
    label: 'Alfarezel Jopalino',
    email: 'admin@texasholdem.id',
    pass: 'admin123',
    role: 'Admin',
    descId: 'Moderasi verifikasi UMKM & manajemen reservasi',
    descEn: 'UMKM moderation & reservation operations',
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
    errorMsg.value = err.message || ('Gagal masuk ke akun.');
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
    router.replace(res?.user ? dashboardPath.value : '/paspor');
  } catch (err) {
    errorMsg.value = err.message || ('Pendaftaran gagal.');
  } finally {
    submitting.value = false;
  }
}

async function quickLogin(acc) {
  loginForm.value.email = acc.email;
  loginForm.value.password = acc.pass;
  await handleLogin();
}
</script>

<template>
  <div class="auth-portal">
    <!-- Left Full-Height Editorial Showcase (Distinct from Public Landing) -->
    <aside class="auth-portal__visual">
      <img
        src="/assets/images/wisata-obelix-hills.jpg"
        alt="Panorama Senja Yogyakarta"
        class="auth-portal__bg"
        @error="onImgError($event, '/assets/images/hero-jogja.jpg')"
      />
      <div class="auth-portal__scrim" aria-hidden="true"></div>

      <div class="auth-portal__visual-inner">
        <div class="auth-portal__top">
          <RouterLink to="/" class="btn btn--ghost-light btn--sm">
            <ArrowLeft :size="15" />
            Kembali ke Beranda
          </RouterLink>
        </div>

        <div class="auth-portal__copy">
          <div class="brand" style="margin-bottom: 1.5rem;">
            <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
            <div class="brand__text">
              <span class="brand__name" style="color: #ffffff;">Texas Holdem Tour</span>
              <span class="brand__sub" style="color: rgba(248, 246, 241, 0.72);">
                {{ 'Atlas Wisata Yogyakarta' }}
              </span>
            </div>
          </div>

          <h1 class="auth-portal__headline">
            {{ 'Satu ruang kerja untuk wisatawan, mitra UMKM, dan pengelola.' }}
          </h1>
          <p class="auth-portal__lead">
            {{
              'Masuk sesuai peran Anda untuk mengakses Paspor Travel Pass, mengelola profil gerai UMKM, atau memoderasi perjalanan lintas 5 kabupaten DIY.'
            }}
          </p>

          <ul class="auth-portal__pillars">
            <li>
              <Ticket :size="16" />
              <span>{{ 'Travel Pass QR & riwayat E-Kupon siap cetak PDF' }}</span>
            </li>
            <li>
              <Store :size="16" />
              <span>{{ 'Kelola gerai UMKM, menu andalan, dan kode diskon mandiri' }}</span>
            </li>
            <li>
              <MapPin :size="16" />
              <span>{{ 'Konsol verifikasi mitra dan koordinasi reservasi terpadu' }}</span>
            </li>
          </ul>
        </div>

        <div class="auth-portal__foot">
          <span>
            {{ '© 2026 Texas Holdem Tour · Daerah Istimewa Yogyakarta' }}
          </span>
        </div>
      </div>
    </aside>

    <!-- Right Clean Form Canvas -->
    <section class="auth-portal__form-col">
      <div class="auth-portal__form-box">
        <div class="auth-portal__mobile-bar">
          <RouterLink to="/" class="btn btn--outline btn--sm">
            <ArrowLeft :size="15" />
            Beranda
          </RouterLink>
        </div>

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
            {{ 'Masuk Akun' }}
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
            {{ 'Daftar Baru' }}
          </button>
        </div>

        <h2 class="auth-portal__title">
          {{
            activeTab === 'login'
              ? 'Masuk ke Ruang Kerja'
              : 'Buat Akun Baru'
          }}
        </h2>
        <p class="auth-portal__subtitle">
          {{
            activeTab === 'login'
              ? 'Anda akan diarahkan otomatis ke halaman dashboard sesuai peran akun.'
              : 'Pilih peran Wisatawan atau Mitra UMKM untuk mulai menggunakan fitur.'
          }}
        </p>

        <div v-if="errorMsg" class="alert alert--error" style="margin-top: 1rem;">{{ errorMsg }}</div>

        <form v-if="activeTab === 'login'" @submit.prevent="handleLogin" class="auth-form">
          <div class="field">
            <label class="field__label" for="login-email">Email</label>
            <input
              id="login-email"
              v-model="loginForm.email"
              type="email"
              required
              autocomplete="email"
              class="field__input"
              placeholder="nama@email.com"
            />
          </div>

          <div class="field">
            <label class="field__label" for="login-pass">{{ 'Kata Sandi' }}</label>
            <input
              id="login-pass"
              v-model="loginForm.password"
              type="password"
              required
              autocomplete="current-password"
              class="field__input"
              placeholder="••••••••"
            />
          </div>

          <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
            <LogIn :size="16" />
            {{ submitting ? ('Memproses...') : 'Masuk Sekarang' }}
          </button>
        </form>

        <form v-else @submit.prevent="handleRegister" class="auth-form">
          <div class="field">
            <label class="field__label" for="reg-nama">{{ 'Nama Lengkap' }}</label>
            <input
              id="reg-nama"
              v-model="regForm.nama"
              type="text"
              required
              class="field__input"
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
                class="field__input"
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
                class="field__input"
                placeholder="081234567890"
              />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label class="field__label" for="reg-role">{{ 'Peran Akun' }}</label>
              <select id="reg-role" v-model="regForm.role" class="field__select">
                <option value="Wisatawan">{{ 'Wisatawan' }}</option>
                <option value="Mitra UMKM">{{ 'Mitra UMKM' }}</option>
              </select>
            </div>

            <div class="field">
              <label class="field__label" for="reg-kota">{{ 'Kota Asal' }}</label>
              <input
                id="reg-kota"
                v-model="regForm.kotaAsal"
                type="text"
                class="field__input"
                placeholder="Yogyakarta"
              />
            </div>
          </div>

          <div class="field">
            <label class="field__label" for="reg-pass">{{ 'Kata Sandi (min. 6 karakter)' }}</label>
            <input
              id="reg-pass"
              v-model="regForm.password"
              type="password"
              required
              minlength="6"
              class="field__input"
              placeholder="••••••••"
            />
          </div>

          <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
            <CheckCircle2 :size="16" />
            {{ submitting ? ('Mendaftarkan...') : 'Buat Akun & Masuk' }}
          </button>
        </form>

        <!-- Quick Demo Login Switcher -->
        <div class="auth-demo-box">
          <div class="auth-demo-box__label">
            {{ 'Akses Demo Cepat (1 Klik Langsung Masuk)' }}
          </div>
          <div class="demo-accounts">
            <button
              v-for="acc in demoAccounts"
              :key="acc.email"
              type="button"
              class="demo-account-btn"
              @click="quickLogin(acc)"
            >
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span class="demo-account-btn__icon">
                  <component :is="acc.icon" :size="16" />
                </span>
                <div>
                  <div style="font-weight: 700; font-size: 0.9rem; color: var(--ink-slate);">
                    {{ acc.label }}
                  </div>
                  <div style="font-size: 0.78rem; color: var(--ink-secondary);">
                    {{ acc.descId }}
                  </div>
                </div>
              </div>
              <span class="badge badge--terracotta">{{ acc.role }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
