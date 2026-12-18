/* ============================================================
   NARAH — API router, mounted at /api/narah
   Self-contained: no listen, no top-level side effects, so a host
   app can mount it. Standalone dev server: server/index.js
   ============================================================ */

const express = require('express');
const { connect } = require('./db');
const { sign, attachUser, requireAuth, requireAdmin } = require('./middleware/auth');
const { User, Category, Product, Branch, Review, Setting, Order } = require('./models');

const router = express.Router();

/* ---------- infrastructure ---------- */
router.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

router.use(express.json({ limit: '200kb' }));

router.use(async (req, res, next) => {
  try {
    await connect();
    next();
  } catch (err) {
    res.status(503).json({ error: 'قاعدة البيانات غير مهيأة' });
  }
});

router.use(attachUser);

/* ---------- health ---------- */
router.get('/health', (req, res) => res.json({ ok: true, service: 'narah', time: new Date().toISOString() }));


const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

async function settings() {
  const doc = await Setting.findOne({ key: 'site' }).lean();
  return doc ? doc.data : {};
}

function validateProduct(body) {
  const name = String(body.name || '').trim();
  if (name.length < 2) throw Object.assign(new Error('اسم الصنف مطلوب'), { status: 400 });
  const price = Number(body.price);
  if (!isFinite(price) || price <= 0) throw Object.assign(new Error('السعر غير صحيح'), { status: 400 });
  if (!body.category) throw Object.assign(new Error('القسم مطلوب'), { status: 400 });
  if (!body.image) throw Object.assign(new Error('الصورة مطلوبة'), { status: 400 });
  return {
    name,
    price,
    category: String(body.category),
    description: String(body.description || '').slice(0, 200),
    image: String(body.image),
    rating: Number(body.rating) || 4.5,
    ratingCount: Number(body.ratingCount) || 0,
    badge: String(body.badge || ''),
    size: String(body.size || ''),
    featured: !!body.featured,
    available: body.available !== false,
    order: Number(body.order) || 0
  };
}

/* ---------- public content ---------- */
router.get(
  '/site',
  wrap(async (req, res) => {
    const [site, categories, branches, reviews] = await Promise.all([
      settings(),
      Category.find().sort({ order: 1 }).lean(),
      Branch.find().sort({ order: 1 }).lean(),
      Review.find({ approved: true }).sort({ order: 1 }).lean()
    ]);
    res.json({ settings: site, categories, branches, reviews });
  })
);

router.get(
  '/products',
  wrap(async (req, res) => {
    const query = { available: true };
    if (req.query.category && req.query.category !== 'all') query.category = String(req.query.category);
    if (req.query.featured === 'true') query.featured = true;
    const rows = await Product.find(query).sort({ order: 1 }).lean();
    res.json(rows);
  })
);

router.get(
  '/products/:id',
  wrap(async (req, res) => {
    const product = await Product.findOne({ id: req.params.id }).lean();
    if (!product) return res.status(404).json({ error: 'الصنف غير موجود' });
    res.json(product);
  })
);

router.get('/categories', wrap(async (req, res) => res.json(await Category.find().sort({ order: 1 }).lean())));
router.get('/branches', wrap(async (req, res) => res.json(await Branch.find().sort({ order: 1 }).lean())));
router.get('/reviews', wrap(async (req, res) => res.json(await Review.find({ approved: true }).sort({ order: 1 }).lean())));

/* ---------- auth ---------- */
router.post(
  '/auth/register',
  wrap(async (req, res) => {
    const { name, email, phone, password } = req.body || {};
    if (!name || String(name).trim().length < 3) return res.status(400).json({ error: 'الاسم مطلوب' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || ''))) return res.status(400).json({ error: 'البريد غير صحيح' });
    if (!/^0?5\d{8}$/.test(String(phone || '').replace(/[\s-]/g, ''))) return res.status(400).json({ error: 'رقم الجوال غير صحيح' });
    if (String(password || '').length < 6) return res.status(400).json({ error: 'كلمة المرور 6 أحرف على الأقل' });
    const exists = await User.findOne({ email: String(email).toLowerCase() }).lean();
    if (exists) return res.status(409).json({ error: 'هذا البريد مسجّل من قبل' });
    const user = new User({ name: String(name).trim(), email: String(email).toLowerCase(), phone: String(phone) });
    await user.setPassword(password);
    await user.save();
    res.status(201).json({ token: sign(user), user: user.toPublic() });
  })
);

router.post(
  '/auth/login',
  wrap(async (req, res) => {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').toLowerCase() });
    if (!user) return res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' });
    const ok = await user.comparePassword(password || '');
    if (!ok) return res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' });
    res.json({ token: sign(user), user: user.toPublic() });
  })
);

