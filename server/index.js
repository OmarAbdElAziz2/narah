/* Standalone dev server: `npm start`. The app itself never listens. */

require('dotenv').config();
const { createApp } = require('./app');
const { connect } = require('./db');

const port = Number(process.env.PORT || 4020);

async function main() {
  await connect();
  const app = createApp();
  app.listen(port, () => {
    console.log('NARAH listening on http://localhost:' + port);
    console.log('API:   http://localhost:' + port + '/api/narah/health');
    console.log('Admin: http://localhost:' + port + '/admin.html');
  });
}

main().catch((err) => {
  console.error('failed to start:', err.message);
  process.exit(1);
});
