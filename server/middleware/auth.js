const jwt = require('jsonwebtoken');
const { User } = require('../models');

const secret = () => process.env.JWT_SECRET || 'narah-dev-secret';

function sign(user) {
  return jwt.sign({ sub: String(user._id), role: user.role, email: user.email }, secret(), { expiresIn: '7d' });
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(header.slice(7), secret());
  } catch (err) {
    return null;
  }
}

/** Attaches req.user when a valid token is present. Never throws. */
async function attachUser(req, res, next) {
  const payload = readToken(req);
  if (!payload) return next();
  try {
    const user = await User.findById(payload.sub).lean();
    if (user) req.user = { id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role };
  } catch (err) {
    /* unauthenticated request continues */
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'لازم تسجّل دخول' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'مخصص للمشرف فقط' });
  next();
}

module.exports = { sign, attachUser, requireAuth, requireAdmin };
