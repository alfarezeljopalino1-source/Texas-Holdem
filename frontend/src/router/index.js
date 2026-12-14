import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';
import ExploreView from '../views/ExploreView.vue';
import DestinasiView from '../views/DestinasiView.vue';
import PaketView from '../views/PaketView.vue';
import MitraView from '../views/MitraView.vue';
import LoginView from '../views/LoginView.vue';
import AdminView from '../views/AdminView.vue';

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: 'Texas Holdem Tour — Atlas Wisata & UMKM Lokal Yogyakarta' }
  },
  {
    path: '/beranda',
    name: 'explore',
    component: ExploreView,
    meta: { title: 'Eksplorasi & Peta 5 Kabupaten DIY — Texas Holdem Tour' }
  },
  {
    path: '/destinasi',
    name: 'destinasi-default',
    component: DestinasiView,
    meta: { title: 'Detail Destinasi & UMKM Ring-1 — Texas Holdem Tour' }
  },
  {
    path: '/destinasi/:id',
    name: 'destinasi',
    component: DestinasiView,
    meta: { title: 'Detail Destinasi & UMKM Ring-1 — Texas Holdem Tour' }
  },
  {
    path: '/paket',
    name: 'paket',
    component: PaketView,
    meta: { title: '6 Paket Koridor Satu Arah & Kalkulator Budget — Texas Holdem Tour' }
  },
  {
    path: '/daftar-mitra',
    name: 'mitra',
    component: MitraView,
    meta: { title: 'Pendaftaran Mitra UMKM Ring-1 — Texas Holdem Tour' }
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: 'Portal Masuk & Paspor Wisatawan — Texas Holdem Tour' }
  },
  {
    path: '/admin',
    name: 'admin',
    component: AdminView,
    meta: { title: 'Panel Admin Operasional — Texas Holdem Tour' }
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

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = String(to.meta.title);
  }
});

export default router;
