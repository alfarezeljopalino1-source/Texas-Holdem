<script setup>
import { ref, computed } from 'vue';
import { Printer, Copy, Check, MessageCircle, Ticket, MapPin } from 'lucide-vue-next';
import { formatRupiahStrict, buildWhatsAppUrl } from '../utils/format';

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

const copied = ref(false);

async function copyCode() {
  try {
    await navigator.clipboard.writeText(props.booking.kodeKupon);
    copied.value = true;
    window.setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    copied.value = false;
  }
}

function triggerPrint() {
  window.print();
}

const confirmWaHref = computed(() => {
  const b = props.booking;
  const targetPhone = b.guide?.noWa || '6281234567890';
  const msg = `Halo Tim Texas Holdem Tour, saya ${b.namaPemesan} telah membuat reservasi ${b.namaPaket} (${b.bookingId}) untuk tanggal ${b.tanggalKunjungan} (${b.jumlahOrang} orang) dengan kode e-kupon ${b.kodeKupon}. Mohon konfirmasi titik kumpul. Pembayaran dilakukan langsung di lokasi.`;
  return buildWhatsAppUrl(targetPhone, msg);
});
</script>

<template>
  <section class="travel-pass" aria-label="Travel Pass dan E-Kupon Boarding Pass">
    <div class="travel-pass__header">
      <div>
        <span class="eyebrow eyebrow--light">
          <Ticket :size="14" />
          OFFICIAL TRAVEL PASS &amp; E-KUPON UMKM
        </span>
        <h3 style="color: #ffffff; font-size: 1.55rem; margin-top: 0.35rem;">
          {{ booking.namaPaket }}
        </h3>
        <div style="font-size: 0.85rem; color: rgba(248,246,241,0.8); margin-top: 0.25rem;">
          {{ booking.koridor || booking.wisataUtama }} · {{ booking.kabupaten || 'DIY' }} · {{ booking.durasi || 'Fullday' }}
        </div>
      </div>

      <div class="travel-pass__code-box">
        <div class="mono" style="font-size: 0.72rem; opacity: 0.8;">KODE E-KUPON RESMI</div>
        <div class="travel-pass__coupon">{{ booking.kodeKupon }}</div>
        <div class="mono" style="font-size: 0.72rem; opacity: 0.78; margin-top: 0.35rem;">
          ID {{ booking.bookingId }} · {{ String(booking.status || 'confirmed').toUpperCase() }}
        </div>
      </div>
    </div>

    <div class="travel-pass__body">
      <div class="travel-pass__grid">
        <div>
          <div class="travel-pass__label">Nama Pemesan</div>
          <div class="travel-pass__value">{{ booking.namaPemesan }}</div>
        </div>
        <div>
          <div class="travel-pass__label">Tanggal Kunjungan</div>
          <div class="travel-pass__value mono">{{ booking.tanggalKunjungan }}</div>
        </div>
        <div>
          <div class="travel-pass__label">Jumlah Peserta</div>
          <div class="travel-pass__value mono">{{ booking.jumlahOrang }} Orang</div>
        </div>
        <div>
          <div class="travel-pass__label">Total Paket (Bayar di Lokasi)</div>
          <div class="travel-pass__value mono" style="color: var(--accent-terracotta);">
            {{ formatRupiahStrict(booking.totalEstimasi) }}
          </div>
        </div>
      </div>

      <div v-if="budgetSummary" class="calc-breakdown">
        <div class="calc-row">
          <span>Tiket &amp; Koordinasi Paket ({{ budgetSummary.pax }} org)</span>
          <span class="mono">{{ formatRupiahStrict(budgetSummary.tiketPaketTotal) }}</span>
        </div>
        <div class="calc-row">
          <span>Estimasi Makan &amp; Jajan UMKM Ring-1</span>
          <span class="mono">{{ formatRupiahStrict(budgetSummary.estimasiMakanTotal) }}</span>
        </div>
        <div class="calc-row calc-row--discount">
          <span>Hemat E-Kupon ({{ budgetSummary.diskonPersen }}% di mitra)</span>
          <span class="mono">-{{ formatRupiahStrict(budgetSummary.hematKuponTotal) }}</span>
        </div>
        <div class="calc-row calc-row--total">
          <span>Estimasi Total Pengeluaran Trip</span>
          <span class="mono">{{ formatRupiahStrict(budgetSummary.grandTotal) }}</span>
        </div>
      </div>

      <div v-if="booking.stops && booking.stops.length > 0">
        <div class="travel-pass__label" style="margin-bottom: 0.5rem;">
          URUTAN PEMBERHENTIAN KORIDOR (PAGI → SIANG → SORE → SUNSET)
        </div>
        <div class="travel-pass__stops">
          <div v-for="stop in booking.stops" :key="stop.urutan">
            <div class="mono" style="font-size: 0.7rem; color: var(--accent-terracotta); font-weight: 700;">
              0{{ stop.urutan }} · {{ stop.waktuSlot }}
            </div>
            <div style="font-weight: 700; font-size: 0.86rem; margin-top: 0.15rem;">
              {{ stop.namaWisata }}
            </div>
            <div class="mono" style="font-size: 0.72rem; color: var(--ink-muted);">
              {{ stop.jamLabel }}
            </div>
          </div>
        </div>
      </div>

      <div v-if="booking.fasilitasKupon && booking.fasilitasKupon.length > 0">
        <div class="travel-pass__label" style="margin-bottom: 0.4rem;">FASILITAS &amp; HAK DISKON UMKM</div>
        <ul style="margin: 0; padding-left: 1.1rem; font-size: 0.88rem; color: var(--ink-secondary); display: grid; gap: 0.25rem;">
          <li v-for="(item, idx) in booking.fasilitasKupon" :key="idx">{{ item }}</li>
        </ul>
      </div>

      <div class="travel-pass__perforation"></div>

      <div class="travel-pass__barcode">
        <div>
          <div style="font-size: 0.78rem; color: var(--ink-secondary); display: flex; align-items: center; gap: 0.35rem;">
            <MapPin :size="14" />
            Tunjukkan Travel Pass ini di gerai UMKM mitra untuk klaim potongan langsung (tanpa payment gateway).
          </div>
          <div class="mono" style="font-size: 0.72rem; color: var(--ink-muted); margin-top: 0.25rem;">
            Catatan: {{ booking.catatan || '-' }}
          </div>
        </div>

        <!-- Crisp boarding pass SVG barcode -->
        <svg width="144" height="44" viewBox="0 0 144 44" aria-hidden="true" style="flex-shrink: 0;">
          <rect x="2" y="2" width="3" height="32" fill="#111C24" />
          <rect x="8" y="2" width="1.5" height="32" fill="#111C24" />
          <rect x="13" y="2" width="4" height="32" fill="#111C24" />
          <rect x="20" y="2" width="2" height="32" fill="#111C24" />
          <rect x="26" y="2" width="3.5" height="32" fill="#111C24" />
          <rect x="33" y="2" width="1.5" height="32" fill="#111C24" />
          <rect x="38" y="2" width="5" height="32" fill="#111C24" />
          <rect x="46" y="2" width="2" height="32" fill="#111C24" />
          <rect x="52" y="2" width="3" height="32" fill="#111C24" />
          <rect x="58" y="2" width="1.5" height="32" fill="#111C24" />
          <rect x="63" y="2" width="4" height="32" fill="#111C24" />
          <rect x="70" y="2" width="2" height="32" fill="#111C24" />
          <rect x="76" y="2" width="3" height="32" fill="#111C24" />
          <rect x="83" y="2" width="4.5" height="32" fill="#111C24" />
          <rect x="91" y="2" width="1.5" height="32" fill="#111C24" />
          <rect x="96" y="2" width="3.5" height="32" fill="#111C24" />
          <rect x="103" y="2" width="2" height="32" fill="#111C24" />
          <rect x="109" y="2" width="4" height="32" fill="#111C24" />
          <rect x="116" y="2" width="1.5" height="32" fill="#111C24" />
          <rect x="121" y="2" width="3" height="32" fill="#111C24" />
          <rect x="128" y="2" width="2" height="32" fill="#111C24" />
          <rect x="134" y="2" width="4" height="32" fill="#111C24" />
          <text x="72" y="42" text-anchor="middle" font-size="8" font-family="JetBrains Mono, monospace" fill="#3D4E5A">
            {{ booking.kodeKupon }}
          </text>
        </svg>
      </div>

      <div class="no-print" style="display: flex; flex-wrap: wrap; gap: 0.65rem;">
        <button type="button" class="btn btn--slate btn--sm" @click="triggerPrint">
          <Printer :size="15" />
          Cetak / Simpan PDF Travel Pass
        </button>

        <button type="button" class="btn btn--outline btn--sm" @click="copyCode">
          <Check v-if="copied" :size="15" />
          <Copy v-else :size="15" />
          {{ copied ? 'Kode Tersalin!' : 'Salin Kode E-Kupon' }}
        </button>

        <a :href="confirmWaHref" target="_blank" rel="noopener noreferrer" class="btn btn--teal btn--sm">
          <MessageCircle :size="15" />
          Konfirmasi ke Koordinator WA
        </a>
      </div>
    </div>
  </section>
</template>
