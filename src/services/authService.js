const crypto = require('crypto');
const { query } = require('../db/pool');
const { AppError } = require('../middleware/errorHandler');
const { formatWaNumber } = require('../utils/helpers');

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
  const formattedWa = formatWaNumber(noWa, false);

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

function syncCachedUser(updatedUser) {
  for (const [sid, entry] of sessions.entries()) {
    if (entry.user && Number(entry.user.id) === Number(updatedUser.id)) {
      sessions.set(sid, { ...entry, user: updatedUser });
    }
  }
}

function revokeUserSessions(userId, keepSid = null) {
  for (const [sid, entry] of sessions.entries()) {
    if (sid !== keepSid && entry.user && Number(entry.user.id) === Number(userId)) {
      sessions.delete(sid);
    }
  }
}

async function updateProfile(userId, { nama, noWa, kotaAsal }) {
  const cleanNama = String(nama || '').trim();
  const cleanWa = String(noWa || '').trim();
  const cleanKota = String(kotaAsal || '').trim() || 'Yogyakarta';

  if (!cleanNama || !cleanWa) {
    throw new AppError(400, 'Nama lengkap dan nomor WhatsApp wajib diisi.');
  }

  const formattedWa = formatWaNumber(cleanWa, false);
  await query(
    'UPDATE wisatawan SET nama = ?, no_wa = ?, kota_asal = ? WHERE wisatawan_id = ?',
    [cleanNama, formattedWa, cleanKota, Number(userId)]
  );

  const rows = await query(
    'SELECT wisatawan_id, nama, email, peran, no_wa, kota_asal FROM wisatawan WHERE wisatawan_id = ? LIMIT 1',
    [Number(userId)]
  );
  if (!rows[0]) {
    throw new AppError(404, 'Akun pengguna tidak ditemukan.');
  }
  const updated = mapUserRow(rows[0]);
  syncCachedUser(updated);
  return updated;
}

async function changePassword(userId, { currentPassword, newPassword }, keepSid = null) {
  if (!currentPassword || !newPassword) {
    throw new AppError(400, 'Masukkan kata sandi lama dan kata sandi baru.');
  }
  if (String(newPassword).length < 6) {
    throw new AppError(400, 'Kata sandi baru minimal 6 karakter.');
  }

  const rows = await query(
    'SELECT wisatawan_id, password_hash FROM wisatawan WHERE wisatawan_id = ? LIMIT 1',
    [Number(userId)]
  );
  if (!rows[0] || !verifyPassword(String(currentPassword), rows[0].password_hash)) {
    throw new AppError(401, 'Kata sandi saat ini tidak sesuai.');
  }

  await query('UPDATE wisatawan SET password_hash = ? WHERE wisatawan_id = ?', [
    hashPassword(String(newPassword)),
    Number(userId)
  ]);

  revokeUserSessions(userId, keepSid);
  try {
    await ensureSessionTable();
    if (keepSid) {
      await query('DELETE FROM user_sessions WHERE wisatawan_id = ? AND session_id <> ?', [
        Number(userId),
        keepSid
      ]);
    } else {
      await query('DELETE FROM user_sessions WHERE wisatawan_id = ?', [Number(userId)]);
    }
  } catch {
  }
  return true;
}

async function listUsers({ q, role } = {}) {
  const where = [];
  const params = [];

  if (role && ['Wisatawan', 'Mitra UMKM', 'Admin'].includes(role)) {
    where.push('w.peran = ?');
    params.push(role);
  }
  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    where.push(
      '(LOWER(w.nama) LIKE ? OR LOWER(w.email) LIKE ? OR LOWER(w.no_wa) LIKE ? OR LOWER(COALESCE(w.kota_asal, \'\')) LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await query(
    `SELECT w.wisatawan_id, w.nama, w.email, w.peran, w.no_wa, w.kota_asal, w.dibuat_pada,
            (SELECT COUNT(*) FROM umkm u WHERE u.pemilik_id = w.wisatawan_id) AS total_umkm,
            (SELECT COUNT(*) FROM booking_paket b WHERE b.wisatawan_id = w.wisatawan_id) AS total_booking
     FROM wisatawan w
     ${whereSql}
     ORDER BY FIELD(w.peran, 'Admin', 'Mitra UMKM', 'Wisatawan'), w.dibuat_pada DESC, w.wisatawan_id ASC`,
    params
  );

  return rows.map((r) => ({
    ...mapUserRow(r),
    totalUmkm: Number(r.total_umkm || 0),
    totalBookings: Number(r.total_booking || 0),
    createdAt: r.dibuat_pada
  }));
}

async function updateUserRole(targetId, nextRole, actorId) {
  const id = Number(targetId);
  if (!Number.isFinite(id) || id <= 0) {
    throw new AppError(400, 'ID akun tidak valid.');
  }
  const allowedRoles = ['Wisatawan', 'Mitra UMKM', 'Admin'];
  if (!allowedRoles.includes(nextRole)) {
    throw new AppError(400, 'Peran akun tidak valid.');
  }
  if (id === Number(actorId) && nextRole !== 'Admin') {
    throw new AppError(400, 'Anda tidak dapat menurunkan peran akun Admin yang sedang digunakan.');
  }

  const existing = await query(
    'SELECT wisatawan_id, nama, email, peran, no_wa, kota_asal FROM wisatawan WHERE wisatawan_id = ? LIMIT 1',
    [id]
  );
  if (!existing[0]) {
    throw new AppError(404, 'Akun pengguna tidak ditemukan.');
  }

  await query('UPDATE wisatawan SET peran = ? WHERE wisatawan_id = ?', [nextRole, id]);
  const updated = mapUserRow({ ...existing[0], peran: nextRole });
  syncCachedUser(updated);
  return updated;
}

async function deleteUser(targetId, actorId) {
  const id = Number(targetId);
  if (!Number.isFinite(id) || id <= 0) {
    throw new AppError(400, 'ID akun tidak valid.');
  }
  if (id === Number(actorId)) {
    throw new AppError(400, 'Anda tidak dapat menghapus akun yang sedang digunakan.');
  }

  const existing = await query('SELECT wisatawan_id, nama FROM wisatawan WHERE wisatawan_id = ? LIMIT 1', [id]);
  if (!existing[0]) {
    throw new AppError(404, 'Akun pengguna tidak ditemukan.');
  }

  revokeUserSessions(id);
  await query('DELETE FROM wisatawan WHERE wisatawan_id = ?', [id]);
  return { id, nama: existing[0].nama };
}

module.exports = {
  hashPassword,
  getSession,
  destroySession,
  login,
  register,
  updateProfile,
  changePassword,
  listUsers,
  updateUserRole,
  deleteUser
};
