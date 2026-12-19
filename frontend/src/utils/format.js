// Gambar default per kategori UMKM (dipakai di halaman daftar & dashboard mitra)
export const UMKM_FALLBACK_IMAGES = {
  Kuliner: '/assets/images/umkm-gudeg.jpg',
  Kerajinan: '/assets/images/umkm-batik.jpg',
  'Oleh-oleh': '/assets/images/umkm-bakpia.jpg'
};

// Kelompokkan daftar wisata berdasarkan urutan 5 kabupaten DIY
export function groupWisataByKabupaten(list = []) {
  const urutan = ['Kota Yogyakarta', 'Sleman', 'Bantul', 'Gunungkidul', 'Kulon Progo'];
  return urutan
    .map((kab) => ({
      kabupaten: kab,
      items: list.filter((w) => w.kabupaten === kab)
    }))
    .filter((grup) => grup.items.length > 0);
}

export function formatRupiah(amount, isEn = false) {
  const num = Number(amount || 0);
  if (num === 0) return isEn ? 'Free' : 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(num);
}

export function formatRupiahStrict(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(num);
}

export function formatDistance(jarakKm, jarakMeter = null) {
  const meters = jarakMeter != null ? Number(jarakMeter) : Math.round(Number(jarakKm || 0.4) * 1000);
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function getWalkingMinutes(jarakKm, jarakMeter = null, providedMinutes = null) {
  if (providedMinutes != null && Number(providedMinutes) > 0) return Number(providedMinutes);
  const meters = jarakMeter != null ? Number(jarakMeter) : Math.round(Number(jarakKm || 0.4) * 1000);
  return Math.max(2, Math.round(meters / 80));
}

/**
 * Fitur #5: Evaluasi otomatis status 'Sedang Buka' / 'Tutup'
 * berdasarkan string jam_buka (misal '08.30 - 14.30 WIB' atau '00.00 - 24.00 WIB')
 * terhadap waktu lokal WIB (UTC+7).
 */
export function getOpenStatus(jamBuka = '', isEn = false) {
  const text = String(jamBuka || '').trim();
  if (!text) {
    return {
      isOpen: true,
      label: isEn ? 'Open Now' : 'Sedang Buka',
      hoursText: isEn ? 'Flexible hours' : 'Jam fleksibel'
    };
  }

  if (/24\s*jam|00[.:]00\s*[-–]\s*24[.:]00/i.test(text)) {
    return {
      isOpen: true,
      label: isEn ? 'Open Now' : 'Sedang Buka',
      hoursText: isEn ? 'Open 24 Hours' : 'Buka 24 Jam'
    };
  }

  const match = text.match(/(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/);
  if (!match) {
    return { isOpen: true, label: isEn ? 'Open Now' : 'Sedang Buka', hoursText: text };
  }

  const startMin = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  let endMin = parseInt(match[3], 10) * 60 + parseInt(match[4], 10);

  // Current time in Asia/Jakarta (WIB, UTC+7)
  const now = new Date();
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const wibMinutes = (utcMinutes + 7 * 60) % (24 * 60);

  let isOpen = false;
  if (endMin <= startMin) {
    // Overnight hours (e.g. 17.00 - 02.00)
    isOpen = wibMinutes >= startMin || wibMinutes <= endMin;
  } else {
    isOpen = wibMinutes >= startMin && wibMinutes <= endMin;
  }

  return {
    isOpen,
    label: isOpen ? (isEn ? 'Open Now' : 'Sedang Buka') : (isEn ? 'Closed' : 'Tutup'),
    hoursText: text
  };
}

export function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '6281392001001').replace(/[^0-9]/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatCoord(koordinat) {
  if (!Array.isArray(koordinat) || koordinat.length < 2) return '-';
  return `${Number(koordinat[0]).toFixed(4)}, ${Number(koordinat[1]).toFixed(4)}`;
}

export function onImgError(event, fallback = '/assets/images/hero-jogja.jpg') {
  const img = event?.target;
  if (!img || img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = fallback;
}

export function estimateDistanceFromCenter(koordinat) {
  if (!Array.isArray(koordinat) || koordinat.length < 2) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const [lat1, lon1] = [-7.782889, 110.367076]; // Tugu Yogyakarta
  const [lat2, lon2] = [Number(koordinat[0]), Number(koordinat[1])];
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const km = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roundedKm = Math.max(1, Math.round(km));
  const driveMins = Math.max(8, Math.round((km / 34) * 60));
  return { km: roundedKm, driveMins };
}

export function downloadBookingIcs(booking, isEn = false) {
  if (!booking?.tanggalKunjungan) return;
  const dateCompact = String(booking.tanggalKunjungan).replace(/-/g, '');
  const uid = `${booking.bookingId || Date.now()}@texasholdemtour.local`;
  const summary = isEn
    ? `Yogyakarta Trip: ${booking.namaPaket || 'Tour Package'}`
    : `Trip Yogyakarta: ${booking.namaPaket || 'Paket Wisata'}`;
  const description = [
    isEn ? `E-Coupon Code: ${booking.kodeKupon || '-'}` : `Kode E-Kupon: ${booking.kodeKupon || '-'}`,
    isEn ? `Travelers: ${booking.jumlahOrang || 1} pax` : `Peserta: ${booking.jumlahOrang || 1} orang`,
    isEn
      ? `Total (Pay On-Site): ${formatRupiahStrict(booking.totalEstimasi)}`
      : `Total (Bayar di Lokasi): ${formatRupiahStrict(booking.totalEstimasi)}`,
    booking.guide ? `${isEn ? 'Guide' : 'Pemandu'}: ${booking.guide.nama} (${booking.guide.noWa})` : ''
  ]
    .filter(Boolean)
    .join('\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Texas Holdem Tour//Yogyakarta Travel Atlas//ID',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${dateCompact}T080000`,
    `DTEND:${dateCompact}T180000`,
    `SUMMARY:${summary}`,
    `LOCATION:${booking.kabupaten || 'Yogyakarta'}, Indonesia`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `TravelPass-${booking.bookingId || 'Jogja'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
