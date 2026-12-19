const crypto = require('crypto');
const { query } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');

const sessions = new Map();
let sessionTableReady = false;

async function ensureSessionTable() {
  if (sessionTableReady) return;
  await query(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      session_id   VARCHAR(64) NOT NULL,
      wisatawan_id INT NOT NULL,
      expires_at   DATETIME NOT NULL,
      dibuat_pada  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (session_id),
      KEY idx_session_user (wisatawan_id),
      KEY idx_session_exp (expires_at),
      CONSTRAINT fk_session_user
        FOREIGN KEY (wisatawan_id) REFERENCES wisatawan (wisatawan_id)
        ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB
  `);
  sessionTableReady = true;
}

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

async function createSession(user) {
  const sid = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  sessions.set(sid, { user, expiresAt: expiresAt.getTime() });
  try {
    await ensureSessionTable();
    await query('DELETE FROM user_sessions WHERE expires_at < NOW()');
    await query(
      'INSERT INTO user_sessions (session_id, wisatawan_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))',
      [sid, user.id]
    );
  } catch {
    // fallback to in-memory session cache if DB write fails
  }
  return sid;
}

async function getSession(sid) {
  if (!sid) return null;
  const cached = sessions.get(sid);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }
  if (cached) sessions.delete(sid);

  try {
    await ensureSessionTable();
    const rows = await query(
      `SELECT w.wisatawan_id, w.nama, w.email, w.peran, w.no_wa, w.kota_asal,
              TIMESTAMPDIFF(SECOND, NOW(), s.expires_at) AS ttl_seconds
       FROM user_sessions s
       JOIN wisatawan w ON s.wisatawan_id = w.wisatawan_id
       WHERE s.session_id = ? AND s.expires_at > NOW()
       LIMIT 1`,
      [sid]
    );
    if (!rows[0]) return null;
    const user = mapUserRow(rows[0]);
    const ttlMs = Math.max(0, Number(rows[0].ttl_seconds || 0) * 1000);
    sessions.set(sid, { user, expiresAt: Date.now() + ttlMs });
    return user;
  } catch {
    return null;
  }
}

async function destroySession(sid) {
  if (!sid) return;
  sessions.delete(sid);
  try {
    await ensureSessionTable();
    await query('DELETE FROM user_sessions WHERE session_id = ?', [sid]);
  } catch {
    // ignore cleanup error
  }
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
  const sid = await createSession(user);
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

  const sid = await createSession(user);
  return { user, sid };
}

module.exports = {
  hashPassword,
  getSession,
  destroySession,
  login,
  register
};
