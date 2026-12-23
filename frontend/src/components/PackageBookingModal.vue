<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  X,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Tag,
  Ticket,
  UserCheck,
  Star,
  ArrowUpRight,
  Compass,
  Sparkles,
  RotateCcw,
  LogIn,
  UserPlus,
  Lock
} from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiah, formatRupiahStrict, onImgError } from '../utils/format';
import { useAuth } from '../composables/useAuth';
import { useTripCalculator } from '../composables/useTripCalculator';
import { useGuestTickets } from '../composables/useGuestTickets';
import { useI18n } from '../composables/useI18n';
import { useToast } from '../composables/useToast';
import TravelPassPrint from './TravelPassPrint.vue';
import QrisPaymentPanel from './QrisPaymentPanel.vue';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  paket: {
    type: Object,
    default: null
  },
  guides: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['update:modelValue', 'booked']);

const route = useRoute();
const router = useRouter();
const { user, isAuthenticated, refreshAuth } = useAuth();
const { recordBooking } = useGuestTickets();
const { t, localizeTier, localizeDurationType, localizePaket, localizeGuide, localizeBooking } = useI18n();
const { showToast } = useToast();

const modalScrollRef = ref(null);
const includeGuide = ref(false);
const submitting = ref(false);
const errorMsg = ref('');
const createdBooking = ref(null);

const form = ref({
  namaPemesan: '',
  noWa: '',
  tanggalKunjungan: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
  jumlahOrang: 2,
  catatan: ''
});

const activePaket = computed(() => (props.paket ? localizePaket(props.paket) : null));

const recommendedGuide = computed(() => {
  if (!activePaket.value) return null;
  const raw =
    activePaket.value.guide ||
    props.guides.find((g) => g.koridor === activePaket.value.koridor) ||
    props.guides[0] ||
    null;
  return localizeGuide(raw);
});

const paxRef = computed(() => form.value.jumlahOrang);
const { breakdown } = useTripCalculator(activePaket, paxRef, includeGuide, recommendedGuide);

const localizedCreatedBooking = computed(() =>
  createdBooking.value ? localizeBooking(createdBooking.value) : null
);
const isCreatedPaid = computed(() =>
  Boolean(localizedCreatedBooking.value && localizedCreatedBooking.value.statusPembayaran === 'paid')
);

function prefillFromUser() {
  if (user.value) {
    if (!form.value.namaPemesan) form.value.namaPemesan = user.value.nama || '';
    if (!form.value.noWa) form.value.noWa = user.value.noWa || '';
  }
}

function closeModal() {
  emit('update:modelValue', false);
}

