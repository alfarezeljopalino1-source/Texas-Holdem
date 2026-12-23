<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { X, Search, Ticket, ArrowLeft, ArrowRight, Trash2 } from 'lucide-vue-next';
import { useGuestTickets } from '../composables/useGuestTickets';
import { useI18n } from '../composables/useI18n';
import { formatRupiahStrict } from '../utils/format';
import TravelPassPrint from './TravelPassPrint.vue';

const router = useRouter();
const {
  tickets,
  drawerOpen,
  activePass,
  lookupBookingByCode,
  removeTicket,
  closeDrawer
} = useGuestTickets();
const { localizeBooking, localizeBookingStatus } = useI18n();

const searchCode = ref('');
const searching = ref(false);
const lookupError = ref('');

const localizedTickets = computed(() => tickets.value.map((b) => localizeBooking(b)));
const localizedActivePass = computed(() => (activePass.value ? localizeBooking(activePass.value) : null));

async function handleLookup() {
  lookupError.value = '';
  searching.value = true;
  try {
    await lookupBookingByCode(searchCode.value);
    searchCode.value = '';
  } catch (err) {
    lookupError.value =
      err.message || ('Kode reservasi atau e-kupon tidak ditemukan.');
  } finally {
    searching.value = false;
  }
}

function goOrderPackage() {
  closeDrawer();
  router.push('/#paket-wisata');
}

function goPayInPassport(item) {
  closeDrawer();
  router.push({ path: '/paspor', query: { tab: 'passes' } });
}

async function openPassDetail(item) {
  activePass.value = item;
  try {
    await lookupBookingByCode(item.bookingId);
  } catch {
  }
}

watch(
  [drawerOpen, localizedActivePass],
  ([open, pass]) => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('has-printable-pass', Boolean(open && pass && pass.statusPembayaran === 'paid'));
  },
  { immediate: true }
);

