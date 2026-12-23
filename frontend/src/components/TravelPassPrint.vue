<script setup>
import { ref, computed, watchEffect } from 'vue';
import QRCode from 'qrcode';
import { Printer, Copy, Check, MessageCircle, CalendarPlus, MapPin, UserCheck, ShieldCheck, Lock } from 'lucide-vue-next';
import { formatRupiahStrict, buildWhatsAppUrl, downloadBookingIcs } from '../utils/format';
import { useToast } from '../composables/useToast';
import { useI18n } from '../composables/useI18n';

const props = defineProps({
  booking: {
    type: Object,
    required: true
  },
  budgetSummary: {
    type: Object,
    default: null
  }
});

const { showToast } = useToast();
const { t, localizeBooking, localizeBookingStatus } = useI18n();
const copied = ref(false);
const qrSvg = ref('');
const localizedBooking = computed(() => localizeBooking(props.booking));

const qrPayload = computed(() => {
  const b = props.booking;
  return JSON.stringify({
    code: b.kodeKupon,
    bookingId: b.bookingId,
    package: b.paketId || b.namaPaket,
    date: b.tanggalKunjungan,
    pax: b.jumlahOrang
  });
});

watchEffect(async () => {
  try {
    qrSvg.value = await QRCode.toString(qrPayload.value, {
      type: 'svg',
      margin: 1,
      width: 96,
      color: { dark: '#111C24', light: '#FFFFFF' }
    });
  } catch {
    qrSvg.value = '';
  }
});

async function copyCode() {
  try {
    await navigator.clipboard.writeText(props.booking.kodeKupon);
    copied.value = true;
    showToast('Kode E-Kupon disalin!');
    window.setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    copied.value = false;
  }
}

function handleCalendarExport() {
  downloadBookingIcs(localizedBooking.value);
  showToast('File kalender (.ics) diunduh.');
}

function triggerPrint() {
  window.print();
}

const confirmWaHref = computed(() => {
  const b = localizedBooking.value;
  const targetPhone = b.guide?.noWa || '6285382191181';
  const paymentNote = b.statusPembayaran === 'paid'
    ? 'Pembayaran QRIS Xendit telah lunas.'
    : 'Status pembayaran menunggu konfirmasi.';
  const msg = `Halo Tim Texas Holdem Tour, saya ${b.namaPemesan} telah memesan ${b.namaPaket} (${b.bookingId}) untuk tanggal ${b.tanggalKunjungan} (${b.jumlahOrang} orang) dengan kode e-kupon ${b.kodeKupon}. ${paymentNote} Mohon konfirmasi titik kumpul.`;
  return buildWhatsAppUrl(targetPhone, msg);
});
</script>

