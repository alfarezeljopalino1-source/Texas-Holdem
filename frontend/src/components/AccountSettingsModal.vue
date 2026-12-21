<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { X, User, KeyRound, Eye, EyeOff, CheckCircle2 } from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['update:modelValue']);

const { user, updateProfile, changePassword } = useAuth();
const { showToast } = useToast();

const activeTab = ref('profile');
const savingProfile = ref(false);
const savingPassword = ref(false);
const errorMsg = ref('');
const successMsg = ref('');
const showOldPass = ref(false);
const showNewPass = ref(false);

const profileForm = ref({
  nama: '',
  noWa: '',
  kotaAsal: ''
});

const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
});

function closeModal() {
  emit('update:modelValue', false);
}

function handleKeydown(e) {
  if (e.key === 'Escape' && props.modelValue) {
    closeModal();
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    errorMsg.value = '';
    successMsg.value = '';
    activeTab.value = 'profile';
    showOldPass.value = false;
    showNewPass.value = false;
    profileForm.value = {
      nama: user.value?.nama || '',
      noWa: user.value?.noWa || '',
      kotaAsal: user.value?.asal || 'Yogyakarta'
    };
    passwordForm.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    };
  }
);

async function submitProfile() {
  errorMsg.value = '';
  successMsg.value = '';
  savingProfile.value = true;
  try {
    await updateProfile(profileForm.value);
    successMsg.value = 'Profil akun berhasil disimpan.';
    showToast('Profil akun diperbarui.');
  } catch (err) {
    errorMsg.value = err.message || 'Gagal memperbarui profil.';
  } finally {
    savingProfile.value = false;
  }
}

async function submitPassword() {
  errorMsg.value = '';
  successMsg.value = '';
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    errorMsg.value = 'Konfirmasi kata sandi baru belum cocok.';
    return;
  }
  savingPassword.value = true;
  try {
    await changePassword({
      currentPassword: passwordForm.value.currentPassword,
      newPassword: passwordForm.value.newPassword
    });
    passwordForm.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    };
    successMsg.value = 'Kata sandi berhasil diperbarui. Sesi di perangkat lain otomatis keluar.';
    showToast('Kata sandi berhasil diperbarui.');
  } catch (err) {
    errorMsg.value = err.message || 'Gagal mengganti kata sandi.';
  } finally {
    savingPassword.value = false;
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => window.removeEventListener('keydown', handleKeydown));
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="pkt-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Akun"
      @click.self="closeModal"
    >
      <div class="acct-modal">
        <header class="acct-modal__head">
          <div>
            <h2 class="acct-modal__title">Pengaturan Akun</h2>
            <p class="acct-modal__sub">{{ user?.email }} · {{ user?.role }}</p>
          </div>
          <button type="button" class="acct-modal__close" aria-label="Tutup" @click="closeModal">
            <X :size="18" />
          </button>
        </header>

        <div class="acct-modal__body">
          <div class="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'profile'"
              class="auth-tab"
              :class="{ 'is-active': activeTab === 'profile' }"
              @click="activeTab = 'profile'; errorMsg = ''; successMsg = ''"
            >
              <User :size="15" />
              Profil Akun
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'password'"
              class="auth-tab"
              :class="{ 'is-active': activeTab === 'password' }"
              @click="activeTab = 'password'; errorMsg = ''; successMsg = ''"
            >
              <KeyRound :size="15" />
              Kata Sandi
            </button>
          </div>

          <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>
          <div v-if="successMsg" class="alert alert--success">{{ successMsg }}</div>

          <form v-if="activeTab === 'profile'" class="auth-form" @submit.prevent="submitProfile">
            <div class="field">
              <label class="field__label" for="acct-nama">Nama Lengkap</label>
              <input id="acct-nama" v-model="profileForm.nama" type="text" required class="field__input" />
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field__label" for="acct-wa">Nomor WhatsApp</label>
                <input
                  id="acct-wa"
                  v-model="profileForm.noWa"
                  type="tel"
                  :required="user?.authProvider !== 'google'"
                  class="field__input"
                  placeholder="081234567890"
                />
              </div>

              <div class="field">
                <label class="field__label" for="acct-kota">Kota Asal</label>
                <input id="acct-kota" v-model="profileForm.kotaAsal" type="text" class="field__input" />
              </div>
            </div>

            <button type="submit" class="btn btn--primary" :disabled="savingProfile">
              <CheckCircle2 :size="16" />
              {{ savingProfile ? 'Menyimpan...' : 'Simpan Profil' }}
            </button>
          </form>

          <form v-else class="auth-form" @submit.prevent="submitPassword">
            <div v-if="user?.hasPassword === false" class="auth-hybrid-note" style="margin-top: 0;">
              <span>Akun ini terhubung dengan Google dan belum memiliki kata sandi lokal. Anda dapat membuat kata sandi baru agar bisa masuk lewat email juga.</span>
            </div>

            <div v-if="user?.hasPassword !== false" class="field">
              <label class="field__label" for="acct-old-pass">Kata Sandi Saat Ini</label>
              <div class="password-field">
                <input
                  id="acct-old-pass"
                  v-model="passwordForm.currentPassword"
                  :type="showOldPass ? 'text' : 'password'"
                  required
                  autocomplete="current-password"
                  class="field__input password-field__input"
                  placeholder="Masukkan kata sandi lama"
                />
                <button
                  type="button"
                  class="password-field__toggle"
                  :aria-label="showOldPass ? 'Sembunyikan sandi' : 'Lihat sandi'"
                  @click="showOldPass = !showOldPass"
                >
                  <EyeOff v-if="showOldPass" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </div>
            </div>

            <div class="field">
              <label class="field__label" for="acct-new-pass">Kata Sandi Baru (min. 6 karakter)</label>
              <div class="password-field">
                <input
                  id="acct-new-pass"
                  v-model="passwordForm.newPassword"
                  :type="showNewPass ? 'text' : 'password'"
                  required
                  minlength="6"
                  autocomplete="new-password"
                  class="field__input password-field__input"
                  placeholder="Buat kata sandi baru"
                />
                <button
                  type="button"
                  class="password-field__toggle"
                  :aria-label="showNewPass ? 'Sembunyikan sandi' : 'Lihat sandi'"
                  @click="showNewPass = !showNewPass"
                >
                  <EyeOff v-if="showNewPass" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </div>
            </div>

            <div class="field">
              <label class="field__label" for="acct-confirm-pass">Konfirmasi Kata Sandi Baru</label>
              <input
                id="acct-confirm-pass"
                v-model="passwordForm.confirmPassword"
                :type="showNewPass ? 'text' : 'password'"
                required
                minlength="6"
                autocomplete="new-password"
                class="field__input"
                placeholder="Ulangi kata sandi baru"
              />
            </div>

            <button type="submit" class="btn btn--primary" :disabled="savingPassword">
              <KeyRound :size="16" />
              {{ savingPassword ? 'Menyimpan...' : user?.hasPassword === false ? 'Buat Kata Sandi Lokal' : 'Perbarui Kata Sandi' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </Teleport>
</template>
