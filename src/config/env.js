const path = require('path');
const fs = require('fs');

function loadDotEnv() {
  const envPath = path.resolve(__dirname, '../../.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

module.exports = {
  port: Number(process.env.PORT || 3000),
  googleClientId: String(process.env.GOOGLE_CLIENT_ID || '').trim(),
  xendit: {
    secretKey: String(process.env.XENDIT_SECRET_KEY || '').trim(),
    callbackToken: String(process.env.XENDIT_CALLBACK_TOKEN || '').trim(),
    apiBase: 'https://api.xendit.co',
    apiVersion: '2022-07-31'
  },
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'texas_holdem_tour'
  }
};
