import { computed } from 'vue';

/**
 * Kalkulator Estimasi Budget Trip Real-Time
 * Menghitung biaya tiket & koordinasi paket + estimasi makan UMKM + opsi pemandu lokal - diskon e-kupon
 */
export function useTripCalculator(selectedPaketRef, paxRef, includeGuideRef = null, guideRef = null) {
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
        includeGuide: false,
        guideFee: 0,
        guideName: '',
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

    const activeGuide = guideRef?.value || paket.guide || null;
    const includeGuide = Boolean(includeGuideRef?.value && activeGuide);
    const guideFee = includeGuide ? Number(activeGuide.tarifPerSesi || 0) : 0;

    const diskonPersen = Number(paket.rataDiskonPersen || 15);
    const hematKuponTotal = Math.round((estimasiMakanTotal * diskonPersen) / 100);

    const grandTotal = Math.max(0, tiketPaketTotal + estimasiMakanTotal + guideFee - hematKuponTotal);
    const perOrangNet = Math.round(grandTotal / pax);

    return {
      pax,
      tiketPaketPerOrang,
      tiketPaketTotal,
      estimasiMakanPerOrang,
      estimasiMakanTotal,
      includeGuide,
      guideFee,
      guideName: activeGuide?.nama || '',
      diskonPersen,
      hematKuponTotal,
      grandTotal,
      perOrangNet
    };
  });

  return { breakdown };
}
