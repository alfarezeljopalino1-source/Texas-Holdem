<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Bookmark, Menu, X, LayoutDashboard, Ticket, UserRound } from 'lucide-vue-next';
import { useAuth } from '../composables/useAuth';
import { useWishlist } from '../composables/useWishlist';
import { useGuestTickets } from '../composables/useGuestTickets';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';

const route = useRoute();
const router = useRouter();
const { isAuthenticated, isAdmin, isMitra, dashboardPath, logout } = useAuth();
const { count: wishlistCount, openDrawer } = useWishlist();
const { count: ticketCount, openDrawer: openTicketDrawer } = useGuestTickets();
const { t } = useI18n();
const { showToast } = useToast();

const scrolled = ref(false);
const scrollProgress = ref(0);
const mobileMenuOpen = ref(false);

const isHomeRoute = computed(() =>
  route.matched.length > 0
    ? route.path === '/'
    : typeof window !== 'undefined' && window.location.pathname === '/'
);

const isTransparent = computed(() => isHomeRoute.value && !scrolled.value && !mobileMenuOpen.value);

const workspaceLabel = computed(() => {
  if (isAdmin.value) return t('nav.adminConsole');
  if (isMitra.value) return t('nav.partnerHub');
  return t('nav.passport');
});

function onScroll() {
  const y = window.scrollY;
  scrolled.value = y > 42;
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  scrollProgress.value = Math.min(1, Math.max(0, y / max));
}

function closeMenu() {
  mobileMenuOpen.value = false;
}

async function handleLogout() {
  await logout();
  closeMenu();
  showToast('Anda telah keluar dari sesi.', 'info');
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
      <div class="brand brand--static">
        <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
        <span class="brand__text">
          <span class="brand__name">Texas Holdem Tour</span>
          <span class="brand__sub">{{ t('nav.brandSub') }}</span>
        </span>
      </div>

      <nav aria-label="Navigasi utama">
        <ul class="nav-links" :class="{ 'is-open': mobileMenuOpen }">
          <li>
            <RouterLink to="/" class="nav-link" @click="closeMenu">{{ t('nav.home') }}</RouterLink>
          </li>
          <li>
            <RouterLink to="/beranda" class="nav-link" @click="closeMenu">{{ t('nav.explore') }}</RouterLink>
          </li>
          <li>
            <RouterLink to="/paket" class="nav-link" @click="closeMenu">{{ t('nav.packages') }}</RouterLink>
          </li>
          <li>
            <RouterLink to="/daftar-mitra" class="nav-link" @click="closeMenu">{{ t('nav.partner') }}</RouterLink>
          </li>
          <li class="nav-logout-mobile nav-book-mobile">
            <RouterLink to="/paket" class="btn btn--primary btn--sm" @click="closeMenu">
              {{ t('nav.bookNow') }}
            </RouterLink>
          </li>
          <li class="nav-logout-mobile nav-save-mobile">
            <button
              type="button"
              class="btn btn--outline btn--sm"
              style="width: 100%; justify-content: center;"
              @click="closeMenu(); openDrawer()"
            >
              <Bookmark :size="15" />
              {{ t('nav.save') }} ({{ wishlistCount }})
            </button>
          </li>
          <li v-if="!isAuthenticated" class="nav-logout-mobile">
            <RouterLink to="/login?tab=register" class="btn btn--slate btn--sm" @click="closeMenu">
              <UserRound :size="15" />
              Daftar Akun Baru
            </RouterLink>
          </li>
          <li v-if="isAuthenticated" class="nav-logout-mobile">
            <RouterLink :to="dashboardPath" class="btn btn--teal btn--sm" @click="closeMenu">
              <LayoutDashboard :size="15" /> {{ workspaceLabel }}
            </RouterLink>
          </li>
          <li v-if="isAuthenticated" class="nav-logout-mobile">
            <button type="button" class="btn btn--outline btn--sm" @click="handleLogout">{{ t('nav.logout') }}</button>
          </li>
        </ul>
      </nav>

      <div class="nav-actions">
        <button
          type="button"
          class="nav-icon-btn nav-save-desktop"
          aria-label="Buka daftar simpan destinasi"
          @click="openDrawer"
        >
          <Bookmark :size="16" />
          <span class="btn-label-desktop">{{ t('nav.save') }}</span>
          <span v-if="wishlistCount > 0" class="nav-wishlist-count">{{ wishlistCount }}</span>
        </button>

        <button
          type="button"
          class="nav-icon-btn"
          :aria-label="t('nav.myTickets')"
          @click="openTicketDrawer()"
        >
          <Ticket :size="16" />
          <span class="btn-label-desktop">{{ t('nav.myTickets') }}</span>
          <span v-if="ticketCount > 0" class="nav-wishlist-count">{{ ticketCount }}</span>
        </button>

        <span class="nav-divider nav-divider-desktop" aria-hidden="true"></span>

        <RouterLink
          v-if="!isAuthenticated"
          to="/login"
          class="nav-login-btn"
          @click="closeMenu"
        >
          <span class="nav-login-btn__avatar" aria-hidden="true">
            <UserRound :size="14" />
          </span>
          <span class="nav-login-btn__label">{{ t('nav.login') }}</span>
        </RouterLink>

        <RouterLink
          v-if="isAuthenticated"
          :to="dashboardPath"
          class="btn btn--sm"
          :class="isTransparent ? 'btn--ghost-light' : 'btn--teal'"
          @click="closeMenu"
        >
          <LayoutDashboard :size="15" />
          <span class="btn-label-desktop">{{ workspaceLabel }}</span>
        </RouterLink>
        <RouterLink
          v-else
          to="/paket"
          class="btn btn--primary btn--sm nav-book-desktop"
          @click="closeMenu"
        >
          <span class="btn-label-desktop">{{ t('nav.bookNow') }}</span>
          <span class="btn-label-mobile">{{ t('nav.bookNowShort') }}</span>
        </RouterLink>

        <button
          v-if="isAuthenticated"
          type="button"
          class="btn btn--sm nav-logout-desktop"
          :class="isTransparent ? 'btn--ghost-light' : 'btn--outline'"
          @click="handleLogout"
        >
          {{ t('nav.logout') }}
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
    <div
      class="nav-progress"
      :class="{ 'is-visible': scrolled }"
      aria-hidden="true"
    >
      <span
        class="nav-progress__bar"
        :style="{ transform: `scaleX(${scrollProgress})` }"
      ></span>
    </div>
  </header>
</template>
