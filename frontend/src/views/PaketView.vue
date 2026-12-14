<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { CheckCircle2, Ticket } from 'lucide-vue-next';
import { apiRequest } from '../services/api';
import { formatRupiahStrict } from '../utils/format';
import { useAuth } from '../composables/useAuth';
import { useTripCalculator } from '../composables/useTripCalculator';
import LeafletMap from '../components/LeafletMap.vue';
import GuideCard from '../components/GuideCard.vue';
import TravelPassPrint from '../components/TravelPassPrint.vue';

const route = useRoute();
const router = useRouter();
const { user, refreshAuth } = useAuth();

const paketList = ref([]);
const guidesList = ref([]);
const loading = ref(true);
const tierFilter = ref('semua');
const selectedPaketId = ref('');

// Booking form fields
const form = ref({
  namaPemesan: '',
  noWa: '',
  tanggalKunjungan: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
  jumlahOrang: 2,
  catatan: ''
});

const submitting = ref(false);
const errorMsg = ref('');
const createdBooking = ref(null);

const filteredPaket = computed(() => {
  if (tierFilter.value === 'semua') return paketList.value;
  return paketList.value.filter((p) => p.tierBudget === tierFilter.value);
});

const selectedPaket = computed(
  () => paketList.value.find((p) => p.id === selectedPaketId.value) || filteredPaket.value[0] || null
);

const paxRef = computed(() => form.value.jumlahOrang);
const { breakdown } = useTripCalculator(selectedPaket, paxRef);

const recommendedGuide = computed(() => {
  if (!selectedPaket.value) return null;
  return (
    selectedPaket.value.guide ||
    guidesList.value.find((g) => g.koridor === selectedPaket.value.koridor) ||
    guidesList.value[0] ||
    null
  );
});

function selectPaket(pkt) {
  selectedPaketId.value = pkt.id;
  errorMsg.value = '';
}

function prefillFromUser() {
  if (user.value) {
    if (!form.value.namaPemesan) form.value.namaPemesan = user.value.nama || '';
    if (!form.value.noWa) form.value.noWa = user.value.noWa || '';
  }
}

async function loadData() {
  loading.value = true;
  try {
    const [pRes, gRes] = await Promise.all([apiRequest('/api/paket'), apiRequest('/api/guides')]);
    paketList.value = pRes;
    guidesList.value = gRes;

    const requestedId = String(route.query.id || '');
    if (requestedId && pRes.some((p) => p.id === requestedId)) {
      selectedPaketId.value = requestedId;
    } else if (pRes[0]) {
      selectedPaketId.value = pRes[0].id;
    }
    prefillFromUser();
  } catch (err) {
    errorMsg.value = err.message || 'Gagal memuat daftar paket koridor.';
  } finally {
    loading.value = false;
  }
}

async function submitReservation() {
  if (!selectedPaket.value) return;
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
        paketId: selectedPaket.value.id,
        catatan: form.value.catatan
      }
    });
    createdBooking.value = res.data;
    await refreshAuth(true);
    window.setTimeout(() => {
      const el = document.getElementById('travel-pass-result');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  } catch (err) {
    errorMsg.value = err.message || 'Reservasi gagal diproses.';
  } finally {
    submitting.value = false;
  }
}

watch(user, prefillFromUser);
onMounted(loadData);
</script>

