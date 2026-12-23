<script setup>
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  MapPin,
  ShieldCheck
} from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';
import { onImgError } from '../utils/format';

const route = useRoute();
const router = useRouter();
const { dashboardPath, getAuthConfig, login, loginWithGoogle, register } = useAuth();
const { showToast } = useToast();

const scenes = [
  {
    id: 'merapi',
    image: '/assets/images/wisata-merapi.jpg',
    location: 'Gunung Merapi, Sleman',
    caption: 'Fajar vulkanik di lereng utara'
  },
  {
    id: 'tamansari',
    image: '/assets/images/wisata-tamansari.jpg',
    location: 'Taman Sari, Kota Yogyakarta',
    caption: 'Refleksi kolam kerajaan pagi hari'
  },
  {
    id: 'prambanan',
    image: '/assets/images/wisata-prambanan.jpg',
    location: 'Candi Prambanan, Sleman',
    caption: 'Siluet batu andesit saat senja'
  }
];

const activeSceneIndex = ref(0);
const activeScene = computed(() => scenes[activeSceneIndex.value]);
const sceneCounter = computed(() => `${String(activeSceneIndex.value + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`);

let sceneTimer = null;

function stopSceneRotation() {
  if (sceneTimer) {
    window.clearInterval(sceneTimer);
    sceneTimer = null;
  }
}

function startSceneRotation() {
  stopSceneRotation();
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  sceneTimer = window.setInterval(() => {
    activeSceneIndex.value = (activeSceneIndex.value + 1) % scenes.length;
  }, 8000);
}

function selectScene(index) {
  activeSceneIndex.value = index;
  stopSceneRotation();
}

const activeTab = ref('login');
const showLoginPass = ref(false);
const showRegPass = ref(false);
const loginFieldsLocked = ref(true);
const loginForm = ref({ email: '', password: '' });
const regForm = ref({
  nama: '',
  email: '',
  password: '',
  noWa: '',
  kotaAsal: 'Yogyakarta'
});

function unlockLoginFields() {
  if (loginFieldsLocked.value) {
    loginFieldsLocked.value = false;
  }
}

const submitting = ref(false);
const errorMsg = ref('');
const infoMsg = ref('');
const loginErrors = ref({});
const regErrors = ref({});
const googleEnabled = ref(false);
const googleClientId = ref('');
const googleReady = ref(false);
const googleBtnRef = ref(null);
const folioBodyRef = ref(null);
let lastGoogleWidth = 0;
let resizeTimer = null;
let folioResizeObserver = null;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clearLoginError(field) {
  if (loginErrors.value[field]) {
    loginErrors.value = { ...loginErrors.value, [field]: '' };
  }
}

function clearRegError(field) {
  if (regErrors.value[field]) {
    regErrors.value = { ...regErrors.value, [field]: '' };
  }
}

function focusFirstInvalid(ids) {
  const firstId = ids.find(Boolean);
  if (!firstId) return;
  nextTick(() => {
    document.getElementById(firstId)?.focus();
  });
}

function validateLoginForm() {
  const next = {};
  const email = loginForm.value.email.trim();
  const password = loginForm.value.password;

  if (!email) {
    next.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_PATTERN.test(email)) {
    next.email = 'Format email belum benar.';
  }

  if (!password) {
    next.password = 'Kata sandi wajib diisi.';
  }

  loginErrors.value = next;
  const invalidIds = [];
  if (next.email) invalidIds.push('login-email');
  if (next.password) invalidIds.push('login-pass');
  if (invalidIds.length > 0) {
    focusFirstInvalid(invalidIds);
    return false;
  }
  return true;
}

