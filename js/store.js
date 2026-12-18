/* ============================================================
   NARAH — data layer
   The whole UI talks to this module, never to storage directly.

     window.API_BASE = ''          -> seeded data + localStorage
     window.API_BASE = 'https://…' -> ${API_BASE}/api/narah/…

   Every remote call falls back to the seeded data, so the static
   demo never goes blank because an API is asleep.
   ============================================================ */

(function () {
  const SEED = window.NARAH_SEED;
  const PREFIX = 'narah.v1.';
  const API_PREFIX = '/api/narah';
  const API_BASE =
    typeof window.API_BASE === 'string' && window.API_BASE.trim()
      ? window.API_BASE.trim().replace(/\/$/, '')
      : null;

  /* ---------- storage ---------- */
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (err) {
      /* storage blocked: the session lives in memory only */
    }
  }

  function seedOnce() {
    const keys = ['settings', 'categories', 'products', 'branches', 'reviews', 'orders', 'users', 'cart'];
    keys.forEach((key) => {
      if (localStorage.getItem(PREFIX + key) === null) write(key, SEED[key]);
    });
  }

  /* ---------- remote ---------- */
  async function request(path, options) {
    const opts = options || {};
    const session = currentSession();
    const headers = { 'Content-Type': 'application/json' };
    if (session && session.token && session.token.indexOf('jwt.') === 0) {
      headers.Authorization = 'Bearer ' + session.token.slice(4);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(API_BASE + API_PREFIX + path, { ...opts, headers, signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'HTTP ' + res.status);
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- small helpers ---------- */
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
  const slug = (text) =>
    String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-|-$/g, '') || 'item-' + Date.now();

  async function hash(text) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0;
    for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return 'local-' + h.toString(16);
  }

  /* ---------- auth ---------- */
  function currentSession() {
    return read('session', null);
  }
  function saveSession(user, token) {
    const session = { id: user.id || user._id, email: user.email, name: user.name, phone: user.phone || '', role: user.role, token };
    write('session', session);
    return session;
  }
  function logout() {
    localStorage.removeItem(PREFIX + 'session');
  }

  async function login(email, password) {
    if (API_BASE) {
      try {
        const data = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        return saveSession(data.user, 'jwt.' + data.token);
      } catch (err) {
        /* fall back to the seeded accounts below */
      }
    }
    const user = read('users', []).find((u) => String(u.email).toLowerCase() === String(email).trim().toLowerCase());
    if (!user) throw new Error('البريد أو كلمة المرور غير صحيحة');
    const ok = user.password ? user.password === password : user.passwordHash === (await hash(password));
    if (!ok) throw new Error('البريد أو كلمة المرور غير صحيحة');
    return saveSession(user, 'local-' + user.id);
  }

  async function register(payload) {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim().toLowerCase();
    const phone = String(payload.phone || '').trim();
    const password = String(payload.password || '');
    if (name.length < 3) throw new Error('اكتب اسمك كامل');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('البريد الإلكتروني غير صحيح');
    if (!/^0?5\d{8}$/.test(phone.replace(/[\s-]/g, ''))) throw new Error('رقم الجوال لازم يبدأ بـ 05 ويتكون من ١٠ أرقام');
    if (password.length < 6) throw new Error('كلمة المرور ٦ أحرف على الأقل');
    if (API_BASE) {
      try {
        const data = await request('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, password })
        });
        return saveSession(data.user, 'jwt.' + data.token);
      } catch (err) {
        if (/مسجّل|مسجل|صحيحة|أحرف|جوال/.test(err.message)) throw err;
      }
    }
    const users = read('users', []);
    if (users.some((u) => String(u.email).toLowerCase() === email)) throw new Error('هذا البريد مسجّل من قبل');
    const user = {
      id: 'user-' + Date.now(),
      name,
      email,
      phone,
      passwordHash: await hash(password),
      role: 'customer'
    };
    users.push(user);
    write('users', users);
    return saveSession(user, 'local-' + user.id);
  }

  /* ---------- site content ---------- */
  function getSettings() {
    return read('settings', SEED.settings);
  }

  async function saveSettings(patch) {
    if (API_BASE) {
      try {
        await request('/admin/settings', { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err) {
        /* still save locally */
      }
    }
    const next = { ...getSettings(), ...patch };
    write('settings', next);
    return next;
  }

  function getCategories() {
    return read('categories', SEED.categories).slice().sort(byOrder);
  }

  async function getSite() {
    if (API_BASE) {
      try {
        const data = await request('/site');
        if (data && data.settings) {
          const settings = { ...getSettings(), ...data.settings };
          write('settings', settings);
          if (Array.isArray(data.categories) && data.categories.length) {
            write('categories', data.categories.map((c) => ({ ...c, id: c.slug || c.id })));
          }
          if (Array.isArray(data.branches) && data.branches.length) write('branches', data.branches);
          if (Array.isArray(data.reviews) && data.reviews.length) write('reviews', data.reviews);
        }
      } catch (err) {
        /* seeded fallback */
      }
    }
    return {
      settings: getSettings(),
      categories: getCategories(),
      branches: getBranches(),
      reviews: getReviews(),
      products: getProducts()
    };
  }

  /* ---------- products ---------- */
  function getProducts(filter) {
    const f = filter || {};
    let rows = read('products', SEED.products).slice();
    if (f.includeHidden !== true) rows = rows.filter((p) => p.available !== false);
    if (f.category && f.category !== 'all') rows = rows.filter((p) => p.category === f.category);
    if (f.featured) rows = rows.filter((p) => p.featured);
    return rows.sort(byOrder);
  }

  function getProduct(id) {
    return read('products', SEED.products).find((p) => p.id === id) || null;
  }

  function validateProduct(input) {
    const name = String(input.name || '').trim();
    if (name.length < 2) throw new Error('اسم الصنف مطلوب');
    if (name.length > 60) throw new Error('اسم الصنف طويل — ٦٠ حرف كحد أقصى');
    const price = Number(input.price);
    if (!isFinite(price) || price <= 0) throw new Error('السعر لازم يكون رقم أكبر من صفر');
    if (price > 2000) throw new Error('السعر أكبر من الحد المسموح');
    const category = String(input.category || '');
    if (!getCategories().some((c) => c.id === category)) throw new Error('اختر قسم صحيح');
    const description = String(input.description || '').trim();
    if (description.length > 160) throw new Error('الوصف طويل — ١٦٠ حرف كحد أقصى');
    const image = String(input.image || '').trim();
    if (!image) throw new Error('صورة الصنف مطلوبة');
    return { name, price, category, description, image };
  }

  async function createProduct(input) {
    const clean = validateProduct(input);
    const rows = read('products', SEED.products).slice();
    const id = input.id ? slug(input.id) : slug(clean.name) + '-' + Math.floor(Math.random() * 900 + 100);
    if (rows.some((p) => p.id === id)) throw new Error('في صنف بنفس المعرّف');
    const product = {
      id,
      ...clean,
      rating: Number(input.rating) || 4.5,
      ratingCount: Number(input.ratingCount) || 0,
      size: input.size || '٣٢ سم',
      badge: input.badge || '',
      featured: !!input.featured,
      available: input.available !== false,
      order: Number(input.order) || rows.length + 1
    };
    rows.push(product);
    write('products', rows);
    if (API_BASE) {
      try {
        await request('/admin/products', { method: 'POST', body: JSON.stringify(product) });
      } catch (err) {
        /* local copy already saved */
      }
    }
    return product;
  }

  async function updateProduct(id, patch) {
    const rows = read('products', SEED.products).slice();
    const index = rows.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('الصنف غير موجود');
    const merged = { ...rows[index], ...patch };
    const clean = validateProduct(merged);
    rows[index] = {
      ...merged,
      ...clean,
      rating: Number(merged.rating) || 4.5,
      ratingCount: Number(merged.ratingCount) || 0,
      featured: !!merged.featured,
      available: merged.available !== false
    };
    write('products', rows);
    if (API_BASE) {
      try {
        await request('/admin/products/' + id, { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err) {
        /* local copy already saved */
      }
    }
    return rows[index];
  }

  async function deleteProduct(id) {
    const rows = read('products', SEED.products).filter((p) => p.id !== id);
    write('products', rows);
    const cart = getCart().filter((line) => line.product !== id);
    write('cart', cart);
    if (API_BASE) {
      try {
        await request('/admin/products/' + id, { method: 'DELETE' });
      } catch (err) {
        /* local copy already removed */
      }
    }
    return { ok: true };
  }

  /* ---------- categories ---------- */
  function getBranches() {
    return read('branches', SEED.branches).slice().sort(byOrder);
  }

  function getReviews() {
    return read('reviews', SEED.reviews)
      .filter((r) => r.approved !== false)
      .slice()
      .sort(byOrder);
  }

  async function createCategory(input) {
    const name = String(input.name || '').trim();
    if (name.length < 2) throw new Error('اسم القسم مطلوب');
    const rows = read('categories', SEED.categories).slice();
    const id = input.id ? slug(input.id) : slug(name);
    if (rows.some((c) => c.id === id)) throw new Error('في قسم بنفس الاسم');
    const category = {
      id,
      name,
      tagline: String(input.tagline || '').trim().slice(0, 60),
      order: Number(input.order) || rows.length + 1
    };
    rows.push(category);
    write('categories', rows);
    if (API_BASE) {
      try {
        await request('/admin/categories', { method: 'POST', body: JSON.stringify(category) });
      } catch (err) {
        /* local copy already saved */
      }
    }
    return category;
  }

  async function updateCategory(id, patch) {
    const rows = read('categories', SEED.categories).slice();
    const index = rows.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('القسم غير موجود');
    const name = String(patch.name !== undefined ? patch.name : rows[index].name).trim();
    if (name.length < 2) throw new Error('اسم القسم مطلوب');
    rows[index] = { ...rows[index], ...patch, name };
    write('categories', rows);
    if (API_BASE) {
      try {
        await request('/admin/categories/' + id, { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err) {
        /* local copy already saved */
      }
    }
    return rows[index];
  }

  async function deleteCategory(id) {
    const used = read('products', SEED.products).filter((p) => p.category === id).length;
    if (used > 0) throw new Error('في ' + used + ' أصناف في القسم ده — انقلها الأول');
    const rows = read('categories', SEED.categories).filter((c) => c.id !== id);
    write('categories', rows);
    if (API_BASE) {
      try {
        await request('/admin/categories/' + id, { method: 'DELETE' });
      } catch (err) {
        /* local copy already removed */
      }
    }
    return { ok: true };
  }

  /* ---------- branches ---------- */
  function validateBranch(input) {
    const name = String(input.name || '').trim();
    if (name.length < 2) throw new Error('اسم الفرع مطلوب');
    const address = String(input.address || '').trim();
    if (address.length < 5) throw new Error('عنوان الفرع مطلوب');
    const phone = String(input.phone || '').trim();
    if (!/^0\d{2}\s?\d{3}\s?\d{4}$/.test(phone)) throw new Error('رقم الفرع لازم يكون ١٠ أرقام مثل 011 488 2210');
    return { name, address, phone, hours: String(input.hours || '').trim() };
  }

  async function createBranch(input) {
    const clean = validateBranch(input);
    const rows = read('branches', SEED.branches).slice();
    const branch = {
      id: input.id ? slug(input.id) : slug(clean.name) + '-' + Math.floor(Math.random() * 900 + 100),
      ...clean,
      city: input.city || 'الرياض',
      area: String(input.area || '').trim(),
      image: input.image || 'img/branch-olaya.jpg',
      mapUrl: input.mapUrl || 'https://maps.google.com/?q=' + encodeURIComponent('NARAH ' + clean.name),
      open: input.open !== false,
      order: Number(input.order) || rows.length + 1
    };
    rows.push(branch);
    write('branches', rows);
    if (API_BASE) {
      try {
        await request('/admin/branches', { method: 'POST', body: JSON.stringify(branch) });
      } catch (err) {
        /* local copy already saved */
      }
    }
    return branch;
  }

  async function updateBranch(id, patch) {
    const rows = read('branches', SEED.branches).slice();
    const index = rows.findIndex((b) => b.id === id);
    if (index === -1) throw new Error('الفرع غير موجود');
    const merged = { ...rows[index], ...patch };
    const clean = validateBranch(merged);
    rows[index] = { ...merged, ...clean, open: merged.open !== false };
    write('branches', rows);
    if (API_BASE) {
      try {
        await request('/admin/branches/' + id, { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err) {
        /* local copy already saved */
      }
    }
    return rows[index];
  }

  async function deleteBranch(id) {
    const rows = read('branches', SEED.branches).filter((b) => b.id !== id);
    write('branches', rows);
    if (API_BASE) {
      try {
        await request('/admin/branches/' + id, { method: 'DELETE' });
      } catch (err) {
        /* local copy already removed */
      }
    }
    return { ok: true };
  }

  /* ---------- cart ---------- */
  function getCart() {
    return read('cart', []);
  }
  function saveCart(lines) {
    write('cart', lines);
    return lines;
  }

  function addToCart(productId, qty) {
    const product = getProduct(productId);
    if (!product || product.available === false) throw new Error('الصنف غير متوفر حالياً');
    const lines = getCart().slice();
    const line = lines.find((l) => l.product === productId);
    const amount = Math.max(1, Math.min(20, Number(qty) || 1));
    if (line) line.qty = Math.min(20, line.qty + amount);
    else lines.push({ product: productId, qty: amount });
    return saveCart(lines);
  }

  function setQty(productId, qty) {
    const amount = Math.max(0, Math.min(20, Number(qty) || 0));
    let lines = getCart().slice();
    if (amount === 0) lines = lines.filter((l) => l.product !== productId);
    else {
      const line = lines.find((l) => l.product === productId);
      if (line) line.qty = amount;
    }
    return saveCart(lines);
  }

  function removeFromCart(productId) {
    return saveCart(getCart().filter((l) => l.product !== productId));
  }

  function clearCart() {
    return saveCart([]);
  }

  function cartCount() {
    return getCart().reduce((sum, l) => sum + l.qty, 0);
  }

  function cartLines() {
    return getCart()
      .map((line) => {
        const product = getProduct(line.product);
        if (!product) return null;
        return { ...line, product: product.id, name: product.name, price: product.price, image: product.image };
      })
      .filter(Boolean);
  }

  function cartTotals() {
    const settings = getSettings();
    const lines = cartLines();
    const subtotal = Number(lines.reduce((sum, l) => sum + l.price * l.qty, 0).toFixed(2));
    const deliveryFee = subtotal >= settings.freeDeliveryOver || subtotal === 0 ? 0 : Number(settings.deliveryFee);
    const total = Number((subtotal + deliveryFee).toFixed(2));
    return {
      lines,
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      subtotal,
      deliveryFee,
      total,
      minOrder: settings.minOrder,
      freeDeliveryOver: settings.freeDeliveryOver,
      belowMin: subtotal < settings.minOrder
    };
  }

  /* ---------- orders ---------- */
  function orderNumber() {
    const d = new Date();
    const stamp = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    return 'NR-' + stamp + '-' + Math.floor(1000 + Math.random() * 9000);
  }

  function validateCustomer(customer) {
    const c = customer || {};
    const name = String(c.name || '').trim();
    if (name.length < 3) throw new Error('اكتب اسمك كامل');
    const phone = String(c.phone || '').replace(/[\s-]/g, '');
    if (!/^0?5\d{8}$/.test(phone)) throw new Error('رقم الجوال لازم يبدأ بـ 05 ويتكون من ١٠ أرقام');
    const area = String(c.area || '').trim();
    if (area.length < 2) throw new Error('اختر الحي');
    const address = String(c.address || '').trim();
    if (address.length < 6) throw new Error('اكتب عنوان التوصيل بالتفصيل');
    return { name, phone, area, address, notes: String(c.notes || '').trim().slice(0, 300) };
  }

  async function placeOrder(payload) {
    const customer = validateCustomer(payload.customer);
    const lines = cartLines();
    if (!lines.length) throw new Error('السلة فاضية');
    const settings = getSettings();
    const subtotal = Number(lines.reduce((sum, l) => sum + l.price * l.qty, 0).toFixed(2));
    if (subtotal < settings.minOrder) throw new Error('الحد الأدنى للطلب ' + settings.minOrder + ' ' + settings.currency);
    const deliveryFee = subtotal >= settings.freeDeliveryOver ? 0 : Number(settings.deliveryFee);
    const session = currentSession();
    const order = {
      id: 'order-' + Date.now(),
      orderNumber: orderNumber(),
      userEmail: session ? session.email : null,
      customer,
      items: lines.map((l) => ({ product: l.product, name: l.name, price: l.price, qty: l.qty })),
      subtotal,
      deliveryFee,
      total: Number((subtotal + deliveryFee).toFixed(2)),
      paymentMethod: payload.paymentMethod === 'card' ? 'card' : 'cash',
      branch: payload.branch || '',
      status: 'new',
      createdAt: new Date().toISOString()
    };

    if (API_BASE) {
      try {
        const data = await request('/orders', { method: 'POST', body: JSON.stringify(order) });
        if (data && data.order) {
          const saved = { ...order, orderNumber: data.order.orderNumber || order.orderNumber, total: data.order.total || order.total };
          const orders = read('orders', []);
          orders.unshift(saved);
          write('orders', orders);
          clearCart();
          return saved;
        }
      } catch (err) {
        /* fall through to the local write */
      }
    }
    const orders = read('orders', []);
    orders.unshift(order);
    write('orders', orders);
    clearCart();
    return order;
  }

  function getMyOrders() {
    const session = currentSession();
    if (!session) return [];
    return read('orders', [])
      .filter((o) => o.userEmail && o.userEmail === session.email)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  /* ---------- admin ---------- */
  const ORDER_STATUS = {
    new: 'جديد',
    preparing: 'قيد التحضير',
    delivering: 'في الطريق',
    done: 'تم التسليم',
    cancelled: 'ملغي'
  };

  async function adminStats() {
    if (API_BASE) {
      try {
        const data = await request('/admin/stats');
        if (data && typeof data.orders === 'number') return data;
      } catch (err) {
        /* local numbers below */
      }
    }
    const orders = read('orders', []);
    const live = orders.filter((o) => o.status !== 'cancelled');
    return {
      orders: orders.length,
      newOrders: orders.filter((o) => o.status === 'new').length,
      revenue: Number(live.reduce((sum, o) => sum + Number(o.total || 0), 0).toFixed(2)),
      products: read('products', SEED.products).length,
      branches: read('branches', SEED.branches).length,
      avgOrder: live.length ? Number((live.reduce((s, o) => s + Number(o.total || 0), 0) / live.length).toFixed(2)) : 0
    };
  }

  async function adminOrders() {
    if (API_BASE) {
      try {
        const rows = await request('/admin/orders');
        if (Array.isArray(rows)) return rows.map((r) => ({ ...r, id: r.id || r._id }));
      } catch (err) {
        /* local orders below */
      }
    }
    return read('orders', []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async function adminUpdateOrder(id, status) {
    if (!ORDER_STATUS[status]) throw new Error('حالة غير معروفة');
    const orders = read('orders', []);
    const order = orders.find((o) => o.id === id || o.orderNumber === id);
    if (!order) throw new Error('الطلب غير موجود');
    order.status = status;
    order.updatedAt = new Date().toISOString();
    write('orders', orders);
    if (API_BASE) {
      try {
        await request('/admin/orders/' + (order.id || id), { method: 'PATCH', body: JSON.stringify({ status }) });
      } catch (err) {
        /* local copy already saved */
      }
    }
    return order;
  }

  function resetDemoData() {
    ['settings', 'categories', 'products', 'branches', 'reviews', 'orders', 'users', 'cart', 'session'].forEach((key) =>
      localStorage.removeItem(PREFIX + key)
    );
    seedOnce();
  }

  function formatMoney(value) {
    const number = Number(value) || 0;
    return Number.isInteger(number) ? String(number) : number.toFixed(2);
  }

  seedOnce();

  window.NARAH_STORE = {
    mode: API_BASE ? 'api' : 'static',
    apiBase: API_BASE,
    ORDER_STATUS,
    getSettings,
    saveSettings,
    getSite,
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    getBranches,
    createBranch,
    updateBranch,
    deleteBranch,
    getReviews,
    getCart,
    addToCart,
    setQty,
    removeFromCart,
    clearCart,
    cartCount,
    cartLines,
    cartTotals,
    placeOrder,
    getMyOrders,
    login,
    register,
    logout,
    currentSession,
    adminStats,
    adminOrders,
    adminUpdateOrder,
    resetDemoData,
    formatMoney
  };
})();
