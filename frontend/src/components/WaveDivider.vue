<script setup>
defineProps({
  topBg: {
    type: String,
    default: 'var(--bg-ivory)'
  },
  bottomBg: {
    type: String,
    default: 'var(--bg-ivory)'
  },
  waveColor: {
    type: String,
    default: '#D96B20'
  },
  flip: {
    type: Boolean,
    default: false
  }
});
</script>

<template>
  <div
    class="wave-divider"
    :class="{ 'is-flipped': flip }"
    :style="{ backgroundColor: topBg }"
    aria-hidden="true"
  >
    <!-- Left & right viewport gutters stay flush with the container brush tips -->
    <svg
      v-if="topBg !== bottomBg"
      class="wave-divider__wing"
      viewBox="0 0 100 44"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M0 24.5 L100 24.5 L100 44 L0 44 Z" :fill="bottomBg" />
    </svg>

    <!-- Tapered container-aligned brush stroke + exact centerline surface split -->
    <svg
      class="wave-divider__svg"
      viewBox="0 0 1320 44"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        v-if="topBg !== bottomBg"
        d="M0 24.5 C210 32.5 390 16.5 620 21.5 C830 26.5 1030 18 1320 23 L1320 44 L0 44 Z"
        :fill="bottomBg"
      />

      <!-- Subtle secondary brush wisps above main crest -->
      <path
        d="M110 19 C300 10 470 11 650 18 C470 14 300 13 110 20 Z"
        :fill="waveColor"
        opacity="0.72"
      />
      <path
        d="M785 24 C955 16 1115 17 1240 23 C1115 19 955 19 785 25 Z"
        :fill="waveColor"
        opacity="0.72"
      />

      <!-- Primary organic brush stroke tapering to crisp pointed ends -->
      <path
        d="M0 24 C210 31 390 13 620 18 C830 23 1030 14 1320 23 C1030 22 830 30 620 25 C390 20 210 34 0 25 Z"
        :fill="waveColor"
      />

      <!-- Fine light highlight streak inside brush stroke -->
      <path
        d="M360 19 C490 16 590 17 700 21 C590 19 490 18 360 20 Z"
        fill="#FFFFFF"
        opacity="0.52"
      />
    </svg>

    <svg
      v-if="topBg !== bottomBg"
      class="wave-divider__wing"
      viewBox="0 0 100 44"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M0 23 L100 23 L100 44 L0 44 Z" :fill="bottomBg" />
    </svg>
  </div>
</template>
