<script setup>
import { ref, nextTick, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Store,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck
} from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';
import { onImgError } from '../utils/format';

const route = useRoute();
const router = useRouter();
const { dashboardPath, getAuthConfig, login, loginWithGoogle, register } = useAuth();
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
const infoMsg = ref('');
const googleEnabled = ref(false);
const googleClientId = ref('');
const googleReady = ref(false);
const googleBtnRef = ref(null);
let lastGoogleWidth = 0;
let resizeTimer = null;

function resolvePostLoginDestination() {
  const redir = typeof route.query.redirect === 'string' ? route.query.redirect : '';
  if (redir && redir.startsWith('/') && redir !== '/login') {
    return redir;
  }
  return dashboardPath.value;
}

async function handleLogin() {
  errorMsg.value = '';
  infoMsg.value = '';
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
  infoMsg.value = '';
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

async function handleGoogleCredential(response) {
  if (!response?.credential) {
    errorMsg.value = 'Respon login Google tidak lengkap.';
    return;
  }
  errorMsg.value = '';
  infoMsg.value = '';
  submitting.value = true;
  try {
    const chosenRole = activeTab.value === 'register' ? regForm.value.role : 'Wisatawan';
    const res = await loginWithGoogle({ credential: response.credential, role: chosenRole });
    showToast(
      res.isNewUser
        ? `Akun Google terdaftar! Selamat datang, ${res.user?.nama || ''}.`
        : `Selamat datang kembali, ${res.user?.nama || ''}!`
    );
    router.replace(resolvePostLoginDestination());
  } catch (err) {
    errorMsg.value = err.message || 'Gagal masuk dengan Google.';
  } finally {
    submitting.value = false;
  }
}

function loadGoogleScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-google-gsi="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.id)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = '1';
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function measureGoogleWidth() {
  if (!googleBtnRef.value) return 360;
  const rectWidth = Math.floor(googleBtnRef.value.getBoundingClientRect().width || googleBtnRef.value.clientWidth || 0);
  if (!rectWidth) return 360;
  return Math.min(400, Math.max(220, rectWidth));
}

async function renderGoogleButton(force = false) {
  if (!googleEnabled.value || !googleClientId.value || !googleBtnRef.value) return;
  const loaded = await loadGoogleScript();
  if (!loaded || !googleBtnRef.value) return;
  const width = measureGoogleWidth();
  if (!force && googleReady.value && Math.abs(width - lastGoogleWidth) < 4) return;
  lastGoogleWidth = width;
  window.google.accounts.id.initialize({
    client_id: googleClientId.value,
    callback: handleGoogleCredential,
    auto_select: false
  });
  googleBtnRef.value.innerHTML = '';
  window.google.accounts.id.renderButton(googleBtnRef.value, {
    theme: 'outline',
    size: 'large',
    shape: 'rectangular',
    text: 'continue_with',
    logo_alignment: 'center',
    width
  });
  googleReady.value = true;
}

function handleResize() {
  if (!googleEnabled.value) return;
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    renderGoogleButton(false);
  }, 140);
}

function handleGoogleUnavailable() {
  errorMsg.value = '';
  infoMsg.value =
    'Login Google belum aktif. Isi GOOGLE_CLIENT_ID dari Google Cloud Console di file .env lalu restart server.';
}

watch(activeTab, () => {
  errorMsg.value = '';
  infoMsg.value = '';
  if (googleEnabled.value) {
    nextTick(() => renderGoogleButton(true));
  }
});

