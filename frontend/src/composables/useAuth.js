import { ref, computed } from 'vue';
import { apiRequest } from '../services/api';

const user = ref(null);
const bookings = ref([]);
const loading = ref(false);
const initialized = ref(false);

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(user.value));
  const isAdmin = computed(() => (user.value?.role || user.value?.peran) === 'Admin');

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

  async function login({ email, password }) {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password }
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

  return {
    user,
    bookings,
    loading,
    initialized,
    isAuthenticated,
    isAdmin,
    refreshAuth,
    login,
    register,
    logout
  };
}
