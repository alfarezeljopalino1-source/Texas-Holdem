const crypto = require('crypto');
const { query } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');

const sessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const keyBuf = Buffer.from(key, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function mapUserRow(row) {
  return {
    id: row.wisatawan_id,
    nama: row.nama,
    email: row.email,
    noWa: row.no_wa,
    role: row.peran,
    peran: row.peran,
    asal: row.kota_asal || 'Yogyakarta'
  };
}

function createSession(user) {
  const sid = crypto.randomBytes(24).toString('hex');
  sessions.set(sid, user);
  return sid;
}

function getSession(sid) {
  return sessions.get(sid) || null;
}

function destroySession(sid) {
  if (sid) sessions.delete(sid);
}

async function login({ email, password }) {
  if (!email || !password) {
    throw new AppError(400, 'Masukkan email dan kata sandi terlebih dahulu.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const rows = await query(
    `SELECT wisatawan_id, nama, email, password_hash, peran, no_wa, kota_asal
     FROM wisatawan
     WHERE LOWER(email) = ?
     LIMIT 1`,
    [normalizedEmail]
  );

  const found = rows[0];
  if (!found || !verifyPassword(String(password), found.password_hash)) {
    throw new AppError(401, 'Email atau kata sandi tidak sesuai.');
  }

  const user = mapUserRow(found);
  const sid = createSession(user);
  return { user, sid };
}

async function register({ nama, email, password, noWa, role, peran, kotaAsal }) {
  if (!nama || !email || !password || !noWa) {
    throw new AppError(400, 'Lengkapi nama, email, nomor WhatsApp, dan kata sandi.');
  }
  if (String(password).length < 6) {
    throw new AppError(400, 'Kata sandi minimal 6 karakter.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await query('SELECT wisatawan_id FROM wisatawan WHERE LOWER(email) = ? LIMIT 1', [normalizedEmail]);
  if (existing.length > 0) {
    throw new AppError(409, 'Email sudah terdaftar. Silakan masuk dengan akun Anda.');
  }

  const allowedRoles = ['Wisatawan', 'Mitra UMKM'];
  const requestedRole = role || peran;
  const assignedRole = allowedRoles.includes(requestedRole) ? requestedRole : 'Wisatawan';
  const cleanWa = String(noWa).replace(/[^0-9]/g, '');
  const formattedWa = cleanWa.startsWith('0') ? `62${cleanWa.slice(1)}` : cleanWa;

  const result = await query(
    `INSERT INTO wisatawan (nama, email, password_hash, peran, no_wa, kota_asal)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      String(nama).trim(),
      normalizedEmail,
      hashPassword(String(password)),
      assignedRole,
      formattedWa,
      kotaAsal ? String(kotaAsal).trim() : 'Yogyakarta'
    ]
  );

  const user = {
    id: result.insertId,
    nama: String(nama).trim(),
    email: normalizedEmail,
    noWa: formattedWa,
    role: assignedRole,
    peran: assignedRole,
    asal: kotaAsal ? String(kotaAsal).trim() : 'Yogyakarta'
  };

  const sid = createSession(user);
  return { user, sid };
}

module.exports = {
  hashPassword,
  getSession,
  destroySession,
  login,
  register
};
