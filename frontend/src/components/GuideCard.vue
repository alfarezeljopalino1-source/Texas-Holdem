<script setup>
import { computed } from 'vue';
import { MessageCircle, Star, Globe, Award } from 'lucide-vue-next';
import { formatRupiahStrict, buildWhatsAppUrl } from '../utils/format';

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

const waHref = computed(() => {
  const focus = props.contextLabel || props.guide.koridor || props.guide.wilayah;
  const msg = `Halo Kak ${props.guide.nama}, saya mendapatkan rekomendasi pemandu otomatis dari Texas Holdem Tour untuk area ${focus} (${props.guide.kabupaten}). Apakah Kakak tersedia untuk jadwal pendampingan wisata?`;
  return buildWhatsAppUrl(props.guide.noWa, msg);
});
</script>

<template>
  <article class="guide-card">
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
      <span class="badge" :class="recommended ? 'badge--terracotta' : 'badge--teal'">
        <Award :size="12" />
        {{ recommended ? 'Rekomendasi Otomatis Koridor' : guide.koridor }}
      </span>
      <span class="mono" style="display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.82rem; font-weight: 700;">
        <Star :size="14" fill="#C88A24" color="#C88A24" />
        {{ guide.rating.toFixed(1) }}
      </span>
    </div>

    <div class="guide-card__top">
      <div class="guide-card__avatar">{{ guide.inisial }}</div>
      <div>
        <h3 class="guide-card__name">{{ guide.nama }}</h3>
        <div class="guide-card__zone">{{ guide.wilayah }} · {{ guide.pengalaman }}</div>
      </div>
    </div>

    <p class="guide-card__spec">{{ guide.spesialisasi }}</p>

    <div class="guide-card__langs">
      <span v-for="lang in guide.bahasa" :key="lang" class="badge badge--vibe">
        <Globe :size="11" />
        {{ lang }}
      </span>
    </div>

    <div class="guide-card__footer">
      <div>
        <div style="font-size: 0.72rem; color: var(--ink-muted); text-transform: uppercase; letter-spacing: 0.06em;">
          Tarif / Sesi
        </div>
        <strong class="mono">{{ formatRupiahStrict(guide.tarifPerSesi) }}</strong>
      </div>

      <a :href="waHref" target="_blank" rel="noopener noreferrer" class="btn btn--teal btn--sm">
        <MessageCircle :size="15" />
        Hubungi via WA
      </a>
    </div>
  </article>
</template>
