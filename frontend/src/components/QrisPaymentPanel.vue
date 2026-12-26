<script setup>
import { ref, computed, watchEffect, onMounted, onUnmounted } from 'vue';
import QRCode from 'qrcode';
import { QrCode, RefreshCw, Clock, ShieldCheck, AlertCircle } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict } from '../utils/format';
import { useToast } from '../composables/useToast';

const props = defineProps({
  booking: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(['paid', 'updated', 'close']);

const { showToast } = useToast();
const qrSvg = ref('');
const manualChecking = ref(false);
const polling = ref(false);
const errorMsg = ref('');
const nowTs = ref(Date.now());

let tickTimer = null;
let pollTimer = null;

const expiresMs = computed(() => {
  const iso = props.booking?.payment?.expiresAt;
  if (!iso) return 0;
  const parsed = new Date(iso).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
});

const remainingSeconds = computed(() => {
  if (!expiresMs.value) return 0;
  return Math.max(0, Math.floor((expiresMs.value - nowTs.value) / 1000));
});

const isExpired = computed(() => {
  if (props.booking?.statusPembayaran === 'expired') return true;
  return Boolean(expiresMs.value && remainingSeconds.value <= 0 && props.booking?.statusPembayaran !== 'paid');
});

const countdownText = computed(() => {
  const s = remainingSeconds.value;
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
});

const isTestMode = computed(() => Boolean(props.booking?.payment?.isTestMode));

watchEffect(async () => {
  const qrString = props.booking?.payment?.qrString;
  if (!qrString) {
    qrSvg.value = '';
    return;
  }
  try {
    qrSvg.value = await QRCode.toString(qrString, {
      type: 'svg',
      margin: 2,
      width: 224,
      color: { dark: '#0D1B22', light: '#FFFFFF' }
    });
  } catch {
    qrSvg.value = '';
  }
});

function stopTimers() {
  if (tickTimer) {
    window.clearInterval(tickTimer);
    tickTimer = null;
  }
  if (pollTimer) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function checkPaymentStatus({ silent = false } = {}) {
  if (!props.booking?.bookingId || manualChecking.value || polling.value) return;
  if (!silent) {
    errorMsg.value = '';
    manualChecking.value = true;
  } else {
    polling.value = true;
  }
  try {
    const res = await apiRequest(`/api/bookings/${encodeURIComponent(props.booking.bookingId)}/payment/sync`, {
      method: 'POST'
    });
    const updated = res.data;
    emit('updated', updated);
    if (updated?.statusPembayaran === 'paid') {
      stopTimers();
      showToast('Pembayaran QRIS masuk! Tiket & E-Kupon resmi terbit.');
      emit('paid', updated);
    } else if (!silent) {
      showToast(res.message || 'Pembayaran belum diterima.', 'info');
    }
  } catch (err) {
    if (!silent) {
      errorMsg.value = err.message || 'Gagal memeriksa status pembayaran.';
    }
  } finally {
    if (!silent) {
      manualChecking.value = false;
    } else {
      polling.value = false;
    }
  }
}

onMounted(() => {
  tickTimer = window.setInterval(() => {
    nowTs.value = Date.now();
  }, 1000);
  if (props.booking?.statusPembayaran === 'unpaid' && !isExpired.value) {
    checkPaymentStatus({ silent: true });
  }
  pollTimer = window.setInterval(() => {
    if (props.booking?.statusPembayaran === 'unpaid' && !isExpired.value) {
      checkPaymentStatus({ silent: true });
    }
  }, 3000);
});

onUnmounted(stopTimers);
</script>

<template>
  <section class="qris-panel" aria-label="Pembayaran QRIS Xendit">
    <div class="qris-panel__head">
      <div>
        <div class="qris-panel__kicker">
          <QrCode :size="14" />
          <span>Pembayaran QRIS via Xendit</span>
          <span v-if="isTestMode" class="qris-panel__sandbox">Sandbox</span>
        </div>
        <h3 class="qris-panel__title">{{ booking.namaPaket }}</h3>
        <p class="qris-panel__meta mono">
          ID {{ booking.bookingId }} · {{ booking.tanggalKunjungan }} · {{ booking.jumlahOrang }} orang
        </p>
      </div>

      <div class="qris-panel__amount-box">
        <span>Total Pembayaran</span>
        <strong class="mono">{{ formatRupiahStrict(booking.totalEstimasi) }}</strong>
      </div>
    </div>

    <div class="qris-panel__body">
      <div class="qris-card">
        <div class="qris-card__brand">
          <strong>QRIS</strong>
          <span>Texas Holdem Tour</span>
        </div>

        <div v-if="isExpired" class="qris-card__expired">
          <AlertCircle :size="30" />
          <strong>Kode QRIS Kedaluwarsa</strong>
          <span>Silakan buat reservasi baru untuk menerbitkan kode pembayaran baru.</span>
        </div>

        <div v-else-if="qrSvg" class="qris-card__qr" v-html="qrSvg" aria-label="Kode QRIS Xendit"></div>

        <div v-else class="qris-card__expired">
          <AlertCircle :size="26" />
          <strong>Kode QR belum tersedia</strong>
          <span>Tekan Cek Status atau buat ulang reservasi.</span>
        </div>

        <div class="qris-card__foot">
          <Clock :size="14" />
          <span v-if="isExpired">Waktu pembayaran habis</span>
          <span v-else>Berlaku <strong class="mono">{{ countdownText }}</strong> lagi</span>
        </div>
      </div>

      <div class="qris-panel__info">
        <div class="qris-panel__notice">
          <ShieldCheck :size="17" class="qris-panel__notice-icon" />
          <div>
            <strong>Tiket &amp; E-Kupon terbit setelah lunas</strong>
            <p>
              Travel Pass QR dan kode voucher UMKM 1× pakai terkunci sampai pembayaran QRIS terverifikasi oleh Xendit.
            </p>
          </div>
        </div>

        <p class="qris-panel__wallets">
          Pindai melalui GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin', BRImo, BNI Mobile, atau aplikasi bank lain yang mendukung QRIS.
        </p>

        <div v-if="errorMsg" class="alert alert--error" style="font-size: 0.84rem;" role="alert">
          {{ errorMsg }}
        </div>

        <div class="qris-panel__live-state" role="status" aria-live="polite">
          <span class="qris-panel__pulse" :class="{ 'is-expired': isExpired }" aria-hidden="true"></span>
          <span v-if="isExpired">Tagihan kedaluwarsa. Buat reservasi baru untuk kode QRIS baru.</span>
          <span v-else>Menunggu pembayaran masuk · tiket terbit otomatis begitu lunas</span>
        </div>

        <p v-if="isTestMode" class="qris-panel__sandbox-note">
          Mode Tes aktif (QR ID: <code class="mono">{{ booking.payment?.qrId }}</code>). Tidak ada tombol pelunasan di website — pelunasan diverifikasi otomatis dari Xendit begitu pembayaran masuk.
        </p>

        <div class="qris-panel__actions">
          <button
            type="button"
            class="btn btn--outline btn--full"
            :disabled="manualChecking"
            @click="checkPaymentStatus({ silent: false })"
          >
            <RefreshCw :size="16" :class="{ 'is-spinning': manualChecking }" />
            <span>{{ manualChecking ? 'Memeriksa status...' : 'Periksa Ulang Status' }}</span>
          </button>

          <button
            type="button"
            class="btn btn--ghost-dark btn--full"
            @click="emit('close')"
          >
            <span>Tutup &amp; Bayar Nanti di Paspor</span>
          </button>
        </div>

        <div class="qris-panel__auto">
          <span>Status diperiksa otomatis ke Xendit setiap 3 detik.</span>
        </div>
      </div>
    </div>
  </section>
</template>
