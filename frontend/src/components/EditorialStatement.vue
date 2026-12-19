<script setup>
import { ArrowRight } from 'lucide-vue-next';
import { useI18n } from '../composables/useI18n';

const { t } = useI18n();

defineProps({
  ctaTo: {
    type: [String, Object],
    default: '/beranda'
  }
});
</script>

<template>
  <section class="editorial-statement" v-reveal>
    <div class="container editorial-statement__grid">
      <div>
        <h2 class="editorial-statement__title">
          {{ t('statement.titleLead') }} <em>{{ t('statement.titleAccent') }}</em>
        </h2>
      </div>

      <div class="editorial-statement__aside">
        <p class="editorial-statement__body">{{ t('statement.desc') }}</p>
        <RouterLink :to="ctaTo" class="editorial-arrow-link">
          {{ t('statement.cta') }}
          <ArrowRight :size="17" />
        </RouterLink>
      </div>
    </div>
  </section>
</template>
