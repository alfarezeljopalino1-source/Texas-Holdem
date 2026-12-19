<script setup>
import { useRoute } from 'vue-router';
import { useI18n } from '../composables/useI18n';
import PackagePlannerStudio from '../components/PackagePlannerStudio.vue';

const route = useRoute();
const { t } = useI18n();
</script>

<template>
  <div class="page-shell">
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header no-print">
          <div>
            <h1 class="section-header__title">{{ t('paket.title') }}</h1>
            <p class="section-header__desc">{{ t('paket.desc') }}</p>
          </div>
        </div>

        <PackagePlannerStudio
          :portal-mode="false"
          :initial-paket-id="String(route.query.id || '')"
          :initial-tier="String(route.query.tier || 'semua')"
          :initial-durasi="String(route.query.durasi || 'semua')"
          :initial-kabupaten="String(route.query.kabupaten || 'Semua')"
          :show-guides-directory="true"
        />
      </div>
    </section>
  </div>
</template>
