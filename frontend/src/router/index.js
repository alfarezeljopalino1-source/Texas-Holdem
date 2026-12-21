import { createRouter, createWebHistory } from 'vue-router';
import { useAuth } from '../composables/useAuth';
import HomeView from '../views/HomeView.vue';
import ExploreView from '../views/ExploreView.vue';
import DestinasiView from '../views/DestinasiView.vue';
import PaketView from '../views/PaketView.vue';
import MitraView from '../views/MitraView.vue';
import LoginView from '../views/LoginView.vue';
import WisatawanDashboardView from '../views/WisatawanDashboardView.vue';
import MitraDashboardView from '../views/MitraDashboardView.vue';
import AdminView from '../views/AdminView.vue';

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { layout: 'public', title: 'Texas Holdem Tour — Atlas Wisata & UMKM Lokal Yogyakarta' }
  },
  {
    path: '/beranda',
    name: 'explore',
    component: ExploreView,
    meta: { layout: 'public', title: 'Eksplorasi & Peta 5 Kabupaten DIY — Texas Holdem Tour' }
  },
  {
    path: '/destinasi',
    name: 'destinasi-default',
    component: DestinasiView,
    meta: { layout: 'public', title: 'Detail Destinasi & UMKM — Texas Holdem Tour' }
  },
  {
    path: '/destinasi/:id',
    name: 'destinasi',
    component: DestinasiView,
    meta: { layout: 'public', title: 'Detail Destinasi & UMKM — Texas Holdem Tour' }
  },
  {
    path: '/paket',
    name: 'paket',
    component: PaketView,
    meta: { layout: 'public', title: 'Paket Wisata & Kalkulator Budget — Texas Holdem Tour' }
  },
  {
    path: '/daftar-mitra',
    name: 'mitra',
    component: MitraView,
    meta: { layout: 'public', title: 'Pendaftaran Mitra UMKM — Texas Holdem Tour' }
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { layout: 'auth', guestOnly: true, title: 'Masuk Akun — Texas Holdem Tour' }
  },
  {
    path: '/paspor',
    name: 'paspor',
    component: WisatawanDashboardView,
    meta: { layout: 'workspace', requiresAuth: true, title: 'Paspor Perjalanan — Texas Holdem Tour' }
  },
  {
    path: '/mitra/dashboard',
    name: 'mitra-dashboard',
    component: MitraDashboardView,
    meta: { layout: 'workspace', requiresAuth: true, roles: ['Mitra UMKM', 'Admin'], title: 'Portal Mitra UMKM — Texas Holdem Tour' }
  },
  {
    path: '/admin',
    name: 'admin',
    component: AdminView,
    meta: { layout: 'workspace', requiresAuth: true, roles: ['Admin'], title: 'Konsol Pengelola — Texas Holdem Tour' }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, behavior: 'smooth' };
    return { top: 0 };
  }
});

router.beforeEach(async (to) => {
  const { initialized, isAuthenticated, role, dashboardPath, refreshAuth } = useAuth();
  if (!initialized.value) {
    await refreshAuth();
  }

  if (to.path === '/' && isAuthenticated.value && role.value === 'Wisatawan') {
    return '/paspor';
  }

  if (to.meta?.guestOnly && isAuthenticated.value) {
    return dashboardPath.value;
  }

  if (to.meta?.requiresAuth && !isAuthenticated.value) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }

  if (Array.isArray(to.meta?.roles) && isAuthenticated.value && !to.meta.roles.includes(role.value)) {
    return dashboardPath.value;
  }

  return true;
});

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = String(to.meta.title);
  }
});

export default router;
