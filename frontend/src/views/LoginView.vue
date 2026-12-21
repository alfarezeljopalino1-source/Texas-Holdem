<script setup>
import { ref, onMounted } from 'vue';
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
  Ticket,
  Eye,
  EyeOff,
  Info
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
    label: 'Dimas Pratama',
    email: 'dimas@uii.ac.id',
    pass: 'jogja123',
    role: 'Wisatawan',
    desc: 'Paspor perjalanan, daftar simpan & Travel Pass QR',
    icon: Compass
  },
  {
    label: 'Ibu Lindu (Gudeg Wijilan)',
    email: 'mitra@wijilan.id',
    pass: 'mitra123',
    role: 'Mitra UMKM',
    desc: 'Kelola gerai, verifikasi e-kupon 1× pakai & promo',
    icon: Store
  },
  {
    label: 'Alfarezel Jopalino',
    email: 'admin@texasholdem.id',
    pass: 'admin123',
    role: 'Admin',
    desc: 'Moderasi UMKM, reservasi & kelola seluruh akun',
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
    router.replace(res?.user ? dashboardPath.value : '/paspor');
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
  <div class="auth-portal">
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
          <div class="brand brand--static" style="margin-bottom: 1.5rem;">
            <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
            <div class="brand__text">
              <span class="brand__name" style="color: #ffffff;">Texas Holdem Tour</span>
              <span class="brand__sub" style="color: rgba(248, 246, 241, 0.72);">
                Atlas Wisata Yogyakarta
              </span>
            </div>
          </div>

          <h1 class="auth-portal__headline">
            Satu ruang kerja untuk wisatawan, mitra UMKM, dan pengelola.
          </h1>
          <p class="auth-portal__lead">
            Masuk sesuai peran Anda untuk menyimpan riwayat Travel Pass, mengelola profil gerai &amp; verifikasi e-kupon, atau mengatur akun dan reservasi lintas 5 kabupaten DIY.
          </p>

          <ul class="auth-portal__pillars">
            <li>
              <Ticket :size="16" />
              <span>Travel Pass QR &amp; riwayat e-kupon lintas perangkat</span>
            </li>
            <li>
              <Store :size="16" />
              <span>Kelola gerai UMKM dan validasi penukaran voucher 1× pakai</span>
            </li>
            <li>
              <MapPin :size="16" />
              <span>Moderasi mitra, reservasi, dan manajemen akun terpadu</span>
            </li>
          </ul>
        </div>

        <div class="auth-portal__foot">
          <span>© 2026 Texas Holdem Tour · Daerah Istimewa Yogyakarta</span>
        </div>
      </div>
    </aside>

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
            Masuk Akun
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

        <h2 class="auth-portal__title">
          {{ activeTab === 'login' ? 'Masuk ke Ruang Kerja' : 'Buat Akun Baru' }}
        </h2>
        <p class="auth-portal__subtitle">
          {{
            activeTab === 'login'
              ? 'Anda akan diarahkan otomatis ke halaman dashboard sesuai peran akun.'
              : 'Pilih jenis akun di bawah sesuai kebutuhan Anda.'
          }}
        </p>

        <div class="auth-hybrid-note">
          <Info :size="15" class="auth-hybrid-note__icon" />
          <span>
            Pemesanan paket wisata tetap bisa dilakukan <strong>tanpa login</strong>. Masuk hanya untuk riwayat akun, portal mitra UMKM, atau konsol admin.
          </span>
        </div>

        <div v-if="errorMsg" class="alert alert--error" style="margin-top: 0.9rem;">{{ errorMsg }}</div>

        <form v-if="activeTab === 'login'" class="auth-form" @submit.prevent="handleLogin">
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
            <label class="field__label" for="login-pass">Kata Sandi</label>
            <div class="password-field">
              <input
                id="login-pass"
                v-model="loginForm.password"
                :type="showLoginPass ? 'text' : 'password'"
                required
                autocomplete="current-password"
                class="field__input password-field__input"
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

          <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
            <LogIn :size="16" />
            {{ submitting ? 'Memproses...' : 'Masuk Sekarang' }}
          </button>
        </form>

        <form v-else class="auth-form" @submit.prevent="handleRegister">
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
                <span>Simpan Pass &amp; riwayat</span>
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
                <span>Kelola gerai &amp; kupon</span>
              </div>
            </button>
          </div>

          <div class="field">
            <label class="field__label" for="reg-nama">Nama Lengkap</label>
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
                autocomplete="email"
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
              <label class="field__label" for="reg-kota">Kota Asal</label>
              <input
                id="reg-kota"
                v-model="regForm.kotaAsal"
                type="text"
                class="field__input"
                placeholder="Yogyakarta"
              />
            </div>

            <div class="field">
              <label class="field__label" for="reg-pass">Kata Sandi (min. 6)</label>
              <div class="password-field">
                <input
                  id="reg-pass"
                  v-model="regForm.password"
                  :type="showRegPass ? 'text' : 'password'"
                  required
                  minlength="6"
                  autocomplete="new-password"
                  class="field__input password-field__input"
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

          <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
            <CheckCircle2 :size="16" />
            {{ submitting ? 'Mendaftarkan...' : 'Buat Akun & Masuk' }}
          </button>
        </form>

        <div class="auth-demo-box">
          <div class="auth-demo-box__label">Akses Demo Cepat (1 Klik Langsung Masuk)</div>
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
                    {{ acc.desc }}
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