<template>
  <div class="page-shell">
    <section class="section-pad--tight">
      <div class="container">
        <div class="section-header no-print">
          <div>
            <h1 class="section-header__title">Pilihan Paket Wisata, Kalkulator Budget &amp; Travel Pass</h1>
            <p class="section-header__desc">
              Mencakup destinasi ikonik hingga favorit modern seperti Obelix Hills, Obelix Sea View,
              Obelix Village, dan HeHa Ocean View—lengkap dengan kalkulator budget real-time dan e-kupon UMKM.
            </p>
          </div>

          <div class="chip-bar" style="margin-top: 0;">
            <button
              v-for="tier in [
                { key: 'semua', label: 'Semua (6 Paket)' },
                { key: 'hemat', label: 'Hemat' },
                { key: 'menengah', label: 'Menengah' },
                { key: 'eksklusif', label: 'Eksklusif' }
              ]"
              :key="tier.key"
              type="button"
              class="filter-chip"
              :class="{ 'is-active': tierFilter === tier.key }"
              @click="tierFilter = tier.key"
            >
              {{ tier.label }}
            </button>
          </div>
        </div>

        <!-- Travel Pass Result (Printable Boarding Pass PDF) -->
        <div v-if="createdBooking" id="travel-pass-result" style="margin-bottom: 2.5rem;">
          <div class="alert alert--success no-print" style="margin-bottom: 1rem;">
            Reservasi <strong>{{ createdBooking.bookingId }}</strong> tersimpan ke database MySQL!
            Kode E-Kupon <strong>{{ createdBooking.kodeKupon }}</strong> siap dicetak atau disimpan sebagai PDF.
          </div>
          <TravelPassPrint :booking="createdBooking" :budget-summary="breakdown" />
        </div>

        <!-- Main Workspace: 6 Corridor Packages + Sticky Calculator & Booking Form -->
        <div class="paket-workspace">
          <!-- Left: Corridor Package Cards -->
          <div class="paket-catalog-col" style="display: flex; flex-direction: column; gap: 1.25rem;">
            <article
              v-for="pkt in filteredPaket"
              :key="pkt.id"
              class="paket-card"
              :class="{ 'is-selected': selectedPaket?.id === pkt.id }"
            >
              <div class="paket-card__head">
                <img :src="pkt.gambar" :alt="pkt.nama" class="paket-card__img" />

                <div class="paket-card__info">
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                    <span class="badge badge--terracotta">{{ pkt.koridor }}</span>
                    <span class="badge badge--vibe">{{ pkt.kabupaten }} · {{ pkt.tierBudget }}</span>
                  </div>

                  <h2 style="font-size: 1.38rem; margin-top: 0.15rem;">{{ pkt.nama }}</h2>
                  <p style="font-size: 0.88rem; color: var(--ink-secondary);">{{ pkt.ringkasan }}</p>

                  <div style="display: flex; justify-content: space-between; align-items: baseline; margin-top: 0.4rem; flex-wrap: wrap; gap: 0.5rem;">
                    <div>
                      <strong class="mono" style="font-size: 1.15rem; color: var(--ink-slate);">
                        {{ formatRupiahStrict(pkt.harga) }}
                      </strong>
                      <span style="font-size: 0.8rem; color: var(--ink-muted);"> / orang · {{ pkt.durasi }}</span>
                    </div>
                    <span class="badge badge--teal">{{ pkt.diskonLabel }}</span>
                  </div>

                  <div style="margin-top: 0.65rem; display: flex; gap: 0.6rem; flex-wrap: wrap;">
                    <button
                      type="button"
                      class="btn btn--sm"
                      :class="selectedPaket?.id === pkt.id ? 'btn--primary' : 'btn--outline'"
                      @click="selectPaket(pkt)"
                    >
                      <CheckCircle2 v-if="selectedPaket?.id === pkt.id" :size="15" />
                      {{ selectedPaket?.id === pkt.id ? 'Koridor Aktif di Kalkulator' : 'Pilih & Simulasi Budget' }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- Pagi -> Siang -> Sore -> Sunset Corridor Timeline -->
              <div style="padding: 1rem 1.25rem; border-top: 1px solid var(--border-hairline); background: var(--bg-ivory);">
                <div class="mono" style="font-size: 0.7rem; color: var(--ink-muted); letter-spacing: 0.08em; margin-bottom: 0.6rem;">
                  URUTAN RUTE SATU ARAH (PAGI → SIANG → SORE → SUNSET)
                </div>
                <div class="corridor-stops-strip">
                  <RouterLink
                    v-for="stop in pkt.stops"
                    :key="stop.urutan"
                    :to="`/destinasi/${stop.wisataId}`"
                    class="corridor-stop-pill"
                  >
                    <span class="mono" style="color: var(--accent-terracotta); font-weight: 700;">
                      0{{ stop.urutan }} · {{ stop.waktuSlot }}
                    </span>
                    <strong>{{ stop.namaWisata }}</strong>
                    <span class="mono" style="font-size: 0.7rem; color: var(--ink-muted);">{{ stop.jamLabel }}</span>
                  </RouterLink>
                </div>

                <div v-if="pkt.fasilitas?.length" style="margin-top: 0.85rem; display: flex; flex-wrap: wrap; gap: 0.4rem;">
                  <span v-for="(f, idx) in pkt.fasilitas" :key="idx" class="badge badge--vibe">
                    ✓ {{ f }}
                  </span>
                </div>
              </div>
            </article>
          </div>

          <!-- Right Sticky Column: Polyline Map + Real-Time Budget Calculator + Reservation Form -->
          <aside class="calc-panel no-print" v-if="selectedPaket">
            <div>
              <h3 style="font-size: 1.35rem;">{{ selectedPaket.nama }}</h3>
              <p style="font-size: 0.84rem; color: var(--ink-muted);">
                Koridor {{ selectedPaket.koridor }} · {{ selectedPaket.kabupaten }}
              </p>
            </div>

            <!-- Interactive Corridor Polyline Map -->
            <div style="height: 230px;">
              <LeafletMap
                :corridor-stops="selectedPaket.stops"
                height="230px"
                @select-wisata="router.push(`/destinasi/${$event}`)"
              />
            </div>

            <!-- Real-time Budget Breakdown (Feature #1) -->
            <div class="calc-breakdown">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                <span style="font-weight: 700;">Jumlah Peserta</span>
                <div style="display: inline-flex; align-items: center; gap: 0.5rem;">
                  <button
                    type="button"
                    class="btn btn--outline btn--sm"
                    style="padding: 0.2rem 0.65rem;"
                    @click="form.jumlahOrang = Math.max(1, Number(form.jumlahOrang) - 1)"
                  >
                    −
                  </button>
                  <strong class="mono" style="min-width: 28px; text-align: center;">{{ form.jumlahOrang }}</strong>
                  <button
                    type="button"
                    class="btn btn--outline btn--sm"
                    style="padding: 0.2rem 0.65rem;"
                    @click="form.jumlahOrang = Math.min(50, Number(form.jumlahOrang) + 1)"
                  >
                    +
                  </button>
                </div>
              </div>

              <div class="calc-row">
                <span>Tiket &amp; Koordinasi Paket ({{ breakdown.pax }} × {{ formatRupiahStrict(breakdown.tiketPaketPerOrang) }})</span>
                <span class="mono">{{ formatRupiahStrict(breakdown.tiketPaketTotal) }}</span>
              </div>
              <div class="calc-row">
                <span>Estimasi Makan UMKM Ring-1 ({{ breakdown.pax }} × {{ formatRupiahStrict(breakdown.estimasiMakanPerOrang) }})</span>
                <span class="mono">{{ formatRupiahStrict(breakdown.estimasiMakanTotal) }}</span>
              </div>
              <div class="calc-row calc-row--discount">
                <span>Potongan E-Kupon UMKM (~{{ breakdown.diskonPersen }}%)</span>
                <span class="mono">-{{ formatRupiahStrict(breakdown.hematKuponTotal) }}</span>
              </div>
              <div class="calc-row calc-row--total">
                <span>Estimasi Total Trip</span>
                <span class="mono">{{ formatRupiahStrict(breakdown.grandTotal) }}</span>
              </div>
              <div class="mono" style="font-size: 0.76rem; color: var(--ink-muted); text-align: right;">
                ≈ {{ formatRupiahStrict(breakdown.perOrangNet) }} / orang (bayar langsung di lokasi)
              </div>
            </div>

            <!-- Reservation Form (UC-03 / US-03 — No Payment Gateway) -->
            <form @submit.prevent="submitReservation" style="display: grid; gap: 0.85rem;">
              <div v-if="errorMsg" class="alert alert--error">{{ errorMsg }}</div>

              <div class="field">
                <label class="field__label" for="bk-nama">Nama Lengkap Pemesan</label>
                <input
                  id="bk-nama"
                  v-model="form.namaPemesan"
                  type="text"
                  required
                  class="field__input"
                  placeholder="Contoh: Rinda Wulandari"
                />
              </div>

              <div class="form-grid-2">
                <div class="field">
                  <label class="field__label" for="bk-wa">Nomor WhatsApp</label>
                  <input
                    id="bk-wa"
                    v-model="form.noWa"
                    type="tel"
                    required
                    class="field__input"
                    placeholder="081234567890"
                  />
                </div>
                <div class="field">
                  <label class="field__label" for="bk-tgl">Tanggal Kunjungan</label>
                  <input
                    id="bk-tgl"
                    v-model="form.tanggalKunjungan"
                    type="date"
                    required
                    class="field__input"
                  />
                </div>
              </div>

              <div class="field">
                <label class="field__label" for="bk-catatan">Catatan Khusus (opsional)</label>
                <input
                  id="bk-catatan"
                  v-model="form.catatan"
                  type="text"
                  class="field__input"
                  placeholder="Misal: rombongan keluarga, fokus kuliner tradisional"
                />
              </div>

              <button type="submit" class="btn btn--primary btn--full" :disabled="submitting">
                <Ticket :size="16" />
                {{ submitting ? 'Menerbitkan Travel Pass...' : 'Terbitkan Travel Pass & E-Kupon' }}
              </button>

              <p style="font-size: 0.76rem; color: var(--ink-muted); text-align: center;">
                Tanpa payment gateway. Pembayaran tiket dan transaksi UMKM dilakukan langsung di lokasi.
              </p>
            </form>
          </aside>
        </div>

        <!-- Automatic Tour Guide Recommendation for Active Corridor + All 6 Guides -->
        <section class="section-pad no-print">
          <div class="section-header">
            <div>
              <h2 class="section-header__title">
                Pemandu Lokal untuk {{ selectedPaket ? selectedPaket.koridor : 'Seluruh Koridor DIY' }}
              </h2>
            </div>
          </div>

          <div v-if="recommendedGuide" style="margin-bottom: 1.5rem;">
            <GuideCard
              :guide="recommendedGuide"
              :context-label="selectedPaket?.nama || recommendedGuide.koridor"
              :recommended="true"
            />
          </div>

          <div class="grid-3">
            <GuideCard
              v-for="g in guidesList.filter((item) => item.id !== recommendedGuide?.id)"
              :key="g.id"
              :guide="g"
            />
          </div>
        </section>
      </div>
    </section>
  </div>
</template>
