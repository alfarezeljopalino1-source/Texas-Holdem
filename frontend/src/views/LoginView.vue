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
  Globe,
  CheckCircle2,
  MapPin,
  Ticket
} from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import { onImgError } from '../utils/format';

const route = useRoute();
const router = useRouter();
const { dashboardPath, login, register } = useAuth();
const { locale, toggleLocale, isEn } = useI18n();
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
    showToast(isEn.value ? `Welcome back, ${res.user?.nama || ''}!` : `Selamat datang, ${res.user?.nama || ''}!`);
    router.replace(resolvePostLoginDestination());
  } catch (err) {
    errorMsg.value = err.message || (isEn.value ? 'Sign in failed.' : 'Gagal masuk ke akun.');
  } finally {
    submitting.value = false;
  }
}

async function handleRegister() {
  errorMsg.value = '';
  submitting.value = true;
  try {
    const res = await register(regForm.value);
    showToast(isEn.value ? 'Account created! Redirecting to your workspace.' : 'Akun berhasil dibuat!');
    router.replace(res?.user ? dashboardPath.value : '/paspor');
  } catch (err) {
    errorMsg.value = err.message || (isEn.value ? 'Registration failed.' : 'Pendaftaran gagal.');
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
            {{ isEn ? 'Back to Atlas' : 'Kembali ke Beranda' }}
          </RouterLink>

          <button
            type="button"
            class="nav-lang-btn nav-lang-btn--light"
            @click="toggleLocale"
          >
            <Globe :size="14" />
            <span>{{ locale.toUpperCase() }}</span>
          </button>
        </div>

        <div class="auth-portal__copy">
          <div class="brand" style="margin-bottom: 1.5rem;">
            <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
            <div class="brand__text">
              <span class="brand__name" style="color: #ffffff;">Texas Holdem Tour</span>
              <span class="brand__sub" style="color: rgba(248, 246, 241, 0.72);">
                {{ isEn ? 'Yogyakarta Travel Atlas' : 'Atlas Wisata Yogyakarta' }}
              </span>
            </div>
          </div>

          <h1 class="auth-portal__headline">
            {{ isEn ? 'One workspace for travelers, local merchants, and curators.' : 'Satu ruang kerja untuk wisatawan, mitra UMKM, dan pengelola.' }}
          </h1>
          <p class="auth-portal__lead">
            {{
              isEn
                ? 'Sign in to access your dedicated Travel Pass, manage your Ring-1 merchant profile, or oversee corridor reservations across all 5 regencies.'
                : 'Masuk sesuai peran Anda untuk mengakses Paspor Travel Pass, mengelola profil gerai UMKM, atau memoderasi perjalanan lintas 5 kabupaten DIY.'
            }}
          </p>

          <ul class="auth-portal__pillars">
            <li>
              <Ticket :size="16" />
              <span>{{ isEn ? 'QR Travel Pass & E-Coupon history ready to print' : 'Travel Pass QR & riwayat E-Kupon siap cetak PDF' }}</span>
            </li>
            <li>
              <Store :size="16" />
              <span>{{ isEn ? 'Direct UMKM outlet & discount code management' : 'Kelola gerai UMKM, menu andalan, dan kode diskon mandiri' }}</span>
            </li>
            <li>
              <MapPin :size="16" />
              <span>{{ isEn ? 'Real-time corridor & Ring-1 verification console' : 'Konsol verifikasi mitra dan koordinasi reservasi terpadu' }}</span>
            </li>
          </ul>
        </div>

        <div class="auth-portal__foot">
          <span>
            {{ isEn ? '© 2026 Texas Holdem Tour · Special Region of Yogyakarta' : '© 2026 Texas Holdem Tour · Daerah Istimewa Yogyakarta' }}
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
            {{ isEn ? 'Home' : 'Beranda' }}
          </RouterLink>
          <button type="button" class="nav-lang-btn" @click="toggleLocale">
            <Globe :size="14" />
            <span>{{ locale.toUpperCase() }}</span>
          </button>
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
            {{ isEn ? 'Sign In' : 'Masuk Akun' }}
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
            {{ isEn ? 'Create Account' : 'Daftar Baru' }}
          </button>
        </div>

        <h2 class="auth-portal__title">
          {{
            activeTab === 'login'
              ? isEn
                ? 'Welcome back'
                : 'Masuk ke Ruang Kerja'
              : isEn
                ? 'Create your account'
                : 'Buat Akun Baru'
          }}
        </h2>
        <p class="auth-portal__subtitle">
          {{
            activeTab === 'login'
              ? isEn
                ? 'You will be redirected to your role workspace automatically.'
                : 'Anda akan diarahkan otomatis ke halaman dashboard sesuai peran akun.'
              : isEn
                ? 'Choose Traveler or UMKM Partner role to get started.'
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
            <label class="field__label" for="login-pass">{{ isEn ? 'Password' : 'Kata Sandi' }}</label>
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
            {{ submitting ? (isEn ? 'Signing in...' : 'Memproses...') : isEn ? 'Sign In to Workspace' : 'Masuk Sekarang' }}
          </button>
        </form>

        <form v-else @submit.prevent="handleRegister" class="auth-form">
          <div class="field">
            <label class="field__label" for="reg-nama">{{ isEn ? 'Full Name' : 'Nama Lengkap' }}</label>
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
              <label class="field__label" for="reg-role">{{ isEn ? 'Account Role' : 'Peran Akun' }}</label>
              <select id="reg-role" v-model="regForm.role" class="field__select">
                <option value="Wisatawan">{{ isEn ? 'Traveler (Wisatawan)' : 'Wisatawan' }}</option>
                <option value="Mitra UMKM">{{ isEn ? 'UMKM Partner' : 'Mitra UMKM' }}</option>
              </select>
            </div>

            <div class="field">
              <label class="field__label" for="reg-kota">{{ isEn ? 'City of Origin' : 'Kota Asal' }}</label>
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
            <label class="field__label" for="reg-pass">{{ isEn ? 'Password (min. 6 chars)' : 'Kata Sandi (min. 6 karakter)' }}</label>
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
            {{ submitting ? (isEn ? 'Creating account...' : 'Mendaftarkan...') : isEn ? 'Register & Enter Workspace' : 'Buat Akun & Masuk' }}
          </button>
        </form>

        <!-- Quick Demo Login Switcher -->
        <div class="auth-demo-box">
          <div class="auth-demo-box__label">
            {{ isEn ? 'Quick Demo Access (1-Click Sign In)' : 'Akses Demo Cepat (1 Klik Langsung Masuk)' }}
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
                    {{ isEn ? acc.descEn : acc.descId }}
                  </div>
                </div>
              </div>
              <span class="badge badge--terracotta">
                {{
                  isEn
                    ? acc.role === 'Wisatawan'
                      ? 'Traveler'
                      : acc.role === 'Mitra UMKM'
                        ? 'UMKM Partner'
                        : 'Admin'
                    : acc.role
                }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
