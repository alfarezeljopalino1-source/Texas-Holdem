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

const displayLabel = computed(() => {
  const raw = String(props.label || '').trim();
  if (!raw) return '';
  return raw.toLowerCase().replace(/(^|\s|-)([a-z])/g, (_, sep, ch) => `${sep}${ch.toUpperCase()}`);
});
</script>

<template>
  <div
    class="atlas-divider"
    :class="{
      'atlas-divider--split': isSurfaceChange,
      'atlas-divider--same': !isSurfaceChange,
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
    <svg
      class="atlas-divider__waves"
      viewBox="0 0 1440 104"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <template v-if="isSurfaceChange">
        <path
          class="atlas-divider__layer atlas-divider__layer--back"
          d="M0,56 C185,26 355,78 595,52 C835,26 1020,16 1235,44 C1340,58 1398,48 1440,38 L1440,106 L0,106 Z"
        />
        <path
          class="atlas-divider__layer atlas-divider__layer--mid"
          d="M0,66 C235,44 435,84 715,54 C970,27 1190,66 1440,48 L1440,106 L0,106 Z"
        />
        <path
          class="atlas-divider__layer atlas-divider__layer--front"
          d="M0,74 C195,48 415,90 660,64 C905,38 1110,28 1300,56 C1368,66 1412,62 1440,58 L1440,106 L0,106 Z"
        />
        <path
          class="atlas-divider__contour atlas-divider__contour--echo"
          d="M0,56 C185,26 355,78 595,52 C835,26 1020,16 1235,44 C1340,58 1398,48 1440,38"
          vector-effect="non-scaling-stroke"
        />
        <path
          class="atlas-divider__contour atlas-divider__contour--main"
          d="M0,74 C195,48 415,90 660,64 C905,38 1110,28 1300,56 C1368,66 1412,62 1440,58"
          vector-effect="non-scaling-stroke"
        />
      </template>
      <template v-else>
        <path
          class="atlas-divider__ribbon"
          d="M0,52 C220,24 440,80 720,52 C1000,24 1220,80 1440,52 C1220,66 1000,40 720,68 C440,94 220,42 0,68 Z"
        />
        <path
          class="atlas-divider__contour atlas-divider__contour--echo"
          d="M0,52 C220,24 440,80 720,52 C1000,24 1220,80 1440,52"
          vector-effect="non-scaling-stroke"
        />
        <path
          class="atlas-divider__contour atlas-divider__contour--main"
          d="M0,68 C220,42 440,94 720,68 C1000,40 1220,66 1440,52"
          vector-effect="non-scaling-stroke"
        />
      </template>
    </svg>

    <div v-if="displayLabel" class="atlas-divider__mark">
      <svg
        class="atlas-divider__star"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z"
          stroke="currentColor"
          stroke-width="1.35"
          stroke-linejoin="round"
        />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
      <span class="atlas-divider__label">{{ displayLabel }}</span>
    </div>
  </div>
</template>
