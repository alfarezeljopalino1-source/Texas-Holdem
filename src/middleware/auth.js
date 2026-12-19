const authService = require('../services/authService');
const { AppError } = require('./errorHandler');

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx);
    const val = trimmed.slice(eqIdx + 1);
    cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

async function attachUser(req, _res, next) {
  try {
    const cookies = parseCookies(req);
    const sid = cookies.th_session;
    req.user = sid ? await authService.getSession(sid) : null;
    req.sessionId = sid || null;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new AppError(401, 'Silakan masuk terlebih dahulu untuk mengakses fitur ini.'));
  }
  next();
}

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Silakan masuk terlebih dahulu.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Akses ditolak untuk peran akun Anda.'));
    }
    next();
  };
}

module.exports = {
  attachUser,
  requireAuth,
  requireRole
};
