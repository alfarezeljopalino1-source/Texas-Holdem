<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Bookmark, Menu, X, UserRound } from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useWishlist } from '../composables/useWishlist';

const route = useRoute();
const router = useRouter();
const { user, isAuthenticated, isAdmin, logout } = useAuth();
const { count: wishlistCount, openDrawer } = useWishlist();

const scrolled = ref(false);
const mobileMenuOpen = ref(false);

const isTransparent = computed(() => route.path === '/' && !scrolled.value && !mobileMenuOpen.value);

function onScroll() {
  scrolled.value = window.scrollY > 42;
}

function closeMenu() {
  mobileMenuOpen.value = false;
}

async function handleLogout() {
  await logout();
  closeMenu();
  router.push('/');
}

onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
});

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll);
});
</script>

<template>
  <header class="site-nav no-print" :class="isTransparent ? 'site-nav--transparent' : 'site-nav--solid'">
    <div class="container site-nav__inner">
      <div class="brand brand--static" aria-label="Texas Holdem Tour Atlas Yogyakarta">
        <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
        <span class="brand__text">
          <span class="brand__name">Texas Holdem Tour</span>
          <span class="brand__sub">Atlas Yogyakarta</span>
        </span>
      </div>

      <nav aria-label="Navigasi utama">
        <ul class="nav-links" :class="{ 'is-open': mobileMenuOpen }">
          <li>
            <RouterLink to="/" class="nav-link" @click="closeMenu">Beranda</RouterLink>
          </li>
          <li>
            <RouterLink to="/beranda" class="nav-link" @click="closeMenu">Destinasi</RouterLink>
          </li>
          <li>
            <RouterLink to="/paket" class="nav-link" @click="closeMenu">Paket Wisata</RouterLink>
          </li>
          <li>
            <RouterLink to="/daftar-mitra" class="nav-link" @click="closeMenu">Mitra UMKM</RouterLink>
          </li>
          <li v-if="isAdmin">
            <RouterLink to="/admin" class="nav-link" @click="closeMenu">Panel Admin</RouterLink>
          </li>
          <li v-if="isAuthenticated" class="nav-logout-mobile">
            <button type="button" class="btn btn--outline btn--sm" @click="handleLogout">Keluar Sesi</button>
          </li>
        </ul>
      </nav>

      <div class="nav-actions">
        <button
          type="button"
          class="nav-icon-btn"
          aria-label="Buka daftar simpan destinasi"
          @click="openDrawer"
        >
          <Bookmark :size="16" />
          <span class="btn-label-desktop">Simpan</span>
          <span v-if="wishlistCount > 0" class="nav-wishlist-count">{{ wishlistCount }}</span>
        </button>

        <RouterLink
          v-if="isAuthenticated"
          to="/login"
          class="btn btn--sm"
          :class="isTransparent ? 'btn--ghost-light' : 'btn--outline'"
          @click="closeMenu"
        >
          <UserRound :size="15" />
          <span class="btn-label-desktop">{{ user.nama.split(' ')[0] }}</span>
        </RouterLink>
        <RouterLink
          v-else
          to="/login"
          class="btn btn--primary btn--sm"
          @click="closeMenu"
        >
          Masuk
        </RouterLink>

        <button
          v-if="isAuthenticated"
          type="button"
          class="btn btn--sm nav-logout-desktop"
          :class="isTransparent ? 'btn--ghost-light' : 'btn--outline'"
          @click="handleLogout"
        >
          Keluar
        </button>

        <button
          type="button"
          class="nav-mobile-toggle"
          :aria-expanded="mobileMenuOpen"
          aria-label="Toggle menu navigasi"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <X v-if="mobileMenuOpen" :size="20" />
          <Menu v-else :size="20" />
        </button>
      </div>
    </div>
  </header>
</template>
