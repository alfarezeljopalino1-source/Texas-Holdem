<script setup>
import { onMounted } from 'vue';
import Navbar from './components/Navbar.vue';
import Footer from './components/Footer.vue';
import WishlistDrawer from './components/WishlistDrawer.vue';
import { useAuth } from './composables/useAuth';

const { refreshAuth } = useAuth();

onMounted(() => {
  refreshAuth();
});
</script>

<template>
  <div id="th-app">
    <Navbar />
    <main>
      <RouterView />
    </main>
    <Footer />
    <WishlistDrawer />
  </div>
</template>
