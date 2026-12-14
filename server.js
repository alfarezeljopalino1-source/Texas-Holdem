const express = require('express');
const fs = require('fs');
const path = require('path');
const config = require('./src/config/env');
const { attachUser } = require('./src/middleware/auth');
const { errorHandler } = require('./src/middleware/errorHandler');
const apiRouter = require('./src/routes/api');

const app = express();
const PUBLIC_DIR = path.join(__dirname, 'public');
const FRONTEND_DIST = path.join(__dirname, 'frontend', 'dist');
const FRONTEND_INDEX = path.join(FRONTEND_DIST, 'index.html');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(attachUser);

// Static media assets (curated non-pixel Yogyakarta photography & brand logo)
app.use('/assets', express.static(path.join(PUBLIC_DIR, 'assets'), { maxAge: 0, etag: true }));

// REST API endpoints (/api/*)
app.use('/api', apiRouter);

// Serve built Vue 3 + Vite SPA bundle
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST, { index: false, maxAge: '1d' }));
}

// Express v5 SPA fallback for Vue Router history mode
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api/') || req.path === '/api' || req.path.startsWith('/assets/')) {
    return next();
  }
  if (fs.existsSync(FRONTEND_INDEX)) {
    return res.sendFile(FRONTEND_INDEX);
  }
  return res.status(503).send(
    'Frontend Vue 3 belum di-build. Jalankan "npm run build:frontend" atau buka dev server Vite di http://localhost:5173.'
  );
});

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Texas Holdem Tour server running at http://localhost:${config.port}`);
});
