/* ============================================================
   NARAH — Express app factory.
   Exports the app and never listens on import, so a host service
   can mount it. Local standalone: server/index.js
   ============================================================ */

const path = require('path');
const express = require('express');
const cors = require('cors');

function createApp(options = {}) {
  const mountPath = options.mountPath || '/api/narah';
  const app = express();

  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '200kb' }));

  // the static site (index, menu, cart, account, admin + assets)
  const publicDir = path.join(__dirname, '..');
  app.use(express.static(publicDir, { extensions: ['html'], maxAge: '1h' }));

  // the API
  app.use(mountPath, require('./router'));

  app.get('/admin', (req, res) => res.sendFile(path.join(publicDir, 'admin.html')));
  app.use((req, res) => res.status(404).json({ error: 'مسار غير موجود' }));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    console.error('[narah]', err.message);
    res.status(err.status || 500).json({ error: err.message || 'حدث خطأ في الخادم' });
  });

  return app;
}

module.exports = { createApp };
module.exports.default = createApp;
