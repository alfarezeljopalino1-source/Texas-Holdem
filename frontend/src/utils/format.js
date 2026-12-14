export function formatRupiah(amount) {
  const num = Number(amount || 0);
  if (num === 0) return 'Gratis';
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
export function getOpenStatus(jamBuka = '') {
  const text = String(jamBuka || '').trim();
  if (!text) {
    return { isOpen: true, label: 'Sedang Buka', hoursText: 'Jam fleksibel' };
  }

  if (/24\s*jam|00[.:]00\s*[-–]\s*24[.:]00/i.test(text)) {
    return { isOpen: true, label: 'Sedang Buka', hoursText: 'Buka 24 Jam' };
  }

  const match = text.match(/(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/);
  if (!match) {
    return { isOpen: true, label: 'Sedang Buka', hoursText: text };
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
    label: isOpen ? 'Sedang Buka' : 'Tutup',
    hoursText: text
  };
}

export function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '6281234567890').replace(/[^0-9]/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatCoord(koordinat) {
  if (!Array.isArray(koordinat) || koordinat.length < 2) return '-';
  return `${Number(koordinat[0]).toFixed(4)}, ${Number(koordinat[1]).toFixed(4)}`;
}