onUnmounted(() => {
  if (typeof document !== 'undefined') {
    document.body.classList.remove('has-printable-pass');
  }
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="drawerOpen"
      class="drawer-backdrop"
      :class="localizedActivePass ? 'printable-pass-modal' : 'no-print'"
      role="dialog"
      aria-modal="true"
      :aria-label="'Tiket & Travel Pass Saya'"
      @click.self="closeDrawer"
    >
      <aside class="drawer-panel" :class="{ 'drawer-panel--wide': Boolean(localizedActivePass) }">
        <div class="drawer-panel__head no-print">
          <div>
            <h3 style="font-size: 1.35rem;">
              {{ `Tiket & E-Kupon (${localizedTickets.length})` }}
            </h3>
            <p style="font-size: 0.78rem; color: var(--ink-muted); margin-top: 0.15rem;">
              {{
                'Tersimpan otomatis di browser ini atau lacak pakai kode booking.'
              }}
            </p>
          </div>
          <button
            type="button"
            class="nav-icon-btn"
            :aria-label="'Tutup daftar tiket'"
            @click="closeDrawer"
          >
            <X :size="18" />
          </button>
        </div>

        <div class="drawer-panel__body">
          <div v-if="localizedActivePass" style="display: grid; gap: 1rem;">
            <div class="no-print" style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
              <button type="button" class="btn btn--outline btn--sm" @click="activePass = null">
                <ArrowLeft :size="14" />
                {{ 'Semua Tiket Saya' }}
              </button>
              <span class="mono" style="font-size: 0.76rem; color: var(--ink-muted);">
                ID {{ localizedActivePass.bookingId }}
              </span>
            </div>

            <TravelPassPrint v-if="localizedActivePass.statusPembayaran === 'paid'" :booking="localizedActivePass" />
            <div v-else class="form-card" style="display: grid; gap: 0.85rem; text-align: center; padding: 1.5rem;">
              <Ticket :size="30" style="margin-inline: auto; color: var(--status-warn);" />
              <div>
                <h4 style="font-size: 1.1rem;">Menunggu Pembayaran QRIS</h4>
                <p style="font-size: 0.86rem; color: var(--ink-secondary); margin-top: 0.35rem;">
                  Travel Pass &amp; E-Kupon untuk reservasi <strong>{{ localizedActivePass.bookingId }}</strong> baru terbit setelah pembayaran Xendit QRIS lunas.
                </p>
              </div>
              <button type="button" class="btn btn--teal btn--sm" @click="goPayInPassport(localizedActivePass)">
                Lanjutkan Pembayaran di Paspor
              </button>
            </div>
          </div>

          <template v-else>
            <form class="ticket-lookup-form" @submit.prevent="handleLookup">
              <label class="field__label" for="lookup-ticket-code">
                {{ 'Lacak Kode Booking / E-Kupon' }}
              </label>
              <div class="ticket-lookup-row">
                <input
                  id="lookup-ticket-code"
                  v-model="searchCode"
                  type="text"
                  class="field__input"
                  :placeholder="'Misal RES-123456 atau TH-YOG-...'"
                />
                <button type="submit" class="btn btn--outline btn--sm" :disabled="searching">
                  <Search :size="14" />
                  <span>{{ searching ? '...' : 'Cari' }}</span>
                </button>
              </div>
              <p v-if="lookupError" class="alert alert--error" style="margin-top: 0.5rem; padding: 0.55rem 0.75rem; font-size: 0.8rem;">
                {{ lookupError }}
              </p>
            </form>

            <div
              v-if="localizedTickets.length === 0"
              style="text-align: center; padding: 2.5rem 1rem; color: var(--ink-muted);"
            >
              <Ticket :size="36" style="margin-inline: auto; opacity: 0.4;" />
              <p style="margin-top: 0.9rem; font-weight: 600; color: var(--ink-slate);">
                {{ 'Belum ada tiket atau E-Kupon tersimpan' }}
              </p>
              <p style="font-size: 0.86rem; margin-top: 0.35rem;">
                Masuk akun terlebih dahulu lalu pilih paket wisata untuk menerbitkan Travel Pass &amp; e-kupon 1× pakai.
              </p>
            </div>

            <div v-for="item in localizedTickets" :key="item.bookingId" class="guest-ticket-card">
              <div class="guest-ticket-card__top">
                <div>
                  <span
                    class="mono"
                    style="font-size: 0.72rem; font-weight: 700;"
                    :style="{ color: item.statusPembayaran === 'paid' ? 'var(--accent-terracotta)' : 'var(--status-warn)' }"
                  >
                    {{ item.statusPembayaran === 'paid' && item.kodeKupon ? item.kodeKupon : item.bookingId }}
                    · {{ String(localizeBookingStatus(item.status)).toUpperCase() }}
                  </span>
                  <span
                    class="badge"
                    :class="
                      item.statusPembayaran !== 'paid'
                        ? item.statusPembayaran === 'expired'
                          ? 'badge--closed'
                          : 'badge--warn'
                        : item.statusKupon === 'terpakai'
                          ? 'badge--closed'
                          : 'badge--open'
                    "
                    style="margin-left: 0.35rem; font-size: 0.66rem;"
                  >
                    {{
                      item.statusPembayaran !== 'paid'
                        ? item.statusPembayaran === 'expired'
                          ? 'QR Kedaluwarsa'
                          : 'Menunggu Bayar'
                        : item.statusKupon === 'terpakai'
                          ? 'Voucher Terpakai'
                          : 'Voucher Aktif 1×'
                    }}
                  </span>
                  <strong style="display: block; font-size: 0.98rem; margin-top: 0.15rem;">
                    {{ item.namaPaket }}
                  </strong>
                  <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted); margin-top: 0.2rem;">
                    {{ item.tanggalKunjungan }} · {{ item.jumlahOrang }} {{ 'org' }} · {{ formatRupiahStrict(item.totalEstimasi) }}
                  </div>
                </div>
                <button
                  type="button"
                  class="btn btn--outline btn--sm"
                  style="padding: 0.38rem;"
                  :aria-label="'Hapus tiket tersimpan'"
                  @click="removeTicket(item.bookingId)"
                >
                  <Trash2 :size="14" />
                </button>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-top: 0.65rem;">
                <span class="mono" style="font-size: 0.72rem; color: var(--ink-muted);">ID {{ item.bookingId }}</span>
                <button
                  v-if="item.statusPembayaran === 'paid'"
                  type="button"
                  class="btn btn--primary btn--sm"
                  @click="openPassDetail(item)"
                >
                  <Ticket :size="14" />
                  <span>{{ 'Buka QR Pass' }}</span>
                </button>
                <button
                  v-else
                  type="button"
                  class="btn btn--teal btn--sm"
                  @click="goPayInPassport(item)"
                >
                  <Ticket :size="14" />
                  <span>Bayar QRIS</span>
                </button>
              </div>
            </div>
          </template>
        </div>

        <div class="drawer-panel__foot no-print">
          <button type="button" class="btn btn--primary btn--sm" style="flex: 1;" @click="goOrderPackage">
            <span>{{ 'Pilih & Pesan Paket Lain' }}</span>
            <ArrowRight :size="15" />
          </button>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
