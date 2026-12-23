import { ref, computed } from 'vue';
import { apiRequest } from '../services/api';

const user = ref(null);
const bookings = ref([]);
const loading = ref(false);
const initialized = ref(false);

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(user.value));
  const role = computed(() => user.value?.role || user.value?.peran || '');
  const isAdmin = computed(() => role.value === 'Admin');
  const isMitra = computed(() => role.value === 'Mitra UMKM');
  const isWisatawan = computed(() => role.value === 'Wisatawan');
  const dashboardPath = computed(() => {
    if (isAdmin.value) return '/admin';
    if (isMitra.value) return '/mitra/dashboard';
    if (isAuthenticated.value) return '/paspor';
    return '/login';
  });

  async function refreshAuth(force = false) {
    if (initialized.value && !force) return user.value;
    loading.value = true;
    try {
      const data = await apiRequest('/api/auth/me');
      user.value = data.authenticated ? data.user : null;
      bookings.value = Array.isArray(data.bookings) ? data.bookings : [];
      initialized.value = true;
      return user.value;
    } catch {
      user.value = null;
      bookings.value = [];
      initialized.value = true;
      return null;
    } finally {
      loading.value = false;
    }
  }

  async function getAuthConfig() {
    try {
      return await apiRequest('/api/auth/config');
    } catch {
      return { googleEnabled: false, googleClientId: '' };
    }
  }

  async function login({ email, password }) {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    });
    await refreshAuth(true);
    return res;
  }

  async function loginWithGoogle({ credential, accessToken, role: requestedRole = 'Wisatawan' }) {
    const res = await apiRequest('/api/auth/google', {
      method: 'POST',
      body: { credential, accessToken, role: requestedRole }
    });
    await refreshAuth(true);
    return res;
  }

  async function register(payload) {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: payload
    });
    await refreshAuth(true);
    return res;
  }

  async function logout() {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    user.value = null;
    bookings.value = [];
  }

  async function updateProfile(payload) {
    const res = await apiRequest('/api/auth/profile', {
      method: 'PATCH',
      body: payload
    });
    if (res.user) {
      user.value = res.user;
    }
    return res;
  }

  async function changePassword(payload) {
    return apiRequest('/api/auth/password', {
      method: 'PATCH',
      body: payload
    });
  }

  return {
    user,
    bookings,
    loading,
    initialized,
    isAuthenticated,
    role,
    isAdmin,
    isMitra,
    isWisatawan,
    dashboardPath,
    refreshAuth,
    getAuthConfig,
    login,
    loginWithGoogle,
    register,
    logout,
    updateProfile,
    changePassword
  };
}