router.get('/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

/* ---------- orders ---------- */
router.post(
  '/orders',
  wrap(async (req, res) => {
    const body = req.body || {};
    const customer = body.customer || {};
    if (!customer.name || String(customer.name).trim().length < 3) return res.status(400).json({ error: 'الاسم مطلوب' });
    if (!/^0?5\d{8}$/.test(String(customer.phone || '').replace(/[\s-]/g, ''))) return res.status(400).json({ error: 'رقم الجوال غير صحيح' });
    if (!customer.area) return res.status(400).json({ error: 'الحي مطلوب' });
    if (!customer.address || String(customer.address).trim().length < 6) return res.status(400).json({ error: 'العنوان مطلوب' });
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return res.status(400).json({ error: 'السلة فاضية' });

    const site = await settings();
    const ids = items.map((item) => String(item.product));
    const products = await Product.find({ id: { $in: ids } }).lean();
    const lines = items
      .map((item) => {
        const product = products.find((p) => p.id === String(item.product));
        if (!product || product.available === false) return null;
        return { product: product.id, name: product.name, price: product.price, qty: Math.max(1, Math.min(20, Number(item.qty) || 1)) };
      })
      .filter(Boolean);
    if (!lines.length) return res.status(400).json({ error: 'ما في أصناف متوفرة في الطلب' });

    const subtotal = Number(lines.reduce((sum, line) => sum + line.price * line.qty, 0).toFixed(2));
    const minOrder = Number(site.minOrder || 0);
    if (subtotal < minOrder) return res.status(400).json({ error: 'الحد الأدنى للطلب ' + minOrder });

    const freeOver = Number(site.freeDeliveryOver || 0);
    const deliveryFee = freeOver && subtotal >= freeOver ? 0 : Number(site.deliveryFee || 0);
    const total = Number((subtotal + deliveryFee).toFixed(2));
    const now = new Date();
    const stamp = String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');

    const order = await Order.create({
      id: 'order-' + Date.now(),
      orderNumber: 'NR-' + stamp + '-' + Math.floor(1000 + Math.random() * 9000),
      userEmail: req.user ? req.user.email : null,
      customer: {
        name: String(customer.name).trim().slice(0, 80),
        phone: String(customer.phone).trim().slice(0, 30),
        area: String(customer.area).slice(0, 80),
        address: String(customer.address).slice(0, 200),
        notes: String(customer.notes || '').slice(0, 300)
      },
      items: lines,
      subtotal,
      deliveryFee,
      total,
      paymentMethod: body.paymentMethod === 'card' ? 'card' : 'cash',
      branch: String(body.branch || ''),
      status: 'new'
    });

    res.status(201).json({ order: order.toObject() });
  })
);

router.get(
  '/orders/mine',
  requireAuth,
  wrap(async (req, res) => {
    const rows = await Order.find({ userEmail: req.user.email }).sort({ createdAt: -1 }).lean();
    res.json(rows);
  })
);

/* ---------- admin ---------- */
const admin = express.Router();
admin.use(requireAdmin);

admin.get(
  '/stats',
  wrap(async (req, res) => {
    const [orders, newOrders, products, branches, live] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'new' }),
      Product.countDocuments(),
      Branch.countDocuments(),
      Order.find({ status: { $ne: 'cancelled' } }).lean()
    ]);
    const revenue = Number(live.reduce((sum, order) => sum + Number(order.total || 0), 0).toFixed(2));
    res.json({
      orders,
      newOrders,
      revenue,
      products,
      branches,
      avgOrder: live.length ? Number((revenue / live.length).toFixed(2)) : 0
    });
  })
);

admin.get('/orders', wrap(async (req, res) => res.json(await Order.find().sort({ createdAt: -1 }).lean())));

admin.patch(
  '/orders/:id',
  wrap(async (req, res) => {
    const status = String(req.body.status || '');
    if (!['new', 'preparing', 'delivering', 'done', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'حالة غير معروفة' });
    }
    const order = await Order.findOneAndUpdate({ $or: [{ id: req.params.id }, { orderNumber: req.params.id }] }, { status }, { new: true }).lean();
    if (!order) return res.status(404).json({ error: 'الطلب غير موجود' });
    res.json(order);
  })
);

admin.get('/products', wrap(async (req, res) => res.json(await Product.find().sort({ order: 1 }).lean())));

admin.post(
  '/products',
  wrap(async (req, res) => {
    const clean = validateProduct(req.body || {});
    const id = String((req.body && req.body.id) || clean.name).trim().toLowerCase().replace(/\s+/g, '-') || 'item-' + Date.now();
    const exists = await Product.findOne({ id }).lean();
    if (exists) return res.status(409).json({ error: 'في صنف بنفس المعرّف' });
    const product = await Product.create({ id, ...clean });
    res.status(201).json(product.toObject());
  })
);

