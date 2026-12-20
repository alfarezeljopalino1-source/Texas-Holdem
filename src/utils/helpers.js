const { AppError } = require('../middleware/errorHandler');

function formatWaNumber(raw, strict = true) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (strict && (digits.length < 10 || digits.length > 15)) {
    throw new AppError(400, 'Nomor WhatsApp tidak valid. Gunakan 10–15 digit angka.');
  }
  return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
}

function clampDiscount(raw) {
  const parsed = parseInt(String(raw || '15').replace(/[^0-9]/g, ''), 10) || 15;
  return Math.min(50, Math.max(5, parsed));
}

function makePromoCode(nama, diskon) {
  const prefix = String(nama || '').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MITRA';
  return `${prefix}${diskon}`;
}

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

function isSafeImageUrl(url) {
  const clean = String(url || '').trim();
  return /^https?:\/\//i.test(clean) || clean.startsWith('/assets/');
}

function normalizeInstagramUrl(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return null;
  if (/^https?:\/\/(www\.)?instagram\.com\/[a-zA-Z0-9._-]+\/?/i.test(clean)) {
    return clean;
  }
  const handle = clean.replace(/^@/, '').trim();
  if (/^[a-zA-Z0-9._]{2,40}$/.test(handle)) {
    return `https://instagram.com/${handle}`;
  }
  throw new AppError(400, 'Format Instagram tidak valid. Gunakan @username atau tautan https://instagram.com/...');
}

function parseProdukList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((p) => ({
      nama: String(p?.nama || p?.namaProduk || '').trim().slice(0, 120),
      harga: Math.max(0, Math.round(Number(p?.harga || 0)))
    }))
    .filter((p) => p.nama.length > 0)
    .slice(0, 10);
}

module.exports = {
  formatWaNumber,
  clampDiscount,
  makePromoCode,
  toDateOnly,
  isSafeImageUrl,
  normalizeInstagramUrl,
  parseProdukList
};
