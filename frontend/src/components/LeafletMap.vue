<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '../composables/useI18n';

const props = defineProps({
  wisataList: {
    type: Array,
    default: () => []
  },
  umkmList: {
    type: Array,
    default: () => []
  },
  corridorStops: {
    type: Array,
    default: () => []
  },
  ringCenter: {
    type: Array,
    default: null
  },
  highlightedId: {
    type: String,
    default: ''
  },
  center: {
    type: Array,
    default: () => [-7.8014, 110.3647]
  },
  zoom: {
    type: Number,
    default: 11
  },
  height: {
    type: String,
    default: '100%'
  },
  showLegend: {
    type: Boolean,
    default: true
  },
  focusPan: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['select-wisata', 'select-umkm']);
const { localizeSlot, localizeVibe, localizeUmkmCategory, localizeDestination, localizeUmkm, localizeRegion } = useI18n();

const mapEl = ref(null);
let map = null;
let layerGroup = null;
const markerRegistry = new Map();

function createPinIcon(variant, label = '', isActive = false) {
  return L.divIcon({
    className: 'th-pin-wrapper',
    html: `<div class="th-pin th-pin--${variant} ${isActive ? 'th-pin--active' : ''}">${label}</div>`,
    iconSize: variant === 'umkm' ? [24, 24] : [30, 30],
    iconAnchor: variant === 'umkm' ? [12, 12] : [15, 15],
    popupAnchor: [0, -14]
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLayers() {
  if (!map || !layerGroup) return;
  layerGroup.clearLayers();
  markerRegistry.clear();

  const bounds = [];

  if (Array.isArray(props.ringCenter) && props.ringCenter.length === 2) {
    L.circle(props.ringCenter, {
      radius: 850,
      color: '#0F766E',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#0F766E',
      fillOpacity: 0.08
    }).addTo(layerGroup);
  }

  if (Array.isArray(props.corridorStops) && props.corridorStops.length > 0) {
    const latLngs = props.corridorStops
      .filter((s) => Array.isArray(s.koordinat) && s.koordinat.length === 2)
      .map((s) => s.koordinat);

    if (latLngs.length >= 2) {
      L.polyline(latLngs, {
        color: '#C86428',
        weight: 4,
        opacity: 0.9,
        dashArray: '8 6'
      }).addTo(layerGroup);
    }

    props.corridorStops.forEach((stop, idx) => {
      if (!Array.isArray(stop.koordinat) || stop.koordinat.length < 2) return;
      const isActive = props.highlightedId && props.highlightedId === stop.wisataId;
      const marker = L.marker(stop.koordinat, {
        icon: createPinIcon('stop', String(stop.urutan || idx + 1), isActive),
        zIndexOffset: isActive ? 500 : 250
      });

      const stopLabel = 'Pemberhentian';
      const umkmCount = Array.isArray(stop.umkmList) ? stop.umkmList.length : 0;
      const umkmLine = umkmCount > 0
        ? `<div style="font-size:11px;font-weight:600;color:#0F766E;margin-top:4px;">${umkmCount} UMKM mitra tersedia</div>`
        : '';
      marker.bindPopup(
        `<div style="min-width:190px;font-family:var(--font-sans);">
          <div style="font-size:11px;font-weight:700;color:#C86428;text-transform:uppercase;">${stopLabel} ${stop.urutan || idx + 1} · ${escapeHtml(localizeSlot(stop.waktuSlot))} (${escapeHtml(stop.jamLabel)})</div>
          <div style="font-weight:700;font-size:14px;margin:3px 0;color:#111C24;">${escapeHtml(stop.namaWisata)}</div>
          <div style="font-size:12px;color:#3D4E5A;">${escapeHtml(stop.catatanRute)}</div>
          ${umkmLine}
        </div>`
      );

      marker.on('click', () => {
        if (stop.wisataId) emit('select-wisata', stop.wisataId);
      });

      marker.addTo(layerGroup);
      if (stop.wisataId) markerRegistry.set(stop.wisataId, { marker, type: 'stop', label: String(stop.urutan || idx + 1) });
      bounds.push(stop.koordinat);
    });
  }

  props.wisataList.forEach((rawW) => {
    if (!Array.isArray(rawW.koordinat) || rawW.koordinat.length < 2) return;
    const w = localizeDestination(rawW);
    const isActive = props.highlightedId && props.highlightedId === w.id;
    const marker = L.marker(w.koordinat, {
      icon: createPinIcon('wisata', 'W', isActive),
      zIndexOffset: isActive ? 600 : 120
    });

    marker.bindPopup(
      `<div style="min-width:200px;font-family:var(--font-sans);">
        <div style="font-size:11px;font-weight:700;color:#0F766E;text-transform:uppercase;">${escapeHtml(localizeRegion(w.kabupaten || w.wilayah))} · ${escapeHtml(localizeVibe(w.vibe || ''))}</div>
        <div style="font-weight:700;font-size:14px;margin:3px 0;color:#111C24;">${escapeHtml(w.nama)}</div>
        <div style="font-size:12px;color:#3D4E5A;margin-bottom:6px;">${escapeHtml(w.ringkas || w.alamat)}</div>
        <div style="font-size:11px;font-weight:600;color:#C86428;">${w.jumlahUmkm || 3}+ ${'UMKM Ring-1'}</div>
      </div>`
    );

    marker.on('click', () => emit('select-wisata', w.id));
    marker.addTo(layerGroup);
    markerRegistry.set(w.id, { marker, type: 'wisata', label: 'W' });
    bounds.push(w.koordinat);
  });

  props.umkmList.forEach((rawU) => {
    if (!Array.isArray(rawU.koordinat) || rawU.koordinat.length < 2) return;
    const u = localizeUmkm(rawU);
    const isActive = props.highlightedId && props.highlightedId === u.id;
    const marker = L.marker(u.koordinat, {
      icon: createPinIcon('umkm', 'U', isActive),
      zIndexOffset: isActive ? 550 : 80
    });

    marker.bindPopup(
      `<div style="min-width:190px;font-family:var(--font-sans);">
        <div style="font-size:11px;font-weight:700;color:#C86428;text-transform:uppercase;">UMKM ${escapeHtml(localizeUmkmCategory(u.kategori))} · ${'Diskon'} ${escapeHtml(u.diskonKupon)}</div>
        <div style="font-weight:700;font-size:14px;margin:3px 0;color:#111C24;">${escapeHtml(u.nama)}</div>
        <div style="font-size:12px;color:#3D4E5A;">${escapeHtml(u.menuAndalan)}</div>
      </div>`
    );

    marker.on('click', () => emit('select-umkm', u.id));
    marker.addTo(layerGroup);
    markerRegistry.set(u.id, { marker, type: 'umkm', label: 'U' });
    bounds.push(u.koordinat);
  });

  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
  } else if (bounds.length === 1) {
    map.setView(bounds[0], Math.max(props.zoom, 14));
  } else {
    map.setView(props.center, props.zoom);
  }
}

function updateHighlight(newId, oldId) {
  if (!map) return;
  if (oldId && markerRegistry.has(oldId)) {
    const prev = markerRegistry.get(oldId);
    prev.marker.setIcon(createPinIcon(prev.type, prev.label, false));
    prev.marker.setZIndexOffset(prev.type === 'stop' ? 250 : 120);
  }
  if (newId && markerRegistry.has(newId)) {
    const curr = markerRegistry.get(newId);
    curr.marker.setIcon(createPinIcon(curr.type, curr.label, true));
    curr.marker.setZIndexOffset(700);
    if (props.focusPan) {
      map.panTo(curr.marker.getLatLng(), { animate: true, duration: 0.45 });
    }
    if (window.innerWidth > 680) {
      curr.marker.openPopup();
    }
  }
}

onMounted(() => {
  map = L.map(mapEl.value, {
    scrollWheelZoom: false,
    zoomControl: true
  }).setView(props.center, props.zoom);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  layerGroup = L.layerGroup().addTo(map);
  renderLayers();

  window.setTimeout(() => {
    if (map) map.invalidateSize();
  }, 220);
});

onBeforeUnmount(() => {
  if (map) {
    map.remove();
    map = null;
  }
});

watch(
  () => [props.wisataList, props.umkmList, props.corridorStops, props.ringCenter],
  () => renderLayers(),
  { deep: true }
);

watch(
  () => props.highlightedId,
  (newId, oldId) => updateHighlight(newId, oldId)
);
</script>

<template>
  <div class="map-frame" :style="{ height, minHeight: height === '100%' ? '280px' : height }">
    <div ref="mapEl" class="map-frame__canvas" role="region" :aria-label="'Peta interaktif destinasi dan UMKM Yogyakarta'"></div>
    <div v-if="showLegend" class="map-legend">
      <span v-if="wisataList.length > 0" class="map-legend__item">
        <span class="map-legend__dot" style="background: #0F766E;"></span>
        {{ 'Destinasi Wisata' }}
      </span>
      <span v-if="umkmList.length > 0" class="map-legend__item">
        <span class="map-legend__dot" style="background: #C86428;"></span>
        {{ 'UMKM Ring-1' }}
      </span>
      <span v-if="corridorStops.length > 0" class="map-legend__item">
        <span class="map-legend__dot" style="background: #111C24;"></span>
        {{ 'Rute Koridor (Pagi → Sunset)' }}
      </span>
    </div>
  </div>
</template>
