<script setup>
import { computed } from 'vue';
import { MessageCircle, Star, Globe, Award } from 'lucide-vue-next';
import { formatRupiahStrict, buildWhatsAppUrl } from '../utils/format';
import { useI18n } from '../composables/useI18n';

const props = defineProps({
  guide: {
    type: Object,
    required: true
  },
  contextLabel: {
    type: String,
    default: ''
  },
  recommended: {
    type: Boolean,
    default: false
  }
});

const { t, isEn, localizeGuide } = useI18n();
const displayGuide = computed(() => localizeGuide(props.guide));

const waHref = computed(() => {
  const focus = props.contextLabel || displayGuide.value.koridor || displayGuide.value.wilayah;
  const msg = isEn.value
    ? `Hello ${displayGuide.value.nama}, I found your local guide match on Texas Holdem Tour for ${focus} (${displayGuide.value.kabupaten}). Are you available for a tour session?`
    : `Halo Kak ${displayGuide.value.nama}, saya mendapatkan rekomendasi pemandu otomatis dari Texas Holdem Tour untuk area ${focus} (${displayGuide.value.kabupaten}). Apakah Kakak tersedia untuk jadwal pendampingan wisata?`;
  return buildWhatsAppUrl(displayGuide.value.noWa, msg);
});
</script>

<template>
  <article class="guide-card">
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
      <span class="badge" :class="recommended ? 'badge--terracotta' : 'badge--teal'">
        <Award :size="12" />
        {{ recommended ? t('guideCard.recommendedBadge') : displayGuide.koridor }}
      </span>
      <span class="mono" style="display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.82rem; font-weight: 700;">
        <Star :size="14" fill="#C88A24" color="#C88A24" />
        {{ displayGuide.rating.toFixed(1) }}
      </span>
    </div>

    <div class="guide-card__top">
      <div class="guide-card__avatar">{{ displayGuide.inisial }}</div>
      <div>
        <h3 class="guide-card__name">{{ displayGuide.nama }}</h3>
        <div class="guide-card__zone">{{ displayGuide.wilayah }} · {{ displayGuide.pengalaman }}</div>
      </div>
    </div>

    <p class="guide-card__spec">{{ displayGuide.spesialisasi }}</p>

    <div class="guide-card__langs">
      <span v-for="lang in displayGuide.bahasa" :key="lang" class="badge badge--vibe">
        <Globe :size="11" />
        {{ lang }}
      </span>
    </div>

    <div class="guide-card__footer">
      <div>
        <div style="font-size: 0.72rem; color: var(--ink-muted); text-transform: uppercase; letter-spacing: 0.06em;">
          {{ t('guideCard.ratePerSession') }}
        </div>
        <strong class="mono">{{ formatRupiahStrict(displayGuide.tarifPerSesi) }}</strong>
      </div>

      <a :href="waHref" target="_blank" rel="noopener noreferrer" class="btn btn--teal btn--sm">
        <MessageCircle :size="15" />
        {{ t('guideCard.contactWa') }}
      </a>
    </div>
  </article>
</template>
