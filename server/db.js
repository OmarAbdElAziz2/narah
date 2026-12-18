const mongoose = require('mongoose');

let connecting = null;

/**
 * Reuses one connection. Safe to call from every request.
 * Returns the mongoose connection.
 */
async function connect(uri, dbName) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  const target = uri || process.env.MONGODB_URI;
  if (!target) throw new Error('MONGODB_URI غير مهيأ');
  if (!connecting) {
    connecting = mongoose.connect(target, {
      dbName: dbName || process.env.DB_NAME || 'narah',
      serverSelectionTimeoutMS: 15000
    });
  }
  try {
    await connecting;
  } catch (err) {
    connecting = null;
    throw err;
  }
  return mongoose.connection;
}

module.exports = { connect };