admin.patch(
  '/products/:id',
  wrap(async (req, res) => {
    const product = await Product.findOne({ id: req.params.id });
    if (!product) return res.status(404).json({ error: 'الصنف غير موجود' });
    const body = { ...product.toObject(), ...(req.body || {}) };
    const clean = validateProduct(body);
    Object.assign(product, clean);
    await product.save();
    res.json(product.toObject());
  })
);

admin.delete(
  '/products/:id',
  wrap(async (req, res) => {
    const result = await Product.deleteOne({ id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: 'الصنف غير موجود' });
    res.json({ ok: true });
  })
);

admin.get('/categories', wrap(async (req, res) => res.json(await Category.find().sort({ order: 1 }).lean())));

admin.post(
  '/categories',
  wrap(async (req, res) => {
    const name = String((req.body || {}).name || '').trim();
    if (name.length < 2) return res.status(400).json({ error: 'اسم القسم مطلوب' });
    const id = String(req.body.id || name).trim().toLowerCase().replace(/\s+/g, '-');
    if (await Category.findOne({ id }).lean()) return res.status(409).json({ error: 'في قسم بنفس الاسم' });
    const category = await Category.create({ id, name, tagline: String(req.body.tagline || ''), order: Number(req.body.order) || 0 });
    res.status(201).json(category.toObject());
  })
);

admin.patch(
  '/categories/:id',
  wrap(async (req, res) => {
    const patch = {};
    if (req.body.name !== undefined) patch.name = String(req.body.name).trim();
    if (req.body.tagline !== undefined) patch.tagline = String(req.body.tagline);
    if (req.body.order !== undefined) patch.order = Number(req.body.order);
    const category = await Category.findOneAndUpdate({ id: req.params.id }, patch, { new: true }).lean();
    if (!category) return res.status(404).json({ error: 'القسم غير موجود' });
    res.json(category);
  })
);

admin.delete(
  '/categories/:id',
  wrap(async (req, res) => {
    const used = await Product.countDocuments({ category: req.params.id });
    if (used) return res.status(409).json({ error: 'في ' + used + ' أصناف في القسم ده' });
    const result = await Category.deleteOne({ id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: 'القسم غير موجود' });
    res.json({ ok: true });
  })
);

admin.get('/branches', wrap(async (req, res) => res.json(await Branch.find().sort({ order: 1 }).lean())));

admin.post(
  '/branches',
  wrap(async (req, res) => {
    const body = req.body || {};
    if (!body.name || !body.address) return res.status(400).json({ error: 'اسم الفرع والعنوان مطلوبين' });
    const id = String(body.id || body.name).trim().toLowerCase().replace(/\s+/g, '-');
    if (await Branch.findOne({ id }).lean()) return res.status(409).json({ error: 'في فرع بنفس المعرّف' });
    const branch = await Branch.create({
      id,
      name: String(body.name).trim(),
      city: String(body.city || 'الرياض'),
      area: String(body.area || ''),
      address: String(body.address),
      phone: String(body.phone || ''),
      hours: String(body.hours || ''),
      image: String(body.image || ''),
      mapUrl: String(body.mapUrl || ''),
      open: body.open !== false,
      order: Number(body.order) || 0
    });
    res.status(201).json(branch.toObject());
  })
);

admin.patch(
  '/branches/:id',
  wrap(async (req, res) => {
    const body = req.body || {};
    const patch = {};
    ['name', 'city', 'area', 'address', 'phone', 'hours', 'image', 'mapUrl'].forEach((key) => {
      if (body[key] !== undefined) patch[key] = String(body[key]);
    });
    if (body.open !== undefined) patch.open = !!body.open;
    if (body.order !== undefined) patch.order = Number(body.order);
    const branch = await Branch.findOneAndUpdate({ id: req.params.id }, patch, { new: true }).lean();
    if (!branch) return res.status(404).json({ error: 'الفرع غير موجود' });
    res.json(branch);
  })
);

admin.delete(
  '/branches/:id',
  wrap(async (req, res) => {
    const result = await Branch.deleteOne({ id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: 'الفرع غير موجود' });
    res.json({ ok: true });
  })
);

admin.patch(
  '/settings',
  wrap(async (req, res) => {
    const current = await settings();
    const next = { ...current, ...(req.body || {}) };
    await Setting.findOneAndUpdate({ key: 'site' }, { key: 'site', data: next }, { upsert: true });
    res.json(next);
  })
);

router.use('/admin', admin);

/* ---------- 404 + errors ---------- */
router.use((req, res) => res.status(404).json({ error: 'مسار غير موجود' }));

router.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error('[narah]', err.message);
  res.status(status).json({ error: err.message || 'حدث خطأ في الخادم' });
});

module.exports = router;
