<script setup>
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Navbar from './components/Navbar.vue';
import Footer from './components/Footer.vue';
import WishlistDrawer from './components/WishlistDrawer.vue';
import GuestTicketsDrawer from './components/GuestTicketsDrawer.vue';
import ToastContainer from './components/ToastContainer.vue';
import { useAuth } from './composables/useAuth';

const route = useRoute();
const { refreshAuth } = useAuth();

const layout = computed(() => route.meta?.layout || 'public');

onMounted(() => {
  refreshAuth();
});
</script>

<template>
  <div id="th-app" :class="`th-layout--${layout}`">
    <Navbar v-if="layout === 'public'" />
    <main>
      <RouterView v-slot="{ Component, route: currentRoute }">
        <Transition name="page-fade" mode="out-in">
          <component :is="Component" :key="currentRoute.path" />
        </Transition>
      </RouterView>
    </main>
    <Footer v-if="layout === 'public'" />
    <WishlistDrawer v-if="layout !== 'auth'" />
    <GuestTicketsDrawer v-if="layout !== 'auth'" />
    <ToastContainer />
  </div>
</template>
