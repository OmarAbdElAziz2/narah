/* ============================================================
   NARAH — customer account: login, register, own orders
   ============================================================ */

(function () {
  const store = window.NARAH_STORE;
  const ui = window.NARAH_UI;
  const $ = (sel) => document.querySelector(sel);

  ui.renderHeader('account');
  ui.renderFooter();

  const authView = $('#authView');
  const accountView = $('#accountView');
  let mode = 'login';

  function setMode(next) {
    mode = next;
    const login = mode === 'login';
    $('#loginForm').hidden = !login;
    $('#registerForm').hidden = login;
    $('#authTitle').textContent = login ? 'دخول' : 'حساب جديد';
    $('#authSub').textContent = login ? 'سجّل دخولك عشان تشوف طلباتك السابقة.' : 'اسم، جوال، وباسورد — وخلاص.';
    $('#authSwitchText').textContent = login ? 'ما عندك حساب؟' : 'عندك حساب؟';
    $('#authSwitch').textContent = login ? 'افتح حساب جديد' : 'سجّل دخول';
  }

  function orderCard(order) {
    const items = order.items
      .map(
        (item) =>
          '<li><span>' + ui.esc(item.name) + ' × <span class="num">' + item.qty + '</span></span>' +
          '<span class="num">' + ui.money(item.price * item.qty) + '</span></li>'
      )
      .join('');
    return (
      '<article class="order-card">' +
        '<div class="top">' +
          '<div><span class="num-tag">' + ui.esc(order.orderNumber) + '</span><div class="when">' + ui.esc(ui.fmtDate(order.createdAt)) + '</div></div>' +
          ui.statusPill(order.status) +
        '</div>' +
        '<ul>' + items + '</ul>' +
        '<div class="foot">' +
          '<span class="muted">' + ui.esc(order.customer.area) + ' · ' + ui.esc(order.paymentMethod === 'card' ? 'بطاقة عند الاستلام' : 'كاش عند الاستلام') + '</span>' +
          '<span>الإجمالي <b class="num">' + ui.money(order.total) + '</b></span>' +
        '</div>' +
      '</article>'
    );
  }

  function showAccount() {
    const session = store.currentSession();
    if (!session) {
      authView.hidden = false;
      accountView.hidden = true;
      return;
    }
    authView.hidden = true;
    accountView.hidden = false;
    $('#accountName').textContent = session.name;
    $('#accountMeta').textContent = session.email + ' · ' + (session.phone || 'بدون رقم') + ' · ' + (session.role === 'admin' ? 'مشرف' : 'عميل');
    const orders = store.getMyOrders();
    $('#ordersList').innerHTML = orders.length
      ? orders.map(orderCard).join('')
      : '<div class="empty"><h3>ما في طلبات لسه</h3><p>أول ما تطلب، طلبك يظهر هنا بحالته.</p><a class="btn" href="menu.html">روح للمنيو</a></div>';
  }

  $('#authSwitch').addEventListener('click', () => setMode(mode === 'login' ? 'register' : 'login'));

  $('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = $('#loginError');
    error.hidden = true;
    try {
      await store.login($('#loginEmail').value, $('#loginPassword').value);
      showAccount();
      ui.updateCartBadge();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  $('#registerForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = $('#registerError');
    error.hidden = true;
    try {
      await store.register({
        name: $('#regName').value,
        phone: $('#regPhone').value,
        email: $('#regEmail').value,
        password: $('#regPassword').value
      });
      showAccount();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  $('#logoutBtn').addEventListener('click', () => {
    store.logout();
    setMode('login');
    showAccount();
  });

  setMode('login');
  showAccount();
})();
