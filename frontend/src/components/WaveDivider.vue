<script setup>
import { computed } from 'vue';

const props = defineProps({
  topBg: {
    type: String,
    default: 'var(--bg-ivory)'
  },
  bottomBg: {
    type: String,
    default: 'var(--bg-ivory)'
  },
  label: {
    type: String,
    default: ''
  },
  darkBottom: {
    type: Boolean,
    default: false
  },
  flip: {
    type: Boolean,
    default: false
  }
});

const isSurfaceChange = computed(() => props.topBg !== props.bottomBg);
const isDarkTransition = computed(
  () => props.darkBottom || String(props.bottomBg).includes('slate')
);
</script>

<template>
  <div
    class="atlas-divider"
    :class="{
      'atlas-divider--split': isSurfaceChange,
      'atlas-divider--dark': isDarkTransition,
      'is-flipped': flip
    }"
    :style="{
      '--divider-top': topBg,
      '--divider-bottom': bottomBg
    }"
    v-reveal
    aria-hidden="true"
  >
    <!-- Soft layered architectural paper transition when background color shifts -->
    <div v-if="isSurfaceChange" class="atlas-divider__band">
      <div class="atlas-divider__ledge atlas-divider__ledge--back"></div>
      <div class="atlas-divider__ledge atlas-divider__ledge--front"></div>
    </div>

    <!-- Centered editorial hairline rule + cartographic compass-diamond emblem -->
    <div class="container atlas-divider__inner">
      <span class="atlas-divider__line atlas-divider__line--left"></span>

      <div class="atlas-divider__emblem">
        <span class="atlas-divider__pip"></span>
        <span v-if="label" class="atlas-divider__label mono">{{ label }}</span>
        <svg
          class="atlas-divider__compass"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M14 2L16.8 11.2L26 14L16.8 16.8L14 26L11.2 16.8L2 14L11.2 11.2L14 2Z"
            stroke="currentColor"
            stroke-width="1.25"
            stroke-linejoin="round"
          />
          <circle cx="14" cy="14" r="2.2" fill="currentColor" />
        </svg>
        <span class="atlas-divider__pip"></span>
      </div>

      <span class="atlas-divider__line atlas-divider__line--right"></span>
    </div>
  </div>
</template>
