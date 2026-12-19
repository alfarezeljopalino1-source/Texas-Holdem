import { computed } from 'vue';

/**
 * Kalkulator Biaya Paket Wisata Real-Time
 * Menghitung biaya tiket & koordinasi paket + opsi pemandu lokal.
 * Kupon diskon makan UMKM di sekitar wisata sudah termasuk otomatis di dalam paket (tanpa paket makan terpisah).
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
        includeGuide: false,
        guideFee: 0,
        guideName: '',
        diskonPersen: 0,
        jumlahKupon: 0,
        grandTotal: 0,
        perOrangNet: 0
      };
    }

    const tiketPaketPerOrang = Number(paket.harga || 0);
    const tiketPaketTotal = tiketPaketPerOrang * pax;

    const activeGuide = guideRef?.value || paket.guide || null;
    const includeGuide = Boolean(includeGuideRef?.value && activeGuide);
    const guideFee = includeGuide ? Number(activeGuide.tarifPerSesi || 0) : 0;

    const diskonPersen = Number(paket.rataDiskonPersen || 15);
    const jumlahKupon = Array.isArray(paket.coupons) ? paket.coupons.length : 0;

    const grandTotal = Math.max(0, tiketPaketTotal + guideFee);
    const perOrangNet = Math.round(grandTotal / pax);

    return {
      pax,
      tiketPaketPerOrang,
      tiketPaketTotal,
      includeGuide,
      guideFee,
      guideName: activeGuide?.nama || '',
      diskonPersen,
      jumlahKupon,
      grandTotal,
      perOrangNet
    };
  });

  return { breakdown };
}