function validateRegisterForm() {
  const next = {};
  const nama = regForm.value.nama.trim();
  const email = regForm.value.email.trim();
  const noWa = regForm.value.noWa.trim();
  const waDigits = noWa.replace(/\D/g, '');
  const password = regForm.value.password;

  if (!nama) {
    next.nama = 'Nama lengkap wajib diisi.';
  }

  if (!email) {
    next.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_PATTERN.test(email)) {
    next.email = 'Format email belum benar.';
  }

  if (!noWa) {
    next.noWa = 'Nomor WhatsApp wajib diisi.';
  } else if (waDigits.length < 9) {
    next.noWa = 'Nomor WhatsApp belum lengkap.';
  }

  if (!password) {
    next.password = 'Kata sandi wajib diisi.';
  } else if (password.length < 6) {
    next.password = 'Kata sandi minimal 6 karakter.';
  }

  regErrors.value = next;
  const invalidIds = [];
  if (next.nama) invalidIds.push('reg-nama');
  if (next.email) invalidIds.push('reg-email');
  if (next.noWa) invalidIds.push('reg-wa');
  if (next.password) invalidIds.push('reg-pass');
  if (invalidIds.length > 0) {
    focusFirstInvalid(invalidIds);
    return false;
  }
  return true;
}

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
  if (!validateLoginForm()) return;
  submitting.value = true;
  try {
    const res = await login({
      email: loginForm.value.email.trim(),
      password: loginForm.value.password
    });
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
  if (!validateRegisterForm()) return;
  submitting.value = true;
  try {
    const res = await register({
      ...regForm.value,
      nama: regForm.value.nama.trim(),
      email: regForm.value.email.trim(),
      noWa: regForm.value.noWa.trim(),
      kotaAsal: regForm.value.kotaAsal.trim()
    });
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
    const res = await loginWithGoogle({ credential: response.credential });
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
  const host = googleBtnRef.value || folioBodyRef.value;
  if (!host) return 380;
  const layoutWidth = Math.floor(host.clientWidth || host.offsetWidth || 0);
  if (!layoutWidth) return 380;
  return Math.min(400, Math.max(200, layoutWidth));
}

async function renderGoogleButton(force = false) {
  if (!googleEnabled.value || !googleClientId.value || !googleBtnRef.value) return;
  const loaded = await loadGoogleScript();
  if (!loaded || !googleBtnRef.value) return;
  const width = measureGoogleWidth();
  if (!force && googleReady.value && Math.abs(width - lastGoogleWidth) < 2) return;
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
    text: activeTab.value === 'register' ? 'signup_with' : 'continue_with',
    logo_alignment: 'left',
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
    'Login Google belum aktif. Isi GOOGLE_CLIENT_ID dari Google Cloud Console di file .env.docker lalu restart aplikasi.';
}

watch(activeTab, () => {
  errorMsg.value = '';
  infoMsg.value = '';
  loginErrors.value = {};
  regErrors.value = {};
  if (googleEnabled.value) {
    nextTick(() => renderGoogleButton(true));
  }
});

onMounted(async () => {
  if (route.query.tab === 'register') {
    activeTab.value = 'register';
  }
  startSceneRotation();
  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver !== 'undefined' && folioBodyRef.value) {
    folioResizeObserver = new ResizeObserver(() => handleResize());
    folioResizeObserver.observe(folioBodyRef.value);
  }
  const cfg = await getAuthConfig();
  googleEnabled.value = Boolean(cfg.googleEnabled && cfg.googleClientId);
  googleClientId.value = cfg.googleClientId || '';
  if (googleEnabled.value) {
    await nextTick();
    await renderGoogleButton(true);
  }
});

onUnmounted(() => {
  stopSceneRotation();
  window.removeEventListener('resize', handleResize);
  if (folioResizeObserver) {
    folioResizeObserver.disconnect();
    folioResizeObserver = null;
  }
  if (resizeTimer) window.clearTimeout(resizeTimer);
});
</script>

