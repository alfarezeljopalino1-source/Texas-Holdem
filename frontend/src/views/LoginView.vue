<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { KeyRound, UserPlus, ShieldCheck, Ticket, LogOut, Printer } from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { formatRupiahStrict } from '../utils/format';
import TravelPassPrint from '../components/TravelPassPrint.vue';

const router = useRouter();
const { user, bookings, isAuthenticated, isAdmin, refreshAuth, login, register, logout } = useAuth();

const mode = ref('login'); // 'login' | 'register'
const loginForm = ref({ email: '', password: '' });
const regForm = ref({
  nama: '',
  email: '',
  password: '',
  noWa: '',
  kotaAsal: 'Yogyakarta',
  peran: 'Wisatawan'
});

const submitting = ref(false);
const errorMsg = ref('');
const successMsg = ref('');
const selectedPassBooking = ref(null);

const demoAccounts = [
  {
    role: 'Wisatawan',
    label: 'Rinda Wulandari (Wisatawan)',
    email: 'rinda@uii.ac.id',
    pass: 'jogja123',
    desc: 'Lihat riwayat reservasi & cetak Travel Pass'
  },
  {
    role: 'Mitra UMKM',
    label: 'Mitra Gudeg Wijilan',
    email: 'mitra@wijilan.id',
    pass: 'mitra123',
    desc: 'Daftarkan & kelola profil UMKM Ring-1'
  },
  {
    role: 'Admin',
    label: 'Admin Texas Holdem Tour',
    email: 'admin@texasholdem.id',
    pass: 'admin123',
    desc: 'Akses Panel Admin verifikasi UMKM & booking'
  }
];

async function handleLogin() {
  errorMsg.value = '';
  successMsg.value = '';
  submitting.value = true;
  try {
    const res = await login(loginForm.value);
    successMsg.value = `Selamat datang kembali, ${res.user.nama}!`;
    if ((res.user.role || res.user.peran) === 'Admin') {
      router.push('/admin');
    }
  } catch (err) {
    errorMsg.value = err.message || 'Login gagal.';
  } finally {
    submitting.value = false;
  }
}

async function quickLogin(acc) {
  loginForm.value.email = acc.email;
  loginForm.value.password = acc.pass;
  await handleLogin();
}

async function handleRegister() {
  errorMsg.value = '';
  successMsg.value = '';
  submitting.value = true;
  try {
    const res = await register(regForm.value);
    successMsg.value = `Akun ${res.user.nama} berhasil dibuat dan aktif.`;
  } catch (err) {
    errorMsg.value = err.message || 'Registrasi gagal.';
  } finally {
    submitting.value = false;
  }
}

async function handleLogout() {
  await logout();
  selectedPassBooking.value = null;
  successMsg.value = 'Anda telah keluar dari sesi.';
}

onMounted(() => {
  refreshAuth(true);
});
</script>