<template>
  <section class="travel-pass" aria-label="Travel Pass dan E-Kupon Boarding Pass">
    <div class="travel-pass__header">
      <div>
        <div class="mono" style="font-size: 0.72rem; letter-spacing: 0.08em; color: #f6cfa9;">
          {{ t('pass.official') }}
        </div>
        <h3 style="color: #ffffff; font-size: 1.55rem; margin-top: 0.35rem;">
          {{ localizedBooking.namaPaket }}
        </h3>
        <div style="font-size: 0.85rem; color: rgba(248,246,241,0.8); margin-top: 0.25rem;">
          {{ localizedBooking.koridor || localizedBooking.wisataUtama }} · {{ localizedBooking.kabupaten || 'DIY' }} · {{ localizedBooking.durasi || ('Fullday') }}
        </div>
      </div>

      <div class="travel-pass__code-box travel-pass__code-box--qr">
        <div v-if="qrSvg" class="travel-pass__qr" v-html="qrSvg" aria-label="QR Code E-Kupon"></div>
        <div style="text-align: right;">
          <div class="mono" style="font-size: 0.7rem; opacity: 0.8;">{{ t('pass.couponCode') }}</div>
          <div class="travel-pass__coupon">{{ localizedBooking.kodeKupon }}</div>
          <div class="mono" style="font-size: 0.72rem; opacity: 0.78; margin-top: 0.35rem;">
            ID {{ localizedBooking.bookingId }} · {{ String(localizeBookingStatus(localizedBooking.status)).toUpperCase() }}
          </div>
        </div>
      </div>
    </div>

    <div class="travel-pass__body">
      <div class="travel-pass__grid">
        <div>
          <div class="travel-pass__label">{{ t('pass.orderer') }}</div>
          <div class="travel-pass__value">{{ booking.namaPemesan }}</div>
        </div>
        <div>
          <div class="travel-pass__label">{{ t('pass.date') }}</div>
          <div class="travel-pass__value mono">{{ booking.tanggalKunjungan }}</div>
        </div>
        <div>
          <div class="travel-pass__label">{{ t('pass.pax') }}</div>
          <div class="travel-pass__value mono">{{ booking.jumlahOrang }} {{ 'Orang' }}</div>
        </div>
        <div>
          <div class="travel-pass__label">{{ t('pass.totalLocation') }}</div>
          <div class="travel-pass__value mono" style="color: var(--accent-terracotta);">
            {{ formatRupiahStrict(booking.totalEstimasi) }}
          </div>
        </div>
      </div>

      <div
        class="voucher-status-banner"
        :class="localizedBooking.statusKupon === 'terpakai' ? 'voucher-status-banner--used' : 'voucher-status-banner--active'"
      >
        <Lock v-if="localizedBooking.statusKupon === 'terpakai'" :size="17" />
        <ShieldCheck v-else :size="17" />
        <div>
          <strong v-if="localizedBooking.statusKupon === 'terpakai'">
            Voucher Sudah Ditukarkan (Tidak Berlaku Lagi)
          </strong>
          <strong v-else>
            Voucher Aktif · Berlaku 1× Pakai (Bebas Pilih UMKM di Rute Paket)
          </strong>
          <div v-if="localizedBooking.statusKupon === 'terpakai'" style="font-size: 0.8rem; margin-top: 0.15rem;">
            Dipakai di <strong>{{ localizedBooking.ditukarUmkm?.nama || 'Mitra UMKM' }}</strong>
            <span v-if="localizedBooking.ditukarWisata?.nama"> · Sekitar {{ localizedBooking.ditukarWisata.nama }}</span>
            <span v-if="localizedBooking.ditukarPada" class="mono"> · {{ localizedBooking.ditukarPada }}</span>
          </div>
          <div v-else style="font-size: 0.8rem; margin-top: 0.15rem;">
            Tunjukkan QR/kode ini ke salah satu warung UMKM di pemberhentian wisata mana pun pada rute paket. Setelah ditukar sekali, kode otomatis nonaktif.
          </div>
        </div>
      </div>

      <div
        v-if="booking.includeGuide && booking.guide"
        style="display: flex; align-items: center; gap: 0.65rem; padding: 0.85rem 1rem; border-radius: var(--radius-sm); background: var(--accent-teal-soft); color: var(--accent-teal); font-size: 0.88rem; font-weight: 600;"
      >
        <UserCheck :size="17" />
        <span>
          {{ t('pass.includedGuide') }}: <strong>{{ booking.guide.nama }}</strong>
          ({{ formatRupiahStrict(booking.guideFee || booking.guide.tarifPerSesi) }})
        </span>
      </div>

      <div v-if="budgetSummary" class="calc-breakdown">
        <div class="calc-row">
          <span>{{ t('paket.ticketCoord') }} ({{ budgetSummary.pax }} {{ 'org' }})</span>
          <span class="mono">{{ formatRupiahStrict(budgetSummary.tiketPaketTotal) }}</span>
        </div>
        <div v-if="budgetSummary.guideFee > 0" class="calc-row">
          <span>{{ t('paket.guideFee') }} ({{ budgetSummary.guideName }})</span>
          <span class="mono">{{ formatRupiahStrict(budgetSummary.guideFee) }}</span>
        </div>
        <div class="calc-row calc-row--discount">
          <span>{{ 'Kupon Makan Sekitar Wisata' }} (~{{ budgetSummary.diskonPersen }}%)</span>
          <span class="mono">{{ 'Sudah Termasuk' }}</span>
        </div>
        <div class="calc-row calc-row--total">
          <span>{{ 'Total Paket' }}</span>
          <span class="mono">{{ formatRupiahStrict(budgetSummary.grandTotal) }}</span>
        </div>
      </div>

      <div v-if="localizedBooking.stops && localizedBooking.stops.length > 0">
        <div class="travel-pass__label" style="margin-bottom: 0.5rem;">
          {{ t('pass.routeOrder') }}
        </div>
        <div class="travel-pass__stops">
          <div v-for="stop in localizedBooking.stops" :key="stop.urutan">
            <div class="mono" style="font-size: 0.7rem; color: var(--accent-terracotta); font-weight: 700;">
              0{{ stop.urutan }} · {{ stop.waktuSlot }}
            </div>
            <div style="font-weight: 700; font-size: 0.86rem; margin-top: 0.15rem;">
              {{ stop.namaWisata }}
            </div>
            <div class="mono" style="font-size: 0.72rem; color: var(--ink-muted);">
              {{ stop.jamLabel }}
            </div>
            <div v-if="stop.umkmList && stop.umkmList.length > 0" style="font-size: 0.72rem; color: var(--accent-teal); margin-top: 0.25rem; font-weight: 600;">
              {{ stop.umkmList.length }} UMKM tersedia di titik ini
            </div>
          </div>
        </div>
      </div>

      <div v-if="localizedBooking.fasilitasKupon && localizedBooking.fasilitasKupon.length > 0">
        <div class="travel-pass__label" style="margin-bottom: 0.4rem;">{{ t('pass.facilities') }}</div>
        <ul style="margin: 0; padding-left: 1.1rem; font-size: 0.88rem; color: var(--ink-secondary); display: grid; gap: 0.25rem;">
          <li v-for="(item, idx) in localizedBooking.fasilitasKupon" :key="idx">{{ item }}</li>
        </ul>
      </div>

      <div class="travel-pass__perforation"></div>

      <div class="travel-pass__barcode">
        <div>
          <div style="font-size: 0.82rem; color: var(--ink-secondary); display: flex; align-items: center; gap: 0.35rem;">
            <MapPin :size="14" />
            {{ t('pass.instruction') }}
          </div>
          <div class="mono" style="font-size: 0.74rem; color: var(--ink-muted); margin-top: 0.25rem;">
            {{ t('pass.notes') }}: {{ localizedBooking.catatan || '-' }}
          </div>
        </div>
      </div>

      <div class="no-print" style="display: flex; flex-wrap: wrap; gap: 0.65rem;">
        <button type="button" class="btn btn--slate btn--sm" @click="triggerPrint">
          <Printer :size="15" />
          {{ t('pass.printPdf') }}
        </button>

        <button type="button" class="btn btn--outline btn--sm" @click="copyCode">
          <Check v-if="copied" :size="15" />
          <Copy v-else :size="15" />
          {{ copied ? t('pass.copied') : t('pass.copyCode') }}
        </button>

        <button type="button" class="btn btn--outline btn--sm" @click="handleCalendarExport">
          <CalendarPlus :size="15" />
          {{ t('pass.saveCalendar') }}
        </button>

        <a :href="confirmWaHref" target="_blank" rel="noopener noreferrer" class="btn btn--teal btn--sm">
          <MessageCircle :size="15" />
          {{ t('pass.waConfirm') }}
        </a>
      </div>
    </div>
  </section>
</template>
