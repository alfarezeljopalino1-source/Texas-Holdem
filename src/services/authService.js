const crypto = require('crypto');
const config = require('../config/env');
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
    noWa: row.no_wa || '',
    role: row.peran,
    peran: row.peran,
    asal: row.kota_asal || 'Yogyakarta',
    authProvider: row.auth_provider || 'local',
    hasPassword:
      row.has_password !== undefined ? Boolean(Number(row.has_password)) : Boolean(row.password_hash),
    avatarUrl: row.avatar_url || ''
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
              w.auth_provider, w.avatar_url, (w.password_hash IS NOT NULL) AS has_password,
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
    `SELECT wisatawan_id, nama, email, password_hash, auth_provider, avatar_url, peran, no_wa, kota_asal
     FROM wisatawan
     WHERE LOWER(email) = ?
     LIMIT 1`,
    [normalizedEmail]
  );

  const found = rows[0];
  if (!found || !found.password_hash) {
    if (found && found.auth_provider === 'google') {
      throw new AppError(401, 'Akun ini terdaftar melalui Google. Silakan gunakan tombol Masuk dengan Google.');
    }
    throw new AppError(401, 'Email atau kata sandi tidak sesuai.');
  }
  if (!verifyPassword(String(password), found.password_hash)) {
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

  const assignedRole = 'Wisatawan';
  const formattedWa = formatWaNumber(noWa, false);

  const result = await query(
    `INSERT INTO wisatawan (nama, email, password_hash, auth_provider, peran, no_wa, kota_asal)
     VALUES (?, ?, ?, 'local', ?, ?, ?)`,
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
    asal: kotaAsal ? String(kotaAsal).trim() : 'Yogyakarta',
    authProvider: 'local',
    hasPassword: true,
    avatarUrl: ''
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

async function verifyGoogleCredential(credential) {
  if (!config.googleClientId) {
    throw new AppError(
      503,
      'Login Google belum dikonfigurasi. Isi GOOGLE_CLIENT_ID di file .env lalu restart server.'
    );
  }
  const token = String(credential || '').trim();
  if (!token) {
    throw new AppError(400, 'Token login Google tidak ditemukan.');
  }

  let res;
  try {
    res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`);
  } catch {
    throw new AppError(502, 'Gagal menghubungi server verifikasi Google.');
  }

  if (!res.ok) {
    throw new AppError(401, 'Token login Google tidak valid atau sudah kedaluwarsa.');
  }

  const info = await res.json();
  const validIssuer = info.iss === 'accounts.google.com' || info.iss === 'https://accounts.google.com';
  const emailVerified = info.email_verified === true || info.email_verified === 'true';
  const notExpired = Number(info.exp || 0) * 1000 > Date.now();

  if (info.aud !== config.googleClientId || !validIssuer || !emailVerified || !notExpired || !info.sub || !info.email) {
    throw new AppError(401, 'Verifikasi akun Google tidak memenuhi syarat keamanan.');
  }

  return {
    sub: String(info.sub).trim(),
    email: String(info.email).trim().toLowerCase(),
    nama: String(info.name || info.email.split('@')[0] || 'Wisatawan').trim().slice(0, 100),
    avatarUrl: info.picture && /^https:\/\//i.test(String(info.picture)) ? String(info.picture).slice(0, 255) : ''
  };
}

async function loginWithGooglePayload(profile, requestedRole = 'Wisatawan') {
  const { sub, email, nama, avatarUrl } = profile;
  const rows = await query(
    `SELECT wisatawan_id, nama, email, password_hash, auth_provider, google_sub, avatar_url, peran, no_wa, kota_asal
     FROM wisatawan
     WHERE google_sub = ? OR LOWER(email) = ?
     ORDER BY CASE WHEN google_sub = ? THEN 0 ELSE 1 END
     LIMIT 1`,
    [sub, email, sub]
  );

  let userRow;
  let isNewUser = false;

  if (rows[0]) {
    const existing = rows[0];
    const nextAvatar = avatarUrl || existing.avatar_url || null;
    await query(
      `UPDATE wisatawan
       SET google_sub = ?, avatar_url = ?
       WHERE wisatawan_id = ?`,
      [sub, nextAvatar, existing.wisatawan_id]
    );
    userRow = {
      ...existing,
      google_sub: sub,
      avatar_url: nextAvatar
    };
  } else {
    isNewUser = true;
    const assignedRole = 'Wisatawan';
    const result = await query(
      `INSERT INTO wisatawan (nama, email, password_hash, auth_provider, google_sub, avatar_url, peran, no_wa, kota_asal)
       VALUES (?, ?, NULL, 'google', ?, ?, ?, '', 'Yogyakarta')`,
      [nama, email, sub, avatarUrl || null, assignedRole]
    );
    userRow = {
      wisatawan_id: result.insertId,
      nama,
      email,
      password_hash: null,
      auth_provider: 'google',
      google_sub: sub,
      avatar_url: avatarUrl || null,
      peran: assignedRole,
      no_wa: '',
      kota_asal: 'Yogyakarta'
    };
  }

  const user = mapUserRow(userRow);
  const sid = await createSession(user);
  return { user, sid, isNewUser };
}

async function verifyGoogleAccessToken(accessToken) {
  if (!config.googleClientId) {
    throw new AppError(
      503,
      'Login Google belum dikonfigurasi. Isi GOOGLE_CLIENT_ID di file .env.docker lalu restart server.'
    );
  }
  const token = String(accessToken || '').trim();
  if (!token) {
    throw new AppError(400, 'Token akses Google tidak ditemukan.');
  }

  let tokenRes;
  let profileRes;
  try {
    [tokenRes, profileRes] = await Promise.all([
      fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`),
      fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${token}` }
      })
    ]);
  } catch {
    throw new AppError(502, 'Gagal menghubungi server verifikasi Google.');
  }

  if (!tokenRes.ok || !profileRes.ok) {
    throw new AppError(401, 'Token login Google tidak valid atau sudah kedaluwarsa.');
  }

  const info = await tokenRes.json();
  const profile = await profileRes.json();
  const validClient = info.aud === config.googleClientId || info.azp === config.googleClientId;
  const notExpired = Number(info.expires_in || 0) > 0;
  const emailVerified = profile.email_verified === true || profile.email_verified === 'true';

  if (!validClient || !notExpired || !emailVerified || !profile.sub || !profile.email) {
    throw new AppError(401, 'Verifikasi akun Google tidak memenuhi syarat keamanan.');
  }

  return {
    sub: String(profile.sub).trim(),
    email: String(profile.email).trim().toLowerCase(),
    nama: String(profile.name || profile.email.split('@')[0] || 'Wisatawan').trim().slice(0, 100),
    avatarUrl: profile.picture && /^https:\/\//i.test(String(profile.picture)) ? String(profile.picture).slice(0, 255) : ''
  };
}

async function loginWithGoogle({ credential, accessToken, role, peran } = {}) {
  const profile = accessToken
    ? await verifyGoogleAccessToken(accessToken)
    : await verifyGoogleCredential(credential);
  return loginWithGooglePayload(profile, role || peran || 'Wisatawan');
}

async function updateProfile(userId, { nama, noWa, kotaAsal }) {
  const cleanNama = String(nama || '').trim();
  const cleanWa = String(noWa || '').trim();
  const cleanKota = String(kotaAsal || '').trim() || 'Yogyakarta';

  if (!cleanNama) {
    throw new AppError(400, 'Nama lengkap wajib diisi.');
  }

  const formattedWa = cleanWa ? formatWaNumber(cleanWa, false) : '';
  await query(
    'UPDATE wisatawan SET nama = ?, no_wa = ?, kota_asal = ? WHERE wisatawan_id = ?',
    [cleanNama, formattedWa, cleanKota, Number(userId)]
  );

  const rows = await query(
    `SELECT wisatawan_id, nama, email, peran, no_wa, kota_asal,
            auth_provider, avatar_url, (password_hash IS NOT NULL) AS has_password
     FROM wisatawan
     WHERE wisatawan_id = ?
     LIMIT 1`,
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
  if (!newPassword || String(newPassword).length < 6) {
    throw new AppError(400, 'Kata sandi baru minimal 6 karakter.');
  }

  const rows = await query(
    `SELECT wisatawan_id, nama, email, peran, no_wa, kota_asal,
            auth_provider, avatar_url, password_hash
     FROM wisatawan
     WHERE wisatawan_id = ?
     LIMIT 1`,
    [Number(userId)]
  );
  if (!rows[0]) {
    throw new AppError(404, 'Akun pengguna tidak ditemukan.');
  }
  if (rows[0].password_hash) {
    if (!currentPassword || !verifyPassword(String(currentPassword), rows[0].password_hash)) {
      throw new AppError(401, 'Kata sandi saat ini tidak sesuai.');
    }
  }

  await query('UPDATE wisatawan SET password_hash = ? WHERE wisatawan_id = ?', [
    hashPassword(String(newPassword)),
    Number(userId)
  ]);

  syncCachedUser(mapUserRow({ ...rows[0], has_password: 1 }));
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
            w.auth_provider, w.avatar_url, (w.password_hash IS NOT NULL) AS has_password,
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
    `SELECT wisatawan_id, nama, email, peran, no_wa, kota_asal,
            auth_provider, avatar_url, (password_hash IS NOT NULL) AS has_password
     FROM wisatawan
     WHERE wisatawan_id = ?
     LIMIT 1`,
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
  loginWithGoogle,
  loginWithGooglePayload,
  updateProfile,
  changePassword,
  listUsers,
  updateUserRole,
  deleteUser
};
