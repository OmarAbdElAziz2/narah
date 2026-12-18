# NARAH API

Express + Mongoose. The app is exported, never listens on import, and the router is
mounted at `/api/narah` so it can live inside a bigger service.

```bash
npm install
cp server/.env.example .env
npm run seed     # loads ../js/seed-data.js
npm start
```

Environment: `MONGODB_URI`, `DB_NAME` (default `narah`), `JWT_SECRET`, `PORT` (default 4020).

Mounting inside another Express app:

```js
const { createApp } = require('./server/app');
host.use(createApp({ mountPath: '/api/narah' }));
```

Or mount only the router:

```js
host.use('/api/narah', require('./server/router'));
```

`createApp()` also serves the static site from the repo root, which is handy locally
but optional — the deployed site is plain static files.
