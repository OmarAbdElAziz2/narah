/* ============================================================
   NARAH — shared UI: header, footer, cards, cart badge, toast
   ============================================================ */

(function () {
  const store = window.NARAH_STORE;

  const esc = (value) =>
    String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function settings() {
    return store.getSettings();
  }

  function money(value) {
    return store.formatMoney(value) + ' ' + settings().currency;
  }

  function stars(rating) {
    const full = Math.round(Number(rating) || 0);
    let out = '';
    for (let i = 1; i <= 5; i += 1) out += i <= full ? '★' : '☆';
    return out;
  }

  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
        day: '2-digit',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(iso));
    } catch (err) {
      return String(iso || '').slice(0, 16).replace('T', ' ');
    }
  }

  const icons = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    fire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3 4 5 5.5 5 9a5 5 0 0 1-10 0c0-1.6.6-2.7 1.5-4"/><path d="M12 20c-1.7 0-3-1.3-3-3 0-1.9 2-3.2 3-5 1 1.8 3 3.1 3 5 0 1.7-1.3 3-3 3Z"/></svg>',
    dough: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M9 10c1.5-1 4.5-1 6 0M8.5 14c2 1.2 5 1.2 7 0"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4 5.7 2 2 0 0 1 6 3.5Z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a1.8 1.8 0 0 1-1.8 1.6H8a1.8 1.8 0 0 1-1.8-1.6Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>'
  };

  /* ---------- header ---------- */
  function renderHeader(active) {
    const s = settings();
    const mount = document.getElementById('siteHeader');
    if (!mount) return;
    const link = (href, label, key) =>
      '<a href="' + href + '"' + (active === key ? ' aria-current="page"' : '') + '>' + esc(label) + '</a>';
    mount.innerHTML =
      '<div class="topline"><div class="wrap">' +
        '<span>توصيل داخل الرياض في ' + esc(s.deliveryMinutes) + ' دقيقة <span class="dot">•</span> <span class="hide-sm">الحد الأدنى للطلب ' + esc(s.minOrder) + ' ' + esc(s.currency) + '</span></span>' +
        '<a href="tel:' + esc(s.phone.replace(/\s/g, '')) + '">اتصل بنا <span class="num">' + esc(s.phoneLocal) + '</span></a>' +
      '</div></div>' +
      '<header class="site-head"><div class="wrap">' +
        '<a class="brand" href="index.html" aria-label="' + esc(s.brandAr) + ' · الصفحة الرئيسية">' +
          '<img class="brand-mark" src="img/brand/narah.svg" alt="" width="34" height="34" />' +
          '<span class="brand-latin">' + esc(s.brand) + '</span>' +
          '<span class="brand-ar">' + esc(s.brandAr) + '</span>' +
        '</a>' +
        '<nav class="site-nav" aria-label="التنقل">' +
          link('menu.html', 'المنيو', 'menu') +
          link('index.html#branches', 'الفروع', 'branches') +
          link('index.html#story', 'قصتنا', 'story') +
          link('index.html#reviews', 'التقييمات', 'reviews') +
          link('index.html#contact', 'تواصل', 'contact') +
        '</nav>' +
        '<div class="head-actions">' +
          '<a class="icon-btn head-menu" href="menu.html">المنيو</a>' +
          '<a class="icon-btn" href="account.html" aria-label="حسابي">حسابي</a>' +
          '<a class="icon-btn" href="cart.html" aria-label="السلة">السلة <span class="cart-count" id="cartCount">0</span></a>' +
          '<a class="btn btn-sm head-order" href="menu.html">اطلب الآن</a>' +
        '</div>' +
      '</div></header>';
    updateCartBadge();
  }

  /* ---------- footer ---------- */
  function renderFooter() {
    const s = settings();
    const branches = store.getBranches();
    const mount = document.getElementById('siteFooter');
    if (!mount) return;
    mount.innerHTML =
      '<footer class="site-foot"><div class="wrap">' +
        '<div class="foot-grid">' +
          '<div class="foot-brand">' +
            '<span class="brand"><img class="brand-mark brand-mark--sm" src="img/brand/narah.svg" alt="" width="24" height="24" /> <span class="brand-latin">' + esc(s.brand) + '</span> <span class="brand-ar">' + esc(s.brandAr) + '</span></span>' +
            '<p>' + esc(s.tagline) + '، ' + esc(s.address) + '. ' + esc(s.openHours) + '.</p>' +
          '</div>' +
          '<div class="foot-col"><h4>الموقع</h4><ul>' +
            '<li><a href="menu.html">المنيو</a></li>' +
            '<li><a href="index.html#branches">الفروع</a></li>' +
            '<li><a href="index.html#story">قصتنا</a></li>' +
            '<li><a href="account.html">حسابي وطلباتي</a></li>' +
            '<li><a href="cart.html">السلة</a></li>' +
          '</ul></div>' +
          '<div class="foot-col"><h4>الفروع</h4><ul>' +
            branches.map((b) => '<li><a href="' + esc(b.mapUrl) + '" target="_blank" rel="noopener">' + esc(b.name) + ' · ' + esc(b.area) + '</a></li>').join('') +
          '</ul></div>' +
          '<div class="foot-col"><h4>تواصل</h4><ul>' +
            '<li><a class="tel" href="tel:' + esc(s.phone.replace(/\s/g, '')) + '">' + esc(s.phoneLocal) + '</a></li>' +
            '<li><a class="tel" href="https://wa.me/' + esc(s.whatsapp.replace(/[^\d]/g, '')) + '" target="_blank" rel="noopener">واتساب ' + esc(s.whatsappLocal) + '</a></li>' +
            '<li><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></li>' +
            '<li><a href="' + esc(s.instagramUrl) + '" target="_blank" rel="noopener">' + esc(s.instagram) + '</a></li>' +
            '<li><a href="admin.html">لوحة المشرف</a></li>' +
          '</ul></div>' +
        '</div>' +
        '<div class="foot-bottom">' +
          '<span>' + esc(s.footerNote) + ' © ' + new Date().getFullYear() + '</span>' +
          '<span class="credit">تصميم وتطوير <a href="https://github.com/OmarAbdElAziz2" target="_blank" rel="noopener">Omar Abdelaziz</a></span>' +
        '</div>' +
      '</div></footer>';
  }

  /* ---------- cart badge + toast ---------- */
  function updateCartBadge() {
    const el = document.getElementById('cartCount');
    if (el) {
      const count = store.cartCount();
      el.textContent = String(count);
      el.style.display = count ? 'inline-flex' : 'none';
    }
    document.dispatchEvent(new CustomEvent('narah:cart'));
  }

  let toastTimer = null;
  function toast(text) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  /* ---------- cards ---------- */
  function productCard(product) {
    const badge = product.badge ? '<span class="badge">' + esc(product.badge) + '</span>' : '';
    const size = product.size ? '<span class="size">' + esc(product.size) + '</span>' : '';
    return (
      '<article class="pcard">' +
        '<div class="shot"><img src="' + esc(product.image) + '" alt="' + esc(product.name) + '" loading="lazy" />' + badge + size + '</div>' +
        '<div class="body">' +
          '<h3>' + esc(product.name) + '</h3>' +
          '<p class="desc">' + esc(product.description) + '</p>' +
          '<div class="rate"><span class="stars">' + stars(product.rating) + '</span><span class="num">' + esc(product.rating) + '</span><span>(' + esc(product.ratingCount) + ' تقييم)</span></div>' +
          '<div class="foot">' +
            '<span class="price"><span class="num">' + esc(store.formatMoney(product.price)) + '</span> <small>' + esc(settings().currency) + '</small></span>' +
            '<button class="add-btn" type="button" data-add="' + esc(product.id) + '">' + icons.bag + ' أضف للسلة</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function branchCard(branch) {
    return (
      '<article class="branch-card">' +
        '<div class="shot"><img src="' + esc(branch.image) + '" alt="' + esc(branch.name) + '" loading="lazy" /></div>' +
        '<div class="body">' +
          '<h3>' + esc(branch.name) + '</h3>' +
          '<p class="addr">' + esc(branch.address) + '</p>' +
          '<div class="row">' +
            '<span class="hours">' + esc(branch.hours) + '</span>' +
            '<span class="branch-open">' + (branch.open === false ? 'مغلق الآن' : 'مفتوح الآن') + '</span>' +
          '</div>' +
          '<div class="row">' +
            '<a class="tel" href="tel:' + esc(String(branch.phone).replace(/\s/g, '')) + '">' + esc(branch.phone) + '</a>' +
            '<a class="section-link" href="' + esc(branch.mapUrl) + '" target="_blank" rel="noopener">الاتجاهات</a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function reviewCard(review) {
    return (
      '<article class="review-card">' +
        '<span class="stars">' + stars(review.rating) + '</span>' +
        '<p>' + esc(review.text) + '</p>' +
        '<div class="who"><b>' + esc(review.name) + '</b><span>' + esc(review.city) + ' · ' + esc(String(review.date || '').slice(0, 10)) + '</span></div>' +
      '</article>'
    );
  }

  function statusPill(status) {
    const label = store.ORDER_STATUS[status] || status;
    return '<span class="status-pill ' + esc(status) + '">' + esc(label) + '</span>';
  }

  /* ---------- add to cart (delegated) ---------- */
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add]');
    if (!button) return;
    event.preventDefault();
    const id = button.getAttribute('data-add');
    try {
      store.addToCart(id, 1);
      const product = store.getProduct(id);
      toast('أضفنا ' + (product ? product.name : 'الصنف') + ' للسلة');
      updateCartBadge();
      const original = button.innerHTML;
      button.classList.add('added');
      button.innerHTML = '✓ في السلة';
      setTimeout(() => {
        button.classList.remove('added');
        button.innerHTML = original;
      }, 1600);
    } catch (err) {
      toast(err.message);
    }
  });

  window.NARAH_UI = {
    esc,
    money,
    stars,
    fmtDate,
    icons,
    settings,
    renderHeader,
    renderFooter,
    updateCartBadge,
    toast,
    productCard,
    branchCard,
    reviewCard,
    statusPill
  };
})();