function resetReservationView() {
  createdBooking.value = null;
  errorMsg.value = '';
  if (modalScrollRef.value) {
    modalScrollRef.value.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function navigateFromModal(target) {
  closeModal();
  router.push(target);
}

function syncBodyState(open) {
  if (typeof document === 'undefined') return;
  document.body.style.overflow = open ? 'hidden' : '';
  document.body.classList.toggle('has-printable-pass', Boolean(open && isCreatedPaid.value));
}

function handleKeydown(e) {
  if (e.key === 'Escape' && props.modelValue) {
    closeModal();
  }
}

function buildRedirectPath() {
  if (activePaket.value?.id) {
    return `/paspor?paket=${encodeURIComponent(activePaket.value.id)}`;
  }
  return '/paspor';
}

function goToLogin(tab = 'login') {
  const redirect = buildRedirectPath();
  closeModal();
  router.push({
    path: '/login',
    query: tab === 'register' ? { tab: 'register', redirect } : { redirect }
  });
}

async function submitReservation() {
  if (!activePaket.value) return;
  if (!isAuthenticated.value) {
    goToLogin('login');
    return;
  }
  errorMsg.value = '';
  submitting.value = true;
  try {
    const res = await apiRequest('/api/bookings', {
      method: 'POST',
      body: {
        namaPemesan: form.value.namaPemesan,
        noWa: form.value.noWa,
        tanggalKunjungan: form.value.tanggalKunjungan,
        jumlahOrang: Number(form.value.jumlahOrang) || 1,
        paketId: activePaket.value.id,
        includeGuide: includeGuide.value,
        catatan: form.value.catatan
      }
    });
    createdBooking.value = res.data;
    if (res.data?.statusPembayaran === 'paid') {
      recordBooking(res.data);
      showToast('Travel Pass & E-Kupon berhasil diterbitkan!');
    } else {
      showToast('Kode QRIS Xendit siap. Selesaikan pembayaran untuk menerbitkan tiket.', 'info');
    }
    await refreshAuth(true);
    emit('booked', res.data);
    if (modalScrollRef.value) {
      modalScrollRef.value.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } catch (err) {
    errorMsg.value =
      err.message || ('Reservasi gagal diproses.');
  } finally {
    submitting.value = false;
  }
}

async function handleQrisPaid(updatedBooking) {
  createdBooking.value = updatedBooking;
  recordBooking(updatedBooking);
  await refreshAuth(true);
  emit('booked', updatedBooking);
  if (modalScrollRef.value) {
    modalScrollRef.value.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function handleQrisUpdated(updatedBooking) {
  if (updatedBooking) {
    createdBooking.value = updatedBooking;
  }
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen && !isAuthenticated.value) {
      goToLogin('login');
      return;
    }
    if (isOpen) {
      createdBooking.value = null;
      errorMsg.value = '';
      includeGuide.value = false;
      prefillFromUser();
      if (modalScrollRef.value) {
        modalScrollRef.value.scrollTop = 0;
      }
    }
    syncBodyState(isOpen);
  }
);

watch(
  () => props.paket?.id,
  () => {
    createdBooking.value = null;
    errorMsg.value = '';
    includeGuide.value = false;
    if (modalScrollRef.value) {
      modalScrollRef.value.scrollTop = 0;
    }
  }
);

watch(createdBooking, () => {
  syncBodyState(props.modelValue);
});

watch(user, prefillFromUser);

onMounted(() => {
  prefillFromUser();
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
    document.body.classList.remove('has-printable-pass');
  }
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue && activePaket"
      class="pkt-modal-backdrop"
      :class="{ 'printable-pass-modal': isCreatedPaid }"
      role="dialog"
      aria-modal="true"
      :aria-label="activePaket.nama"
      @click.self="closeModal"
    >
      <div class="pkt-modal-panel">
        <header class="pkt-modal__head no-print">
          <div class="pkt-modal__head-meta">
            <div class="pkt-modal__badges">
              <span class="badge badge--terracotta">
                <MapPin :size="11" />
                {{ activePaket.kabupaten }}
              </span>
              <span class="badge" :class="activePaket.durasiTipe === 'half-day' ? 'badge--teal' : 'badge--vibe'">
                <Clock :size="11" />
                {{ localizeDurationType(activePaket.durasiTipe) }} · {{ localizeTier(activePaket.tierBudget) }}
              </span>
              <span class="badge badge--teal">{{ activePaket.diskonLabel }}</span>
            </div>
            <h2 class="pkt-modal__title">{{ activePaket.nama }}</h2>
            <p class="pkt-modal__subtitle">
              {{ activePaket.koridor }} · {{ activePaket.durasi }} · {{ activePaket.stops?.length || 0 }}
              {{ 'titik perjalanan terarah' }}
            </p>
          </div>

          <div class="pkt-modal__head-actions">
            <button
              type="button"
              class="nav-icon-btn pkt-modal__close"
              :aria-label="'Tutup rincian paket'"
              @click="closeModal"
            >
              <X :size="19" />
            </button>
          </div>
        </header>

        <div ref="modalScrollRef" class="pkt-modal__body">
          <div v-if="localizedCreatedBooking && !isCreatedPaid" class="pkt-modal__success-view">
            <QrisPaymentPanel
              :booking="localizedCreatedBooking"
              @paid="handleQrisPaid"
              @updated="handleQrisUpdated"
              @close="closeModal"
            />
          </div>

          <div v-else-if="localizedCreatedBooking && isCreatedPaid" class="pkt-modal__success-view">
            <div class="alert alert--success no-print pkt-modal__success-alert">
              <div>
                <strong>
                  {{
                    `Pembayaran Lunas · Reservasi ${localizedCreatedBooking.bookingId} Terkonfirmasi!`
                  }}
                </strong>
                <div style="font-size: 0.85rem; margin-top: 0.2rem;">
                  {{
                    'Travel Pass & E-Kupon resmi diterbitkan dan tersimpan di Paspor Perjalanan Anda.'
                  }}
                </div>
              </div>
              <div style="display: flex; gap: 0.55rem; flex-wrap: wrap;">
                <button type="button" class="btn btn--outline btn--sm" @click="resetReservationView">
                  <RotateCcw :size="14" />
                  {{ 'Ubah / Pesan Lagi' }}
                </button>
                <button type="button" class="btn btn--primary btn--sm" @click="closeModal">
                  {{ 'Selesai' }}
                </button>
              </div>
            </div>

            <TravelPassPrint :booking="localizedCreatedBooking" :budget-summary="breakdown" />
          </div>

          <div v-else class="pkt-modal__grid">
            <div class="pkt-modal__details">
              <div class="pkt-modal__hero">
                <img
                  :src="activePaket.gambar"
                  :alt="activePaket.nama"
                  class="pkt-modal__hero-img"
                  @error="onImgError($event, '/assets/images/wisata-prambanan.jpg')"
                />
                <div class="pkt-modal__hero-overlay">
                  <span class="badge badge--vibe" style="background: rgba(17, 28, 36, 0.78); color: #F8F6F1; border-color: rgba(255,255,255,0.2);">
                    <Compass :size="12" />
                    {{ activePaket.kategori }}
                  </span>
                  <span class="mono" style="font-size: 0.78rem; color: #F8F6F1; background: rgba(17,28,36,0.72); padding: 0.28rem 0.65rem; border-radius: 999px;">
                    {{ formatRupiahStrict(activePaket.harga) }} / {{ 'org' }}
                  </span>
                </div>
              </div>

              <section class="pkt-modal__section">
                <div class="eyebrow">
                  <Compass :size="13" />
                  <span>{{ 'Tentang Wisata & Konsep Perjalanan' }}</span>
                </div>
                <p class="pkt-modal__lead-text">{{ activePaket.ringkasan }}</p>

                <div class="pkt-modal__quickfacts">
                  <div class="pkt-fact">
                    <span>{{ 'Durasi Trip' }}</span>
                    <strong>{{ activePaket.durasi }}</strong>
                  </div>
                  <div class="pkt-fact">
                    <span>{{ 'Titik Wisata' }}</span>
                    <strong class="mono">{{ activePaket.stops?.length || 0 }} {{ 'destinasi' }}</strong>
                  </div>
                  <div class="pkt-fact">
                    <span>{{ 'Voucher UMKM Rute' }}</span>
                    <strong style="color: var(--accent-teal);">
                      1× pakai · {{ activePaket.totalUmkmRute || activePaket.coupons?.length || 0 }} UMKM pilihan
                    </strong>
                  </div>
                </div>
              </section>

              <section v-if="activePaket.stops?.length" class="pkt-modal__section">
                <div class="eyebrow">
                  <Clock :size="13" />
                  <span>{{ 'Rangkaian Perjalanan Searah' }}</span>
                </div>
                <p class="pkt-modal__subdesc">
                  Satu paket mencakup beberapa tempat wisata searah. Setiap pemberhentian memiliki mitra UMKM, dan 1 voucher Anda bebas ditukar sekali di wisata mana pun (hanya berlaku 1× pakai).
                </p>

                <div class="pkt-timeline">
                  <div v-for="stop in activePaket.stops" :key="stop.urutan" class="pkt-timeline__item">
                    <div class="pkt-timeline__marker mono">0{{ stop.urutan }}</div>
                    <div class="pkt-timeline__card">
                      <img
                        :src="stop.gambar"
                        :alt="stop.namaWisata"
                        class="pkt-timeline__img"
                        loading="lazy"
                        @error="onImgError($event, '/assets/images/wisata-keraton.jpg')"
                      />
                      <div class="pkt-timeline__content">
                        <div class="pkt-timeline__top">
                          <span class="mono pkt-timeline__slot">
                            {{ stop.waktuSlot }} · {{ stop.jamLabel }}
                          </span>
                          <span class="mono pkt-timeline__ticket">
                            {{ stop.hargaTiket > 0 ? formatRupiah(stop.hargaTiket) : 'Tiket Gratis' }}
                          </span>
                        </div>
                        <div class="pkt-timeline__title-row">
                          <strong>{{ stop.namaWisata }}</strong>
                          <button
                            type="button"
                            class="pkt-timeline__link"
                            @click="navigateFromModal(`/destinasi/${stop.wisataId}`)"
                          >
                            {{ 'Detail Titik' }}
                            <ArrowUpRight :size="12" />
                          </button>
                        </div>
                        <p v-if="stop.catatanRute" class="pkt-timeline__note">
                          {{ stop.catatanRute }}
                        </p>
                        <div v-if="stop.umkmList && stop.umkmList.length > 0" class="pkt-stop-umkm">
                          <span class="pkt-stop-umkm__label mono">UMKM di titik ini:</span>
                          <span
                            v-for="u in stop.umkmList.slice(0, 3)"
                            :key="u.id"
                            class="pkt-stop-umkm__chip"
                          >
                            {{ u.nama }} (-{{ u.diskonPersen }}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section class="pkt-modal__section">
                <div class="eyebrow eyebrow--teal">
                  <Sparkles :size="13" />
                  <span>{{ 'Apa Saja yang Didapat Wisatawan' }}</span>
                </div>

                <ul v-if="activePaket.fasilitas?.length" class="pkt-benefit-list">
                  <li v-for="(item, idx) in activePaket.fasilitas" :key="idx" class="pkt-benefit-item">
                    <CheckCircle2 :size="16" class="pkt-benefit-item__icon" />
                    <span>{{ item }}</span>
                  </li>
                </ul>

                <div class="pkt-clarity-grid">
                  <div class="pkt-clarity-card pkt-clarity-card--in">
                    <div class="pkt-clarity-card__head">
                      <CheckCircle2 :size="15" />
                      <strong>{{ t('paket.includedLabel') }}</strong>
                    </div>
                    <p>{{ activePaket.termasukInfo }}</p>
                  </div>

                  <div class="pkt-clarity-card pkt-clarity-card--out">
                    <div class="pkt-clarity-card__head">
                      <XCircle :size="15" />
                      <strong>{{ t('paket.excludedLabel') }}</strong>
                    </div>
                    <p>{{ activePaket.tidakTermasukInfo }}</p>
                  </div>
                </div>

                <div v-if="activePaket.coupons?.length" class="pkt-coupons-box">
                  <div class="inspector-coupons__title" style="margin-bottom: 0.45rem;">
                    <Tag :size="14" />
                    <span>Pilihan UMKM &amp; Aturan 1× Voucher</span>
                  </div>
                  <p style="font-size: 0.8rem; color: var(--ink-secondary); margin-bottom: 0.65rem;">
                    1 kode voucher diterbitkan per reservasi paket. Bebas ditukarkan di salah satu UMKM di pemberhentian wisata mana pun—setelah dipakai 1 kali, voucher tidak berlaku lagi.
                  </p>
                  <div class="pkt-coupons-grid">
                    <div v-for="cp in activePaket.coupons" :key="cp.kodeKupon" class="pkt-coupon-tile">
                      <div>
                        <strong>{{ cp.namaUmkm }}</strong>
                        <div class="pkt-coupon-tile__menu">{{ cp.menuAndalan }}</div>
                        <span class="mono pkt-coupon-tile__cat">{{ cp.alamat || cp.kabupaten }}</span>
                      </div>
                      <span class="mono badge badge--terracotta">-{{ cp.diskonPersen }}%</span>
                    </div>
                  </div>
                </div>

                <div v-if="recommendedGuide" class="pkt-guide-banner">
                  <div class="pkt-guide-banner__left">
                    <div class="guide-avatar" style="width: 44px; height: 44px; font-size: 0.9rem;">
                      {{ recommendedGuide.inisial }}
                    </div>
                    <div>
                      <div style="font-size: 0.72rem; color: var(--accent-teal); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;">
                        {{ 'Opsi Pemandu Spesialis Koridor' }}
                      </div>
                      <strong>{{ recommendedGuide.nama }}</strong>
                      <div style="font-size: 0.8rem; color: var(--ink-secondary);">
                        {{ recommendedGuide.pengalaman }} · {{ (recommendedGuide.bahasa || []).join(', ') }}
                      </div>
                    </div>
                  </div>
                  <div style="text-align: right;">
                    <div class="mono" style="font-size: 0.78rem; display: inline-flex; align-items: center; gap: 0.25rem; font-weight: 700;">
                      <Star :size="12" fill="#C88A24" color="#C88A24" />
                      {{ recommendedGuide.rating.toFixed(1) }}
                    </div>
                    <div class="mono" style="font-size: 0.84rem; font-weight: 700; color: var(--ink-slate);">
                      +{{ formatRupiahStrict(recommendedGuide.tarifPerSesi) }}
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <aside class="pkt-modal__booking no-print">
              <div class="pkt-booking-card">
                <div class="pkt-booking-card__head">
                  <div>
                    <div class="eyebrow">
                      <Ticket :size="13" />
                      <span>{{ isAuthenticated ? 'Pesan Paket Perjalanan' : 'Masuk Akun untuk Memesan' }}</span>
                    </div>
                    <h3>Hitung Budget &amp; Pesan</h3>
                  </div>
                </div>

                <div class="calc-breakdown">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                    <span style="font-weight: 700;">{{ t('paket.participants') }}</span>
                    <div style="display: inline-flex; align-items: center; gap: 0.5rem;">
                      <button
                        type="button"
                        class="btn btn--outline btn--sm"
                        style="padding: 0.2rem 0.65rem;"
                        :aria-label="'Kurangi peserta'"
                        @click="form.jumlahOrang = Math.max(1, Number(form.jumlahOrang) - 1)"
                      >
                        −
                      </button>
                      <strong class="mono" style="min-width: 28px; text-align: center;">{{ form.jumlahOrang }}</strong>
                      <button
                        type="button"
                        class="btn btn--outline btn--sm"
                        style="padding: 0.2rem 0.65rem;"
                        :aria-label="'Tambah peserta'"
                        @click="form.jumlahOrang = Math.min(50, Number(form.jumlahOrang) + 1)"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <label v-if="recommendedGuide" class="calc-guide-toggle">
                    <input v-model="includeGuide" type="checkbox" />
                    <div style="flex: 1;">
                      <div style="font-weight: 700; font-size: 0.86rem; display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap;">
                        <UserCheck :size="14" style="color: var(--accent-teal);" />
                        <span>{{ t('paket.includeGuideLabel') }} ({{ recommendedGuide.nama }})</span>
                      </div>
                      <div style="font-size: 0.74rem; color: var(--ink-muted);">
                        +{{ formatRupiahStrict(recommendedGuide.tarifPerSesi) }} · {{ t('paket.guideFlatNote') }}
                      </div>
                    </div>
                  </label>

                  <div class="calc-row">
                    <span>{{ t('paket.ticketCoord') }} ({{ breakdown.pax }} × {{ formatRupiahStrict(breakdown.tiketPaketPerOrang) }})</span>
                    <span class="mono">{{ formatRupiahStrict(breakdown.tiketPaketTotal) }}</span>
                  </div>
                  <div v-if="breakdown.guideFee > 0" class="calc-row">
                    <span>{{ t('paket.guideFee') }}</span>
                    <span class="mono">{{ formatRupiahStrict(breakdown.guideFee) }}</span>
                  </div>
                  <div class="calc-row calc-row--discount">
                    <span>
                      {{ 'Kupon Makan Sekitar Wisata' }}
                      ({{ breakdown.jumlahKupon > 0 ? `${breakdown.jumlahKupon} ${'warung'} · ` : '' }}~{{ breakdown.diskonPersen }}%)
                    </span>
                    <span class="mono">{{ 'Sudah Termasuk' }}</span>
                  </div>
                  <div class="calc-row calc-row--total">
                    <span>{{ 'Total Paket' }}</span>
                    <span class="mono">{{ formatRupiahStrict(breakdown.grandTotal) }}</span>
                  </div>
                  <div class="mono" style="font-size: 0.75rem; color: var(--ink-muted); text-align: right;">
                    ≈ {{ formatRupiahStrict(breakdown.perOrangNet) }} / {{ t('paket.perPersonNet') }}
                  </div>
                </div>

                <form v-if="isAuthenticated" @submit.prevent="submitReservation" style="display: grid; gap: 0.8rem;">
                  <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>

                  <div class="field">
                    <label class="field__label" for="modal-bk-nama">{{ t('pass.orderer') }}</label>
                    <input
                      id="modal-bk-nama"
                      v-model="form.namaPemesan"
                      type="text"
                      required
                      class="field__input"
                      placeholder="Dimas Pratama"
                    />
                  </div>

                  <div class="form-grid-2">
                    <div class="field">
                      <label class="field__label" for="modal-bk-wa">WhatsApp</label>
                      <input
                        id="modal-bk-wa"
                        v-model="form.noWa"
                        type="tel"
                        required
                        class="field__input"
                        placeholder="081234567890"
                      />
                    </div>
                    <div class="field">
                      <label class="field__label" for="modal-bk-tgl">{{ t('pass.date') }}</label>
                      <input
                        id="modal-bk-tgl"
                        v-model="form.tanggalKunjungan"
                        type="date"
                        required
                        class="field__input"
                      />
                    </div>
                  </div>

                  <div class="field">
                    <label class="field__label" for="modal-bk-catatan">
                      {{ 'Catatan Khusus (opsional)' }}
                    </label>
                    <input
                      id="modal-bk-catatan"
                      v-model="form.catatan"
                      type="text"
                      class="field__input"
                      :placeholder="'Misal: rombongan keluarga, fokus kuliner'"
                    />
                  </div>

                  <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
                    <Ticket :size="16" />
                    {{ submitting ? t('paket.issuingPass') : t('paket.issuePass') }}
                  </button>

                  <p style="font-size: 0.75rem; color: var(--ink-muted); text-align: center; line-height: 1.45;">
                    {{ t('paket.noGatewayNote') }}
                  </p>
                </form>

                <div v-else class="pkt-login-gate">
                  <div class="pkt-login-gate__icon">
                    <Lock :size="18" />
                  </div>
                  <strong class="pkt-login-gate__title">Masuk dulu untuk memesan paket</strong>
                  <p class="pkt-login-gate__desc">
                    Buat akun atau masuk terlebih dahulu agar Travel Pass &amp; e-kupon 1× pakai tersimpan aman di Paspor Anda.
                  </p>
                  <div class="pkt-login-gate__actions">
                    <button type="button" class="btn btn--primary btn--sm btn--full" @click="goToLogin('login')">
                      <LogIn :size="15" />
                      Masuk Akun
                    </button>
                    <button type="button" class="btn btn--outline btn--sm btn--full" @click="goToLogin('register')">
                      <UserPlus :size="15" />
                      Daftar Baru
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
