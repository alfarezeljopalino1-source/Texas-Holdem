const crypto = require('crypto');
const config = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

function isXenditConfigured() {
  return Boolean(config.xendit.secretKey);
}

function isXenditTestMode() {
  return Boolean(config.xendit.secretKey && config.xendit.secretKey.startsWith('xnd_development_'));
}

function getHeaders() {
  const encoded = Buffer.from(`${config.xendit.secretKey}:`).toString('base64');
  return {
    Authorization: `Basic ${encoded}`,
    'api-version': config.xendit.apiVersion,
    'Content-Type': 'application/json'
  };
}

function assertConfigured() {
  if (!isXenditConfigured()) {
    throw new AppError(
      503,
      'Pembayaran Xendit QRIS belum dikonfigurasi. Isi XENDIT_SECRET_KEY di file .env.docker lalu restart aplikasi.'
    );
  }
}

async function xenditFetch(endpoint, options = {}) {
  assertConfigured();
  let res;
  try {
    res = await fetch(`${config.xendit.apiBase}${endpoint}`, {
      ...options,
      headers: {
        ...getHeaders(),
        ...(options.headers || {})
      }
    });
  } catch {
    throw new AppError(502, 'Gagal menghubungi server Xendit. Periksa koneksi internet lalu coba lagi.');
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  if (!res.ok) {
    const msg = data?.message || data?.error_code || `HTTP ${res.status}`;
    throw new AppError(res.status >= 400 && res.status < 500 ? 400 : 502, `Xendit menolak permintaan: ${msg}`);
  }

  return data;
}

async function createDynamicQris({ referenceId, amount, expiresMinutes = 30 }) {
  const roundedAmount = Math.round(Number(amount || 0));
  if (!Number.isFinite(roundedAmount) || roundedAmount < 1500) {
    throw new AppError(400, 'Nominal pembayaran QRIS minimal Rp1.500.');
  }

  const expiresAtIso = new Date(Date.now() + expiresMinutes * 60 * 1000).toISOString();

  const data = await xenditFetch('/qr_codes', {
    method: 'POST',
    body: JSON.stringify({
      reference_id: String(referenceId),
      type: 'DYNAMIC',
      currency: 'IDR',
      amount: roundedAmount,
      expires_at: expiresAtIso
    })
  });

  if (!data?.id || !data?.qr_string) {
    throw new AppError(502, 'Respon Xendit tidak memuat qr_string QRIS.');
  }

  return {
    qrId: String(data.id),
    referenceId: String(data.reference_id || referenceId),
    qrString: String(data.qr_string),
    status: String(data.status || 'ACTIVE'),
    expiresAt: data.expires_at ? new Date(data.expires_at) : new Date(expiresAtIso)
  };
}

async function getQrCodeById(qrId) {
  return xenditFetch(`/qr_codes/${encodeURIComponent(qrId)}`, { method: 'GET' });
}

async function getQrPayments(qrId, referenceId = '') {
  try {
    const res = await xenditFetch(`/qr_codes/${encodeURIComponent(qrId)}/payments`, { method: 'GET' });
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res)) return res;
  } catch {
  }

  if (referenceId) {
    try {
      const res = await xenditFetch(
        `/qr_codes/payments?external_id=${encodeURIComponent(referenceId)}`,
        { method: 'GET' }
      );
      if (Array.isArray(res?.data)) return res.data;
      if (Array.isArray(res)) return res;
    } catch {
    }
  }

  return [];
}

async function simulateQrPayment({ qrId, amount }) {
  if (!isXenditTestMode()) {
    throw new AppError(403, 'Simulasi pembayaran hanya tersedia pada mode Xendit Sandbox (xnd_development_).');
  }
  const roundedAmount = Math.round(Number(amount || 0));
  return xenditFetch(`/qr_codes/${encodeURIComponent(qrId)}/payments/simulate`, {
    method: 'POST',
    body: JSON.stringify({ amount: roundedAmount })
  });
}

function verifyCallbackToken(receivedToken) {
  const expected = config.xendit.callbackToken;
  if (!expected) {
    throw new AppError(503, 'XENDIT_CALLBACK_TOKEN belum dikonfigurasi di server.');
  }
  const a = Buffer.from(String(receivedToken || ''), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = {
  isXenditConfigured,
  isXenditTestMode,
  createDynamicQris,
  getQrCodeById,
  getQrPayments,
  simulateQrPayment,
  verifyCallbackToken
};