<template>
  <div class="page-shell">
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header no-print">
          <div>
            <h1 class="section-header__title">
              {{ isAuthenticated ? `Paspor Perjalanan ${user.nama}` : 'Masuk atau Buat Akun Texas Holdem Tour' }}
            </h1>
            <p class="section-header__desc">
              Mendukung 3 peran terpadu (Wisatawan, Mitra UMKM, dan Admin) dengan sesi aman berbasis
              cookie dan penyimpanan riwayat reservasi MySQL.
            </p>
          </div>
        </div>

        <div v-if="selectedPassBooking" style="margin-bottom: 2rem;">
          <div class="no-print" style="display: flex; justify-content: flex-end; margin-bottom: 0.75rem;">
            <button type="button" class="btn btn--outline btn--sm" @click="selectedPassBooking = null">
              Tutup Pratinjau Travel Pass
            </button>
          </div>
          <TravelPassPrint :booking="selectedPassBooking" />
        </div>

        <div class="auth-split no-print">
          <!-- Left Column: Auth Form OR Active Profile -->
          <div class="form-card">
            <template v-if="!isAuthenticated">
              <div style="display: flex; gap: 0.5rem; margin-bottom: 1.35rem;">
                <button
                  type="button"
                  class="btn btn--sm"
                  :class="mode === 'login' ? 'btn--slate' : 'btn--outline'"
                  @click="mode = 'login'; errorMsg = ''"
                >
                  <KeyRound :size="15" /> Masuk
                </button>
                <button
                  type="button"
                  class="btn btn--sm"
                  :class="mode === 'register' ? 'btn--slate' : 'btn--outline'"
                  @click="mode = 'register'; errorMsg = ''"
                >
                  <UserPlus :size="15" /> Daftar Akun Baru
                </button>
              </div>

              <div v-if="errorMsg" class="alert alert--error" style="margin-bottom: 1rem;">{{ errorMsg }}</div>
              <div v-if="successMsg" class="alert alert--success" style="margin-bottom: 1rem;">{{ successMsg }}</div>

              <form v-if="mode === 'login'" @submit.prevent="handleLogin" style="display: grid; gap: 1rem;">
                <div class="field">
                  <label class="field__label" for="login-email">Email</label>
                  <input
                    id="login-email"
                    v-model="loginForm.email"
                    type="email"
                    required
                    class="field__input"
                    placeholder="rinda@uii.ac.id"
                  />
                </div>
                <div class="field">
                  <label class="field__label" for="login-pass">Kata Sandi</label>
                  <input
                    id="login-pass"
                    v-model="loginForm.password"
                    type="password"
                    required
                    class="field__input"
                    placeholder="••••••••"
                  />
                </div>
                <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
                  {{ submitting ? 'Memverifikasi...' : 'Masuk ke Akun' }}
                </button>
              </form>

              <form v-else @submit.prevent="handleRegister" style="display: grid; gap: 0.9rem;">
                <div class="field">
                  <label class="field__label" for="reg-nama">Nama Lengkap</label>
                  <input id="reg-nama" v-model="regForm.nama" type="text" required class="field__input" />
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label class="field__label" for="reg-email">Email</label>
                    <input id="reg-email" v-model="regForm.email" type="email" required class="field__input" />
                  </div>
                  <div class="field">
                    <label class="field__label" for="reg-pass">Kata Sandi (min. 6)</label>
                    <input id="reg-pass" v-model="regForm.password" type="password" required minlength="6" class="field__input" />
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label class="field__label" for="reg-wa">Nomor WhatsApp</label>
                    <input id="reg-wa" v-model="regForm.noWa" type="tel" required class="field__input" placeholder="081234567890" />
                  </div>
                  <div class="field">
                    <label class="field__label" for="reg-peran">Peran</label>
                    <select id="reg-peran" v-model="regForm.peran" class="field__select">
                      <option value="Wisatawan">Wisatawan</option>
                      <option value="Mitra UMKM">Mitra UMKM</option>
                    </select>
                  </div>
                </div>
                <button type="submit" class="btn btn--teal btn--full" :disabled="submitting">
                  {{ submitting ? 'Mendaftar...' : 'Buat Akun Sekarang' }}
                </button>
              </form>

              <!-- 1-Click Demo Login Panel (3 Roles) -->
              <div style="margin-top: 1.75rem; padding-top: 1.35rem; border-top: 1px solid var(--border-hairline);">
                <span class="eyebrow">AKUN DEMO SIAP PAKAI (3 PERAN)</span>
                <div class="demo-accounts">
                  <button
                    v-for="acc in demoAccounts"
                    :key="acc.email"
                    type="button"
                    class="demo-account-btn"
                    @click="quickLogin(acc)"
                  >
                    <div>
                      <div style="font-weight: 700; font-size: 0.92rem;">{{ acc.label }}</div>
                      <div class="mono" style="font-size: 0.74rem; color: var(--ink-muted);">
                        {{ acc.email }} / {{ acc.pass }}
                      </div>
                      <div style="font-size: 0.78rem; color: var(--ink-secondary);">{{ acc.desc }}</div>
                    </div>
                    <span class="badge badge--terracotta">{{ acc.role }}</span>
                  </button>
                </div>
              </div>
            </template>

            <!-- Logged In Profile Card -->
            <template v-else>
              <span class="badge badge--teal">{{ user.role || user.peran }}</span>
              <h2 style="font-size: 1.75rem; margin-top: 0.55rem;">{{ user.nama }}</h2>
              <p class="mono" style="font-size: 0.85rem; color: var(--ink-muted); margin-top: 0.2rem;">
                {{ user.email }} · WA {{ user.noWa }}
              </p>

              <div style="display: flex; flex-wrap: wrap; gap: 0.65rem; margin-top: 1.35rem;">
                <RouterLink v-if="isAdmin" to="/admin" class="btn btn--teal btn--sm">
                  <ShieldCheck :size="15" /> Buka Panel Admin
                </RouterLink>
                <RouterLink to="/paket" class="btn btn--primary btn--sm">
                  <Ticket :size="15" /> Pesan Paket Koridor
                </RouterLink>
                <RouterLink to="/daftar-mitra" class="btn btn--outline btn--sm">
                  Daftar Mitra UMKM
                </RouterLink>
                <button type="button" class="btn btn--outline btn--sm" @click="handleLogout">
                  <LogOut :size="15" /> Keluar
                </button>
              </div>
            </template>
          </div>

          <!-- Right Column: Booking History & E-Coupons OR Editorial Guide -->
          <div class="form-card">
            <template v-if="isAuthenticated">
              <h2 style="font-size: 1.5rem;">
                Travel Pass Anda ({{ bookings.length }})
              </h2>

              <div v-if="bookings.length === 0" style="padding: 2rem 0; color: var(--ink-muted);">
                Belum ada reservasi paket koridor. Silakan pilih koridor di halaman Paket Wisata.
              </div>

              <div v-else style="display: grid; gap: 0.9rem; margin-top: 1.1rem;">
                <div
                  v-for="bk in bookings"
                  :key="bk.bookingId"
                  style="padding: 1rem 1.15rem; border-radius: var(--radius-md); background: var(--bg-ivory); border: 1px solid var(--border-hairline); display: grid; gap: 0.5rem;"
                >
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                    <strong class="mono" style="color: var(--accent-terracotta); font-size: 0.95rem;">
                      {{ bk.kodeKupon }}
                    </strong>
                    <span class="badge badge--teal">{{ bk.status }}</span>
                  </div>
                  <div style="font-weight: 700;">{{ bk.namaPaket }}</div>
                  <div class="mono" style="font-size: 0.78rem; color: var(--ink-muted);">
                    {{ bk.bookingId }} · {{ bk.tanggalKunjungan }} · {{ bk.jumlahOrang }} org ·
                    {{ formatRupiahStrict(bk.totalEstimasi) }}
                  </div>
                  <div>
                    <button
                      type="button"
                      class="btn btn--slate btn--sm"
                      @click="selectedPassBooking = bk"
                    >
                      <Printer :size="14" />
                      Buka &amp; Cetak PDF Travel Pass
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <template v-else>
              <h2 style="font-size: 1.55rem;">
                Tiga Peran, Satu Atlas Pariwisata Yogyakarta
              </h2>
              <div style="display: grid; gap: 1rem; margin-top: 1.25rem;">
                <div style="padding: 1rem; border-radius: var(--radius-sm); background: var(--bg-ivory);">
                  <strong>1. Wisatawan</strong>
                  <p style="font-size: 0.88rem; color: var(--ink-secondary); margin-top: 0.25rem;">
                    Simpan daftar destinasi, hitung estimasi budget koridor real-time, terbitkan
                    kode e-kupon <span class="mono">TH-YOG-...</span>, dan cetak Travel Pass PDF.
                  </p>
                </div>
                <div style="padding: 1rem; border-radius: var(--radius-sm); background: var(--bg-ivory);">
                  <strong>2. Mitra UMKM Ring-1</strong>
                  <p style="font-size: 0.88rem; color: var(--ink-secondary); margin-top: 0.25rem;">
                    Daftarkan warung kuliner, studio kerajinan, atau toko oleh-oleh di sekitar 52
                    destinasi DIY agar langsung muncul di peta dan katalog.
                  </p>
                </div>
                <div style="padding: 1rem; border-radius: var(--radius-sm); background: var(--bg-ivory);">
                  <strong>3. Admin Operasional</strong>
                  <p style="font-size: 0.88rem; color: var(--ink-secondary); margin-top: 0.25rem;">
                    Pantau persebaran destinasi lintas 5 Kabupaten DIY, moderasi verifikasi gerai
                    UMKM, dan kelola status reservasi paket koridor.
                  </p>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
