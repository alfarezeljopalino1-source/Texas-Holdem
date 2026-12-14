import { computed } from 'vue';

/**
 * Fitur #1: Kalkulator Estimasi Budget Trip Real-Time
 * Menghitung biaya tiket & koordinasi paket + estimasi makan UMKM - diskon e-kupon
 * berdasarkan paket koridor aktif dan jumlah peserta (pax).
 */
export function useTripCalculator(selectedPaketRef, paxRef) {
  const breakdown = computed(() => {
    const paket = selectedPaketRef.value;
    const pax = Math.max(1, Math.min(50, Number(paxRef.value) || 1));

    if (!paket) {
      return {
        pax,
        tiketPaketPerOrang: 0,
        tiketPaketTotal: 0,
        estimasiMakanPerOrang: 0,
        estimasiMakanTotal: 0,
        diskonPersen: 0,
        hematKuponTotal: 0,
        grandTotal: 0,
        perOrangNet: 0
      };
    }

    const tiketPaketPerOrang = Number(paket.harga || 0);
    const tiketPaketTotal = tiketPaketPerOrang * pax;

    const estimasiMakanPerOrang = Number(paket.estimasiMakan || 45000);
    const estimasiMakanTotal = estimasiMakanPerOrang * pax;

    const diskonPersen = Number(paket.rataDiskonPersen || 15);
    const hematKuponTotal = Math.round((estimasiMakanTotal * diskonPersen) / 100);

    const grandTotal = Math.max(0, tiketPaketTotal + estimasiMakanTotal - hematKuponTotal);
    const perOrangNet = Math.round(grandTotal / pax);

    return {
      pax,
      tiketPaketPerOrang,
      tiketPaketTotal,
      estimasiMakanPerOrang,
      estimasiMakanTotal,
      diskonPersen,
      hematKuponTotal,
      grandTotal,
      perOrangNet
    };
  });

  return { breakdown };
}