<template>
  <div class="auth-stage">
    <div class="auth-stage__media" aria-hidden="true">
      <img
        v-for="(scene, idx) in scenes"
        :key="scene.id"
        :src="scene.image"
        :alt="scene.location"
        class="auth-stage__bg"
        :class="{ 'is-active': idx === activeSceneIndex }"
        @error="onImgError($event, '/assets/images/wisata-merapi.jpg')"
      />
      <div class="auth-stage__scrim"></div>
    </div>

    <div class="auth-stage__shell">
      <header class="auth-stage__topbar">
        <RouterLink to="/" class="auth-stage__back">
          <ArrowLeft :size="15" />
          <span class="auth-stage__back-full">Kembali ke beranda</span>
          <span class="auth-stage__back-short">Beranda</span>
        </RouterLink>

        <RouterLink to="/" class="auth-stage__brand">
          <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="auth-stage__logo" />
          <div class="auth-stage__brand-copy">
            <span class="auth-stage__brand-name">Texas Holdem Tour</span>
            <span class="auth-stage__brand-sub">Daerah Istimewa Yogyakarta</span>
          </div>
        </RouterLink>
      </header>

      <main class="auth-stage__grid">
        <section class="auth-stage__narrative" aria-label="Pengantar platform">
          <h1 class="auth-stage__headline">
            Satu paspor perjalanan untuk lima wilayah Yogyakarta.
          </h1>
          <p class="auth-stage__lead">
            Akses 75 destinasi pilihan, 72 mitra UMKM Ring-1, serta 23 rute terukur beserta e-kupon makan langsung di satu tempat.
          </p>

          <div class="auth-scene-bar">
            <div class="auth-scene-meta">
              <span class="auth-scene-loc">
                <MapPin :size="14" />
                <span>{{ activeScene.location }}</span>
              </span>
              <span class="auth-scene-count">{{ sceneCounter }}</span>
            </div>
            <p class="auth-scene-caption">{{ activeScene.caption }}</p>
            <div class="auth-scene-track" role="tablist" aria-label="Pilih latar panorama Yogyakarta">
              <button
                v-for="(scene, idx) in scenes"
                :key="scene.id"
                type="button"
                role="tab"
                :aria-selected="idx === activeSceneIndex"
                :aria-label="`Tampilkan panorama ${scene.location}`"
                class="auth-scene-seg"
                :class="{ 'is-active': idx === activeSceneIndex }"
                @click="selectScene(idx)"
              ></button>
            </div>
          </div>
        </section>

        <section class="auth-folio-wrap" aria-label="Formulir masuk dan daftar akun">
          <div class="auth-folio">
            <div class="auth-folio__accent" aria-hidden="true"></div>

            <div ref="folioBodyRef" class="auth-folio__body">
              <div
                class="auth-switch"
                :class="{ 'is-register': activeTab === 'register' }"
                role="tablist"
                aria-label="Mode akses akun"
              >
                <span class="auth-switch__thumb" aria-hidden="true"></span>
                <button
                  type="button"
                  role="tab"
                  :aria-selected="activeTab === 'login'"
                  class="auth-switch__btn"
                  :class="{ 'is-active': activeTab === 'login' }"
                  @click="activeTab = 'login'"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  role="tab"
                  :aria-selected="activeTab === 'register'"
                  class="auth-switch__btn"
                  :class="{ 'is-active': activeTab === 'register' }"
                  @click="activeTab = 'register'"
                >
                  Daftar baru
                </button>
              </div>

              <header class="auth-folio__head">
                <h2 class="auth-folio__title">
                  {{ activeTab === 'login' ? 'Selamat datang' : 'Buat akun baru' }}
                </h2>
                <p class="auth-folio__sub">
                  {{
                    activeTab === 'login'
                      ? 'Lanjutkan ke paspor perjalanan dan e-kupon Anda.'
                      : 'Daftar sebagai wisatawan untuk memesan paket dan menyimpan e-kupon.'
                  }}
                </p>
              </header>

              <div v-if="errorMsg" class="alert alert--error auth-folio__alert" role="alert">{{ errorMsg }}</div>
              <div v-if="infoMsg" class="alert alert--warn auth-folio__alert">{{ infoMsg }}</div>

              <form
                v-if="activeTab === 'login'"
                class="auth-folio__form"
                autocomplete="off"
                novalidate
                @submit.prevent="handleLogin"
              >
                <div class="auth-f-field">
                  <label class="auth-f-label" for="login-email">Alamat email</label>
                  <input
                    id="login-email"
                    v-model="loginForm.email"
                    name="tht_login_email"
                    type="email"
                    :readonly="loginFieldsLocked"
                    autocomplete="off"
                    class="auth-f-input"
                    :class="{ 'is-invalid': Boolean(loginErrors.email) }"
                    :aria-invalid="Boolean(loginErrors.email)"
                    :aria-describedby="loginErrors.email ? 'login-email-err' : undefined"
                    placeholder="nama@email.com"
                    @pointerdown="unlockLoginFields"
                    @focus="unlockLoginFields"
                    @keydown="unlockLoginFields"
                    @input="clearLoginError('email')"
                  />
                  <p v-if="loginErrors.email" id="login-email-err" class="auth-f-error" role="alert">
                    <AlertCircle :size="13" />
                    <span>{{ loginErrors.email }}</span>
                  </p>
                </div>

                <div class="auth-f-field">
                  <label class="auth-f-label" for="login-pass">Kata sandi</label>
                  <div class="password-field">
                    <input
                      id="login-pass"
                      v-model="loginForm.password"
                      name="tht_login_key"
                      :type="showLoginPass ? 'text' : 'password'"
                      :readonly="loginFieldsLocked"
                      autocomplete="new-password"
                      class="auth-f-input password-field__input"
                      :class="{ 'is-invalid': Boolean(loginErrors.password) }"
                      :aria-invalid="Boolean(loginErrors.password)"
                      :aria-describedby="loginErrors.password ? 'login-pass-err' : undefined"
                      placeholder="Masukkan kata sandi"
                      @pointerdown="unlockLoginFields"
                      @focus="unlockLoginFields"
                      @keydown="unlockLoginFields"
                      @input="clearLoginError('password')"
                    />
                    <button
                      type="button"
                      class="password-field__toggle auth-f-eye"
                      :aria-label="showLoginPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                      @click="showLoginPass = !showLoginPass"
                    >
                      <EyeOff v-if="showLoginPass" :size="16" />
                      <Eye v-else :size="16" />
                    </button>
                  </div>
                  <p v-if="loginErrors.password" id="login-pass-err" class="auth-f-error" role="alert">
                    <AlertCircle :size="13" />
                    <span>{{ loginErrors.password }}</span>
                  </p>
                </div>

                <button type="submit" class="auth-f-submit" :disabled="submitting">
                  {{ submitting ? 'Memproses...' : 'Masuk' }}
                </button>
              </form>

              <form
                v-else
                class="auth-folio__form auth-folio__form--compact"
                autocomplete="off"
                novalidate
                @submit.prevent="handleRegister"
              >
                <div class="auth-f-field">
                  <label class="auth-f-label" for="reg-nama">Nama lengkap</label>
                  <input
                    id="reg-nama"
                    v-model="regForm.nama"
                    name="tht_reg_nama"
                    type="text"
                    autocomplete="off"
                    class="auth-f-input"
                    :class="{ 'is-invalid': Boolean(regErrors.nama) }"
                    :aria-invalid="Boolean(regErrors.nama)"
                    :aria-describedby="regErrors.nama ? 'reg-nama-err' : undefined"
                    placeholder="Nama sesuai identitas"
                    @input="clearRegError('nama')"
                  />
                  <p v-if="regErrors.nama" id="reg-nama-err" class="auth-f-error" role="alert">
                    <AlertCircle :size="13" />
                    <span>{{ regErrors.nama }}</span>
                  </p>
                </div>

                <div class="auth-f-field">
                  <label class="auth-f-label" for="reg-email">Alamat email</label>
                  <input
                    id="reg-email"
                    v-model="regForm.email"
                    name="tht_reg_email"
                    type="email"
                    autocomplete="off"
                    class="auth-f-input"
                    :class="{ 'is-invalid': Boolean(regErrors.email) }"
                    :aria-invalid="Boolean(regErrors.email)"
                    :aria-describedby="regErrors.email ? 'reg-email-err' : undefined"
                    placeholder="nama@email.com"
                    @input="clearRegError('email')"
                  />
                  <p v-if="regErrors.email" id="reg-email-err" class="auth-f-error" role="alert">
                    <AlertCircle :size="13" />
                    <span>{{ regErrors.email }}</span>
                  </p>
                </div>

                <div class="auth-f-row">
                  <div class="auth-f-field">
                    <label class="auth-f-label" for="reg-wa">WhatsApp</label>
                    <input
                      id="reg-wa"
                      v-model="regForm.noWa"
                      name="tht_reg_wa"
                      type="tel"
                      autocomplete="off"
                      class="auth-f-input"
                      :class="{ 'is-invalid': Boolean(regErrors.noWa) }"
                      :aria-invalid="Boolean(regErrors.noWa)"
                      :aria-describedby="regErrors.noWa ? 'reg-wa-err' : undefined"
                      placeholder="081234567890"
                      @input="clearRegError('noWa')"
                    />
                    <p v-if="regErrors.noWa" id="reg-wa-err" class="auth-f-error" role="alert">
                      <AlertCircle :size="13" />
                      <span>{{ regErrors.noWa }}</span>
                    </p>
                  </div>

                  <div class="auth-f-field">
                    <label class="auth-f-label" for="reg-kota">Kota asal</label>
                    <input
                      id="reg-kota"
                      v-model="regForm.kotaAsal"
                      name="tht_reg_kota"
                      type="text"
                      autocomplete="off"
                      class="auth-f-input"
                      placeholder="Yogyakarta"
                    />
                  </div>
                </div>

                <div class="auth-f-field">
                  <label class="auth-f-label" for="reg-pass">Kata sandi</label>
                  <div class="password-field">
                    <input
                      id="reg-pass"
                      v-model="regForm.password"
                      name="tht_reg_key"
                      :type="showRegPass ? 'text' : 'password'"
                      autocomplete="new-password"
                      class="auth-f-input password-field__input"
                      :class="{ 'is-invalid': Boolean(regErrors.password) }"
                      :aria-invalid="Boolean(regErrors.password)"
                      :aria-describedby="regErrors.password ? 'reg-pass-err' : 'reg-pass-hint'"
                      placeholder="Buat kata sandi"
                      @input="clearRegError('password')"
                    />
                    <button
                      type="button"
                      class="password-field__toggle auth-f-eye"
                      :aria-label="showRegPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                      @click="showRegPass = !showRegPass"
                    >
                      <EyeOff v-if="showRegPass" :size="16" />
                      <Eye v-else :size="16" />
                    </button>
                  </div>
                  <p v-if="regErrors.password" id="reg-pass-err" class="auth-f-error" role="alert">
                    <AlertCircle :size="13" />
                    <span>{{ regErrors.password }}</span>
                  </p>
                  <p v-else id="reg-pass-hint" class="auth-f-hint">Gunakan minimal 6 karakter.</p>
                </div>

                <button type="submit" class="auth-f-submit" :disabled="submitting">
                  {{ submitting ? 'Mendaftarkan...' : 'Buat akun' }}
                </button>
              </form>

              <div class="auth-f-oauth">
                <div class="auth-f-divider">
                  <span>atau</span>
                </div>

                <div v-if="googleEnabled" ref="googleBtnRef" class="auth-f-google-host"></div>

                <button
                  v-else
                  type="button"
                  class="auth-f-google-btn"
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
              </div>
            </div>

            <footer class="auth-folio__stub">
              <div class="auth-folio__trust">
                <ShieldCheck :size="15" class="auth-folio__trust-icon" />
                <span>E-kupon 1× pakai tersimpan aman di Paspor Anda.</span>
              </div>
              <p class="auth-folio__partner">
                <span>Punya usaha di sekitar wisata Jogja?</span>
                <RouterLink to="/daftar-mitra">Daftar mitra UMKM</RouterLink>
              </p>
            </footer>
          </div>
        </section>
      </main>

      <footer class="auth-stage__foot">
        <span>Kemitraan Disperindagkop UKM DIY, didukung Pemda DIY, Kelompok 8 Informatika UII</span>
      </footer>
    </div>
  </div>
</template>