onMounted(async () => {
  if (route.query.tab === 'register') {
    activeTab.value = 'register';
  }
  window.addEventListener('resize', handleResize);
  const cfg = await getAuthConfig();
  googleEnabled.value = Boolean(cfg.googleEnabled && cfg.googleClientId);
  googleClientId.value = cfg.googleClientId || '';
  if (googleEnabled.value) {
    await nextTick();
    await renderGoogleButton(true);
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  if (resizeTimer) window.clearTimeout(resizeTimer);
});
</script>

<template>
  <div class="auth-gate">
    <aside class="auth-gate__visual">
      <img
        src="/assets/images/wisata-obelix-hills.jpg"
        alt="Panorama senja perbukitan Yogyakarta"
        class="auth-gate__bg"
        @error="onImgError($event, '/assets/images/hero-jogja.jpg')"
      />
      <div class="auth-gate__scrim" aria-hidden="true"></div>

      <div class="auth-gate__visual-inner">
        <div class="auth-gate__visual-top">
          <RouterLink to="/" class="auth-gate__back">
            <ArrowLeft :size="15" />
            <span>Kembali ke Beranda</span>
          </RouterLink>
        </div>

        <div class="auth-gate__story">
          <div class="auth-gate__brand">
            <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="auth-gate__logo" />
            <div class="auth-gate__brand-text">
              <span class="auth-gate__brand-name">Texas Holdem Tour</span>
              <span class="auth-gate__brand-sub">Daerah Istimewa Yogyakarta</span>
            </div>
          </div>

          <h1 class="auth-gate__headline">
            Satu pintu menuju perjalanan lima wilayah Yogyakarta.
          </h1>

          <p class="auth-gate__summary">
            75 destinasi<span class="auth-gate__dot" aria-hidden="true">·</span>72 UMKM mitra<span class="auth-gate__dot" aria-hidden="true">·</span>14 paket rute
          </p>
        </div>
      </div>
    </aside>

    <section class="auth-gate__panel">
      <div class="auth-sheet">
        <div class="auth-underline-tabs" role="tablist" aria-label="Mode akses akun">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'login'"
            class="auth-underline-tab"
            :class="{ 'is-active': activeTab === 'login' }"
            @click="activeTab = 'login'"
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'register'"
            class="auth-underline-tab"
            :class="{ 'is-active': activeTab === 'register' }"
            @click="activeTab = 'register'"
          >
            Daftar Baru
          </button>
        </div>

        <header class="auth-sheet__head">
          <h2 class="auth-sheet__title">
            {{ activeTab === 'login' ? 'Selamat datang kembali' : 'Buat akun baru' }}
          </h2>
          <p class="auth-sheet__sub">
            {{
              activeTab === 'login'
                ? 'Masuk untuk mengelola pemesanan paket dan e-kupon perjalanan Anda.'
                : 'Pilih peran akun lalu daftar dengan email atau Google.'
            }}
          </p>
        </header>

        <div v-if="errorMsg" class="alert alert--error auth-sheet__alert">{{ errorMsg }}</div>
        <div v-if="infoMsg" class="alert alert--warn auth-sheet__alert">{{ infoMsg }}</div>

        <form v-if="activeTab === 'login'" class="auth-sheet__form" @submit.prevent="handleLogin">
          <div class="auth-field">
            <label class="auth-field__label" for="login-email">Alamat email</label>
            <input
              id="login-email"
              v-model="loginForm.email"
              type="email"
              required
              autocomplete="email"
              class="auth-input"
              placeholder="nama@email.com"
            />
          </div>

          <div class="auth-field">
            <label class="auth-field__label" for="login-pass">Kata sandi</label>
            <div class="password-field">
              <input
                id="login-pass"
                v-model="loginForm.password"
                :type="showLoginPass ? 'text' : 'password'"
                required
                autocomplete="current-password"
                class="auth-input password-field__input"
                placeholder="Masukkan kata sandi"
              />
              <button
                type="button"
                class="password-field__toggle auth-eye-btn"
                :aria-label="showLoginPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showLoginPass = !showLoginPass"
              >
                <EyeOff v-if="showLoginPass" :size="16" />
                <Eye v-else :size="16" />
              </button>
            </div>
          </div>

          <button type="submit" class="auth-submit-btn" :disabled="submitting">
            <span>{{ submitting ? 'Memproses...' : 'Masuk ke Akun' }}</span>
            <ArrowRight :size="16" />
          </button>
        </form>

        <form v-else class="auth-sheet__form" @submit.prevent="handleRegister">
          <div class="auth-role-picker" role="radiogroup" aria-label="Pilih peran akun">
            <button
              type="button"
              role="radio"
              :aria-checked="regForm.role === 'Wisatawan'"
              class="auth-role-card"
              :class="{ 'is-selected': regForm.role === 'Wisatawan' }"
              @click="regForm.role = 'Wisatawan'"
            >
              <Compass :size="16" />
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
              <Store :size="16" />
              <div>
                <strong>Mitra UMKM</strong>
                <span>Gerai &amp; kupon</span>
              </div>
            </button>
          </div>

          <div class="auth-field">
            <label class="auth-field__label" for="reg-nama">Nama lengkap</label>
            <input
              id="reg-nama"
              v-model="regForm.nama"
              type="text"
              required
              autocomplete="name"
              class="auth-input"
              placeholder="Nama lengkap Anda"
            />
          </div>

          <div class="auth-field-row">
            <div class="auth-field">
              <label class="auth-field__label" for="reg-email">Email</label>
              <input
                id="reg-email"
                v-model="regForm.email"
                type="email"
                required
                autocomplete="email"
                class="auth-input"
                placeholder="nama@email.com"
              />
            </div>

            <div class="auth-field">
              <label class="auth-field__label" for="reg-wa">WhatsApp</label>
              <input
                id="reg-wa"
                v-model="regForm.noWa"
                type="tel"
                required
                autocomplete="tel"
                class="auth-input"
                placeholder="081234567890"
              />
            </div>
          </div>

          <div class="auth-field-row">
            <div class="auth-field">
              <label class="auth-field__label" for="reg-kota">Kota asal</label>
              <input
                id="reg-kota"
                v-model="regForm.kotaAsal"
                type="text"
                class="auth-input"
                placeholder="Yogyakarta"
              />
            </div>

            <div class="auth-field">
              <label class="auth-field__label" for="reg-pass">Kata sandi</label>
              <div class="password-field">
                <input
                  id="reg-pass"
                  v-model="regForm.password"
                  :type="showRegPass ? 'text' : 'password'"
                  required
                  minlength="6"
                  autocomplete="new-password"
                  class="auth-input password-field__input"
                  placeholder="Min. 6 karakter"
                />
                <button
                  type="button"
                  class="password-field__toggle auth-eye-btn"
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
            <CheckCircle2 :size="16" />
            <span>{{ submitting ? 'Mendaftarkan...' : 'Buat Akun & Masuk' }}</span>
          </button>
        </form>

        <div class="auth-google-section">
          <div class="auth-google-divider">
            <span>atau</span>
          </div>

          <div v-if="googleEnabled" ref="googleBtnRef" class="auth-google-host"></div>

          <button
            v-else
            type="button"
            class="auth-google-btn"
            :disabled="submitting"
            @click="handleGoogleUnavailable"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
              <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
              <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
              <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
            </svg>
            <span>Lanjutkan dengan Google</span>
          </button>

          <p v-if="!googleEnabled" class="auth-google-hint">
            Menunggu konfigurasi <code class="mono">GOOGLE_CLIENT_ID</code> di <code class="mono">.env</code>
          </p>
        </div>

        <p class="auth-sheet__note">
          <ShieldCheck :size="14" class="auth-sheet__note-icon" />
          <span>Pemesanan paket memerlukan akun agar e-kupon 1× pakai tersimpan aman di Paspor Anda.</span>
        </p>
      </div>

      <p class="auth-gate__attribution">
        Kemitraan Disperindagkop UKM DIY · Didukung Pemda DIY<br />
        Kelompok 8 Informatika UII
      </p>
    </section>
  </div>
</template>
