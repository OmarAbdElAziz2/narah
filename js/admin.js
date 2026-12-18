/* ============================================================
   NARAH — admin dashboard
   Orders + full CRUD for menu items, categories, branches and the
   site settings. Same store the site reads, so edits show up on the
   site immediately.
   ============================================================ */

(function () {
  const store = window.NARAH_STORE;
  const $ = (sel) => document.querySelector(sel);
  const esc = (value) =>
    String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (value) => store.formatMoney(value) + ' ' + store.getSettings().currency;
  const STATUS = store.ORDER_STATUS;

  const IMAGES = [
    'img/p-margherita.jpg', 'img/p-pepperoni.jpg', 'img/p-quattro.jpg', 'img/p-truffle.jpg',
    'img/p-spicy.jpg', 'img/p-veggie.jpg', 'img/p-burrata.jpg', 'img/p-chicken.jpg',
    'img/p-smoked.jpg', 'img/p-board.jpg', 'img/p-tomato.jpg', 'img/s-dips.jpg',
    'img/s-pasta.jpg', 'img/s-salad.jpg', 'img/d-lemonade.jpg', 'img/d-tiramisu.jpg',
    'img/d-caramel.jpg', 'img/dough-bread.jpg', 'img/branch-olaya.jpg', 'img/branch-narjis.jpg',
    'img/branch-rawda.jpg', 'img/story-oven.jpg', 'img/story-dough.jpg', 'img/delivery.jpg'
  ];

  let toastTimer = null;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
      }).format(new Date(iso));
    } catch (err) {
      return String(iso || '').slice(0, 16).replace('T', ' ');
    }
  }

  /* ---------- auth ---------- */
  function isAdmin() {
    const session = store.currentSession();
    return !!session && session.role === 'admin';
  }

  function showLogin() {
    $('#loginView').hidden = false;
    $('#dashView').hidden = true;
    $('#logoutBtn').hidden = true;
  }

  async function showDashboard() {
    $('#loginView').hidden = true;
    $('#dashView').hidden = false;
    $('#logoutBtn').hidden = false;
    await refreshAll();
  }

  $('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = $('#loginError');
    error.hidden = true;
    try {
      const session = await store.login($('#adminEmail').value, $('#adminPassword').value);
      if (!session || session.role !== 'admin') throw new Error('الحساب ده مش حساب مشرف');
      await showDashboard();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  $('#logoutBtn').addEventListener('click', () => {
    store.logout();
    showLogin();
  });

  /* ---------- tabs ---------- */
  function setTab(name) {
    document.querySelectorAll('#tabs .tab').forEach((tab) => {
      tab.setAttribute('aria-selected', tab.getAttribute('data-tab') === name ? 'true' : 'false');
    });
    ['overview', 'orders', 'menu', 'categories', 'branches', 'settings'].forEach((panel) => {
      $('#panel-' + panel).hidden = panel !== name;
    });
  }
  $('#tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-tab]');
    if (tab) setTab(tab.getAttribute('data-tab'));
  });

  /* ---------- overview ---------- */
  async function renderStats() {
    const stats = await store.adminStats();
    const cards = [
      { label: 'إجمالي الطلبات', value: stats.orders },
      { label: 'طلبات جديدة', value: stats.newOrders, accent: true },
      { label: 'المبيعات', value: money(stats.revenue) },
      { label: 'متوسط الطلب', value: money(stats.avgOrder || 0) },
      { label: 'أصناف المنيو', value: stats.products }
    ];
    $('#stats').innerHTML = cards
      .map((c) => '<div class="stat ' + (c.accent ? 'accent' : '') + '"><b class="num">' + esc(String(c.value)) + '</b><span>' + esc(c.label) + '</span></div>')
      .join('');
  }

  function orderRows(orders, compact) {
    return orders
      .map(
        (o) =>
          '<tr>' +
            '<td class="nowrap"><b class="num">' + esc(o.orderNumber) + '</b></td>' +
            '<td>' + esc(o.customer.name) + '<div class="muted" dir="ltr">' + esc(o.customer.phone) + '</div></td>' +
            (compact ? '' : '<td>' + esc(o.customer.area) + '<div class="muted">' + esc(o.customer.address) + '</div></td>') +
            '<td>' + o.items.map((i) => esc(i.name) + ' ×<span class="num">' + i.qty + '</span>').join('<br />') + '</td>' +
            '<td class="money">' + esc(money(o.total)) + '</td>' +
            (compact ? '' : '<td>' + (o.paymentMethod === 'card' ? 'بطاقة' : 'كاش') + '</td>') +
            '<td>' +
              '<select class="status-select" data-order="' + esc(o.id) + '">' +
                Object.keys(STATUS).map((s) => '<option value="' + s + '"' + (s === o.status ? ' selected' : '') + '>' + esc(STATUS[s]) + '</option>').join('') +
              '</select>' +
            '</td>' +
            '<td class="muted nowrap">' + esc(fmtDate(o.createdAt)) + '</td>' +
          '</tr>'
      )
      .join('');
  }

  async function renderOrders() {
    const orders = await store.adminOrders();
    $('#tabOrdersCount').textContent = String(orders.filter((o) => o.status === 'new').length || '');
    $('#latestTable').innerHTML =
      '<thead><tr><th>رقم الطلب</th><th>العميل</th><th>الأصناف</th><th>الإجمالي</th><th>الحالة</th><th>الوقت</th></tr></thead>' +
      '<tbody>' + (orders.length ? orderRows(orders.slice(0, 5), true) : '<tr><td class="empty" colspan="6">ما في طلبات لسه.</td></tr>') + '</tbody>';

    const filter = $('#orderFilter').value;
    const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
    $('#ordersTable').innerHTML =
      '<thead><tr><th>رقم الطلب</th><th>العميل</th><th>الحي والعنوان</th><th>الأصناف</th><th>الإجمالي</th><th>الدفع</th><th>الحالة</th><th>الوقت</th></tr></thead>' +
      '<tbody>' + (filtered.length ? orderRows(filtered, false) : '<tr><td class="empty" colspan="8">ما في طلبات في الحالة دي.</td></tr>') + '</tbody>';
  }

  document.addEventListener('change', async (event) => {
    const select = event.target.closest('.status-select');
    if (!select) return;
    try {
      await store.adminUpdateOrder(select.getAttribute('data-order'), select.value);
      toast('اتحدّثت حالة الطلب');
      await renderOrders();
      await renderStats();
    } catch (err) {
      toast(err.message);
    }
  });

  $('#orderFilter').addEventListener('change', renderOrders);

  /* ---------- modal ---------- */
  let modalSubmit = null;

  function fieldHtml(field) {
    const value = field.value == null ? '' : field.value;
    const full = field.full || field.type === 'textarea' ? ' full' : '';
    if (field.type === 'checkbox') {
      return '<label class="check-line"><input type="checkbox" name="' + esc(field.name) + '"' + (field.value ? ' checked' : '') + ' /> ' + esc(field.label) + '</label>';
    }
    let control = '';
    if (field.type === 'select') {
      control =
        '<select name="' + esc(field.name) + '">' +
        (field.options || []).map((opt) => '<option value="' + esc(opt.value) + '"' + (String(opt.value) === String(value) ? ' selected' : '') + '>' + esc(opt.label) + '</option>').join('') +
        '</select>';
    } else if (field.type === 'textarea') {
      control = '<textarea name="' + esc(field.name) + '" placeholder="' + esc(field.placeholder || '') + '">' + esc(value) + '</textarea>';
    } else {
      const list = field.list ? ' list="' + esc(field.list) + '"' : '';
      control =
        '<input type="' + esc(field.type || 'text') + '" name="' + esc(field.name) + '" value="' + esc(value) + '"' +
        (field.step ? ' step="' + esc(field.step) + '"' : '') +
        (field.min != null ? ' min="' + esc(field.min) + '"' : '') +
        (field.placeholder ? ' placeholder="' + esc(field.placeholder) + '"' : '') +
        (field.ltr ? ' dir="ltr"' : '') +
        list + ' />';
    }
    return '<div class="field' + full + '"><label>' + esc(field.label) + '</label>' + control + (field.help ? '<span class="help">' + esc(field.help) + '</span>' : '') + '</div>';
  }

  function openModal(options) {
    $('#modalTitle').textContent = options.title;
    $('#modalError').hidden = true;
    const form = $('#modalForm');
    form.innerHTML =
      options.fields.map(fieldHtml).join('') +
      '<datalist id="imgList">' + IMAGES.map((img) => '<option value="' + esc(img) + '"></option>').join('') + '</datalist>';
    modalSubmit = options.onSubmit;
    $('#overlay').hidden = false;
    const first = form.querySelector('input, select, textarea');
    if (first) first.focus();
  }

  function closeModal() {
    $('#overlay').hidden = true;
    modalSubmit = null;
    $('#modalForm').innerHTML = '';
  }

  $('#modalClose').addEventListener('click', closeModal);
  $('#modalCancel').addEventListener('click', closeModal);
  $('#overlay').addEventListener('click', (event) => {
    if (event.target.id === 'overlay') closeModal();
  });

  $('#modalForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!modalSubmit) return;
    const values = {};
    $('#modalForm').querySelectorAll('[name]').forEach((input) => {
      values[input.name] = input.type === 'checkbox' ? input.checked : input.value;
    });
    const error = $('#modalError');
    error.hidden = true;
    try {
      await modalSubmit(values);
      closeModal();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  /* ---------- confirm ---------- */
  function confirmDelete(text) {
    return new Promise((resolve) => {
      $('#confirmText').textContent = text;
      $('#confirmOverlay').hidden = false;
      const done = (answer) => {
        $('#confirmOverlay').hidden = true;
        $('#confirmYes').removeEventListener('click', yes);
        $('#confirmNo').removeEventListener('click', no);
        resolve(answer);
      };
      const yes = () => done(true);
      const no = () => done(false);
      $('#confirmYes').addEventListener('click', yes);
      $('#confirmNo').addEventListener('click', no);
    });
  }

  /* ---------- products ---------- */
  let menuQuery = '';

  function productFields(product) {
    const categories = store.getCategories().map((c) => ({ value: c.id, label: c.name }));
    return [
      { name: 'name', label: 'اسم الصنف', value: product.name, placeholder: 'مارغريتا الحطب' },
      { name: 'category', label: 'القسم', type: 'select', options: categories, value: product.category },
      { name: 'price', label: 'السعر (' + store.getSettings().currency + ')', type: 'number', step: '1', min: '1', value: product.price },
      { name: 'size', label: 'الحجم', value: product.size || '32 سم' },
      { name: 'description', label: 'الوصف', type: 'textarea', value: product.description, placeholder: 'طماطم سان مارزانو، موزاريلا، ريحان' },
      { name: 'image', label: 'الصورة', value: product.image, list: 'imgList', help: 'مسار من مجلد img أو أي رابط صورة' },
      { name: 'badge', label: 'شارة (اختياري)', value: product.badge || '', placeholder: 'الأكثر طلباً' },
      { name: 'rating', label: 'التقييم', type: 'number', step: '0.1', min: '0', value: product.rating || 4.5 },
      { name: 'ratingCount', label: 'عدد التقييمات', type: 'number', min: '0', value: product.ratingCount || 0 },
      { name: 'order', label: 'الترتيب', type: 'number', min: '0', value: product.order || 0 },
      { name: 'featured', label: 'يظهر في «الأكثر طلباً»', type: 'checkbox', value: !!product.featured },
      { name: 'available', label: 'متوفر للطلب', type: 'checkbox', value: product.available !== false }
    ];
  }

  async function renderProducts() {
    const rows = store.getProducts({ includeHidden: true });
    const categories = store.getCategories();
    const catName = (id) => (categories.find((c) => c.id === id) || {}).name || id;
    const filtered = menuQuery ? rows.filter((p) => p.name.indexOf(menuQuery) !== -1) : rows;
    $('#productsTable').innerHTML =
      '<thead><tr><th>الصورة</th><th>الصنف</th><th>القسم</th><th>السعر</th><th>التقييم</th><th>الحالة</th><th>إجراءات</th></tr></thead>' +
      '<tbody>' +
      (filtered.length
        ? filtered
            .map(
              (p) =>
                '<tr>' +
                  '<td><img class="thumb" src="' + esc(p.image) + '" alt="" /></td>' +
                  '<td><b>' + esc(p.name) + '</b><div class="muted">' + esc(p.size || '') + (p.featured ? ' · الأكثر طلباً' : '') + '</div></td>' +
                  '<td>' + esc(catName(p.category)) + '</td>' +
                  '<td class="money">' + esc(money(p.price)) + '</td>' +
                  '<td class="num">' + esc(p.rating) + ' <span class="muted">(' + esc(p.ratingCount) + ')</span></td>' +
                  '<td>' + (p.available === false ? '<span class="muted">موقوف</span>' : 'متوفر') + '</td>' +
                  '<td class="nowrap">' +
                    '<button class="row-btn" type="button" data-edit-product="' + esc(p.id) + '">تعديل</button> ' +
                    '<button class="row-btn" type="button" data-toggle-product="' + esc(p.id) + '">' + (p.available === false ? 'تشغيل' : 'إيقاف') + '</button> ' +
                    '<button class="row-btn del" type="button" data-del-product="' + esc(p.id) + '">حذف</button>' +
                  '</td>' +
                '</tr>'
            )
            .join('')
        : '<tr><td class="empty" colspan="7">ما في أصناف مطابقة.</td></tr>') +
      '</tbody>';
  }

  $('#menuSearch').addEventListener('input', (event) => {
    menuQuery = event.target.value.trim();
    renderProducts();
  });

  $('#newProductBtn').addEventListener('click', () => {
    openModal({
      title: 'صنف جديد',
      fields: productFields({ category: (store.getCategories()[0] || {}).id, rating: 4.5, ratingCount: 0, available: true }),
      onSubmit: async (values) => {
        await store.createProduct(values);
        await renderProducts();
        await renderStats();
        toast('اتضاف الصنف للمنيو');
      }
    });
  });

  document.addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-edit-product]');
    const del = event.target.closest('[data-del-product]');
    const toggle = event.target.closest('[data-toggle-product]');
    if (edit) {
      const product = store.getProduct(edit.getAttribute('data-edit-product'));
      if (!product) return;
      openModal({
        title: 'تعديل: ' + product.name,
        fields: productFields(product),
        onSubmit: async (values) => {
          await store.updateProduct(product.id, values);
          await renderProducts();
          toast('اتحدّث الصنف');
        }
      });
    } else if (del) {
      const id = del.getAttribute('data-del-product');
      const product = store.getProduct(id);
      if (!product) return;
      const ok = await confirmDelete('هتحذف «' + product.name + '» من المنيو نهائياً. الإجراء ما ينرجعش.');
      if (!ok) return;
      await store.deleteProduct(id);
      await renderProducts();
      await renderStats();
      toast('اتحذف الصنف');
    } else if (toggle) {
      const id = toggle.getAttribute('data-toggle-product');
      const product = store.getProduct(id);
      if (!product) return;
      await store.updateProduct(id, { available: product.available === false });
      await renderProducts();
      toast(product.available === false ? 'الصنف رجع متوفر' : 'الصنف اتوقف');
    }
  });

  /* ---------- categories ---------- */
  async function renderCategories() {
    const categories = store.getCategories();
    const products = store.getProducts({ includeHidden: true });
    $('#categoriesTable').innerHTML =
      '<thead><tr><th>القسم</th><th>الوصف</th><th>عدد الأصناف</th><th>الترتيب</th><th>إجراءات</th></tr></thead>' +
      '<tbody>' +
      categories
        .map((category) => {
          const count = products.filter((p) => p.category === category.id).length;
          return (
            '<tr>' +
              '<td><b>' + esc(category.name) + '</b><div class="muted" dir="ltr">' + esc(category.id) + '</div></td>' +
              '<td class="muted">' + esc(category.tagline || '·') + '</td>' +
              '<td class="num">' + count + '</td>' +
              '<td class="num">' + esc(category.order) + '</td>' +
              '<td class="nowrap">' +
                '<button class="row-btn" type="button" data-edit-cat="' + esc(category.id) + '">تعديل</button> ' +
                '<button class="row-btn del" type="button" data-del-cat="' + esc(category.id) + '">حذف</button>' +
              '</td>' +
            '</tr>'
          );
        })
        .join('') +
      '</tbody>';
  }

  $('#newCategoryBtn').addEventListener('click', () => {
    openModal({
      title: 'قسم جديد',
      fields: [
        { name: 'name', label: 'اسم القسم', placeholder: 'بيتزا الحطب' },
        { name: 'tagline', label: 'وصف قصير', placeholder: 'القلب بتاع الحكاية' },
        { name: 'order', label: 'الترتيب', type: 'number', min: '0', value: store.getCategories().length + 1 }
      ],
      onSubmit: async (values) => {
        await store.createCategory(values);
        await renderCategories();
        toast('اتضاف القسم');
      }
    });
  });

  document.addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-edit-cat]');
    const del = event.target.closest('[data-del-cat]');
    if (edit) {
      const category = store.getCategories().find((c) => c.id === edit.getAttribute('data-edit-cat'));
      if (!category) return;
      openModal({
        title: 'تعديل: ' + category.name,
        fields: [
          { name: 'name', label: 'اسم القسم', value: category.name },
          { name: 'tagline', label: 'وصف قصير', value: category.tagline || '' },
          { name: 'order', label: 'الترتيب', type: 'number', min: '0', value: category.order }
        ],
        onSubmit: async (values) => {
          await store.updateCategory(category.id, values);
          await renderCategories();
          toast('اتحدّث القسم');
        }
      });
    } else if (del) {
      const id = del.getAttribute('data-del-cat');
      const category = store.getCategories().find((c) => c.id === id);
      if (!category) return;
      const ok = await confirmDelete('هتحذف قسم «' + category.name + '». لازم ما يكون فيه أصناف داخله.');
      if (!ok) return;
      try {
        await store.deleteCategory(id);
        await renderCategories();
        toast('اتحذف القسم');
      } catch (err) {
        toast(err.message);
      }
    }
  });

  /* ---------- branches ---------- */
  async function renderBranches() {
    const branches = store.getBranches();
    $('#branchesTable').innerHTML =
      '<thead><tr><th>الفرع</th><th>العنوان</th><th>الجوال</th><th>ساعات العمل</th><th>الحالة</th><th>إجراءات</th></tr></thead>' +
      '<tbody>' +
      branches
        .map(
          (branch) =>
            '<tr>' +
              '<td><b>' + esc(branch.name) + '</b><div class="muted">' + esc(branch.area) + '</div></td>' +
              '<td class="muted">' + esc(branch.address) + '</td>' +
              '<td class="num" dir="ltr">' + esc(branch.phone) + '</td>' +
              '<td class="muted">' + esc(branch.hours) + '</td>' +
              '<td>' + (branch.open === false ? 'مغلق' : 'مفتوح') + '</td>' +
              '<td class="nowrap">' +
                '<button class="row-btn" type="button" data-edit-branch="' + esc(branch.id) + '">تعديل</button> ' +
                '<button class="row-btn del" type="button" data-del-branch="' + esc(branch.id) + '">حذف</button>' +
              '</td>' +
            '</tr>'
        )
        .join('') +
      '</tbody>';
  }

  function branchFields(branch) {
    return [
      { name: 'name', label: 'اسم الفرع', value: branch.name, placeholder: 'فرع العليا' },
      { name: 'area', label: 'الحي', value: branch.area, placeholder: 'العليا' },
      { name: 'address', label: 'العنوان', value: branch.address, full: true, placeholder: 'طريق الملك فهد، مقابل برج المملكة' },
      { name: 'phone', ltr: true, label: 'جوال الفرع', value: branch.phone, placeholder: '011 488 2210' },
      { name: 'hours', label: 'ساعات العمل', value: branch.hours, placeholder: '12:00 ظهراً – 2:00 صباحاً' },
      { name: 'image', label: 'صورة الفرع', value: branch.image, list: 'imgList' },
      { name: 'mapUrl', ltr: true, label: 'رابط الخريطة', value: branch.mapUrl, full: true },
      { name: 'open', label: 'الفرع مفتوح', type: 'checkbox', value: branch.open !== false }
    ];
  }

  $('#newBranchBtn').addEventListener('click', () => {
    openModal({
      title: 'فرع جديد',
      fields: branchFields({ image: 'img/branch-olaya.jpg', open: true }),
      onSubmit: async (values) => {
        await store.createBranch(values);
        await renderBranches();
        toast('اتضاف الفرع');
      }
    });
  });

  document.addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-edit-branch]');
    const del = event.target.closest('[data-del-branch]');
    if (edit) {
      const branch = store.getBranches().find((b) => b.id === edit.getAttribute('data-edit-branch'));
      if (!branch) return;
      openModal({
        title: 'تعديل: ' + branch.name,
        fields: branchFields(branch),
        onSubmit: async (values) => {
          await store.updateBranch(branch.id, values);
          await renderBranches();
          toast('اتحدّث الفرع');
        }
      });
    } else if (del) {
      const id = del.getAttribute('data-del-branch');
      const branch = store.getBranches().find((b) => b.id === id);
      if (!branch) return;
      const ok = await confirmDelete('هتحذف «' + branch.name + '» من الموقع نهائياً.');
      if (!ok) return;
      await store.deleteBranch(id);
      await renderBranches();
      toast('اتحذف الفرع');
    }
  });

  /* ---------- settings ---------- */
  function settingsFields(settings) {
    return [
      { name: 'brand', label: 'الاسم بالإنجليزي', value: settings.brand },
      { name: 'brandAr', label: 'الاسم بالعربي', value: settings.brandAr },
      { name: 'tagline', label: 'الشعار', value: settings.tagline, full: true },
      { name: 'phone', ltr: true, label: 'جوال المطعم', value: settings.phone },
      { name: 'phoneLocal', ltr: true, label: 'الرقم المحلي', value: settings.phoneLocal },
      { name: 'whatsapp', ltr: true, label: 'واتساب', value: settings.whatsapp },
      { name: 'whatsappLocal', ltr: true, label: 'واتساب المحلي', value: settings.whatsappLocal },
      { name: 'email', ltr: true, label: 'البريد الإلكتروني', value: settings.email },
      { name: 'instagram', ltr: true, label: 'انستقرام', value: settings.instagram },
      { name: 'address', label: 'العنوان', value: settings.address, full: true },
      { name: 'openHours', label: 'ساعات العمل', value: settings.openHours, full: true },
      { name: 'deliveryMinutes', label: 'مدة التوصيل (دقيقة)', type: 'number', min: '5', value: settings.deliveryMinutes },
      { name: 'deliveryFee', label: 'رسوم التوصيل (' + settings.currency + ')', type: 'number', min: '0', step: '1', value: settings.deliveryFee },
      { name: 'freeDeliveryOver', label: 'توصيل مجاني فوق', type: 'number', min: '0', value: settings.freeDeliveryOver },
      { name: 'minOrder', label: 'الحد الأدنى للطلب', type: 'number', min: '1', value: settings.minOrder },
      { name: 'heroTitle', label: 'عنوان الهيرو', value: settings.heroTitle },
      { name: 'heroSub', label: 'نص الهيرو', type: 'textarea', value: settings.heroSub },
      { name: 'storyTitle', label: 'عنوان قصتنا', value: settings.storyTitle },
      { name: 'storyBody', label: 'نص قصتنا (فقرة في كل سطر)', type: 'textarea', value: (settings.storyBody || []).join('\n') },
      { name: 'storySignature', label: 'توقيع القصة', value: settings.storySignature },
      { name: 'ctaTitle', label: 'عنوان بانر الطلب', value: settings.ctaTitle },
      { name: 'ctaBody', label: 'نص بانر الطلب', type: 'textarea', value: settings.ctaBody }
    ];
  }

  async function renderSettings() {
    const settings = store.getSettings();
    $('#settingsForm').innerHTML = settingsFields(settings).map(fieldHtml).join('');
    $('#settingsError').hidden = true;
  }

  $('#settingsForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = $('#settingsError');
    error.hidden = true;
    const values = {};
    $('#settingsForm').querySelectorAll('[name]').forEach((input) => {
      values[input.name] = input.value;
    });
    try {
      ['brand', 'brandAr', 'tagline', 'phone', 'phoneLocal', 'address', 'openHours', 'heroTitle', 'storyTitle'].forEach((key) => {
        if (!String(values[key] || '').trim()) throw new Error('خانة «' + key + '» مطلوبة');
      });
      const minutes = Number(values.deliveryMinutes);
      if (!isFinite(minutes) || minutes < 5 || minutes > 180) throw new Error('مدة التوصيل بين 5 و180 دقيقة');
      const fee = Number(values.deliveryFee);
      if (!isFinite(fee) || fee < 0) throw new Error('رسوم التوصيل لازم تكون صفر أو أكثر');
      const minOrder = Number(values.minOrder);
      if (!isFinite(minOrder) || minOrder < 1) throw new Error('الحد الأدنى للطلب لازم يكون أكبر من صفر');
      if (Number(values.freeDeliveryOver) < minOrder) throw new Error('حد التوصيل المجاني لازم يكون أكبر من الحد الأدنى للطلب');
      await store.saveSettings({
        ...values,
        deliveryMinutes: minutes,
        deliveryFee: fee,
        minOrder,
        freeDeliveryOver: Number(values.freeDeliveryOver),
        storyBody: String(values.storyBody || '').split('\n').map((line) => line.trim()).filter(Boolean)
      });
      toast('اتحفظت الإعدادات');
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  $('#resetBtn').addEventListener('click', async () => {
    const ok = await confirmDelete('هترجّع كل البيانات الأصلية: المنيو، الفروع، الإعدادات والطلبات. أي تعديل عملته هيمسح.');
    if (!ok) return;
    store.resetDemoData();
    await refreshAll();
    toast('رجعت البيانات الأصلية');
  });

  /* ---------- boot ---------- */
  async function refreshAll() {
    await renderStats();
    await renderOrders();
    await renderProducts();
    await renderCategories();
    await renderBranches();
    await renderSettings();
  }

  if (isAdmin()) showDashboard();
  else showLogin();
})();
