const { AppError } = require('../middleware/errorHandler');

// Rapikan nomor WhatsApp jadi format 62... (opsional validasi 10-15 digit)
function formatWaNumber(raw, strict = true) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (strict && (digits.length < 10 || digits.length > 15)) {
    throw new AppError(400, 'Nomor WhatsApp tidak valid. Gunakan 10–15 digit angka.');
  }
  return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
}

// Batasi nilai diskon kupon antara 5% sampai 50%
function clampDiscount(raw) {
  const parsed = parseInt(String(raw || '15').replace(/[^0-9]/g, ''), 10) || 15;
  return Math.min(50, Math.max(5, parsed));
}

// Buat kode promo otomatis dari 5 huruf awal nama usaha + persentase diskon
function makePromoCode(nama, diskon) {
  const prefix = String(nama || '').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA';
  return `${prefix}${diskon}`;
}

// Ubah Date / string MySQL menjadi format YYYY-MM-DD tanpa geser timezone
function toDateOnly(value) {
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value || '').slice(0, 10);
}

// Pastikan URL gambar hanya memakai http(s) atau folder lokal /assets/
function isSafeImageUrl(url) {
  const clean = String(url || '').trim();
  return /^https?:\/\//i.test(clean) || clean.startsWith('/assets/');
}

module.exports = {
  formatWaNumber,
  clampDiscount,
  makePromoCode,
  toDateOnly,
  isSafeImageUrl
};
