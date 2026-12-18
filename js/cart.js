/* ============================================================
   NARAH — cart + checkout
   The order this writes is the same order the admin dashboard
   reads (same store, same shape).
   ============================================================ */

(function () {
  const store = window.NARAH_STORE;
  const ui = window.NARAH_UI;
  const $ = (sel) => document.querySelector(sel);
  const settings = ui.settings();

  ui.renderHeader('cart');
  ui.renderFooter();

  const branches = store.getBranches();

  /* area + branch selects come from the branch data */
  $('#cArea').innerHTML =
    '<option value="">اختر الحي</option>' +
    branches.map((b) => '<option value="' + ui.esc(b.area) + '">' + ui.esc(b.area) + ' — ' + ui.esc(b.name) + '</option>').join('') +
    '<option value="حي آخر">حي آخر داخل الرياض</option>';
  $('#cBranch').innerHTML = branches
    .map((b) => '<option value="' + ui.esc(b.id) + '">' + ui.esc(b.name) + '</option>')
    .join('');

  /* prefill for a signed-in customer */
  const session = store.currentSession();
  if (session) {
    $('#cName').value = session.name || '';
    $('#cPhone').value = session.phone || '';
  }

  document.querySelectorAll('.pay-option input').forEach((input) => {
    input.addEventListener('change', () => {
      document.querySelectorAll('.pay-option').forEach((label) => label.classList.toggle('active', label.contains(input) && input.checked));
    });
  });

  function renderCart() {
    const totals = store.cartTotals();
    const list = $('#cartList');
    const empty = $('#emptyCart');

    if (!totals.lines.length) {
      list.innerHTML = '';
      $('#checkoutForm').hidden = true;
      empty.hidden = false;
      empty.innerHTML =
        '<div class="empty"><h3>السلة فاضية</h3><p>اختار بيتزا من المنيو وارجع هنا.</p><a class="btn" href="menu.html">روح للمنيو</a></div>';
    } else {
      empty.hidden = true;
      $('#checkoutForm').hidden = false;
      list.innerHTML = totals.lines
        .map(
          (line) =>
            '<article class="cart-line">' +
              '<div class="shot"><img src="' + ui.esc(line.image) + '" alt="' + ui.esc(line.name) + '" /></div>' +
              '<div>' +
                '<h3>' + ui.esc(line.name) + '</h3>' +
                '<p class="unit">' + ui.esc(store.formatMoney(line.price)) + ' ' + ui.esc(settings.currency) + ' للصنف</p>' +
                '<button class="remove-link" type="button" data-remove="' + ui.esc(line.product) + '">احذف</button>' +
              '</div>' +
              '<div class="side">' +
                '<div class="qty">' +
                  '<button type="button" data-dec="' + ui.esc(line.product) + '" aria-label="تقليل">−</button>' +
                  '<span class="num">' + line.qty + '</span>' +
                  '<button type="button" data-inc="' + ui.esc(line.product) + '" aria-label="زيادة">+</button>' +
                '</div>' +
                '<span class="line-total"><span class="num">' + ui.esc(store.formatMoney(line.price * line.qty)) + '</span> ' + ui.esc(settings.currency) + '</span>' +
              '</div>' +
            '</article>'
        )
        .join('');
    }

    $('#summary').hidden = !totals.lines.length;
    $('#summary').innerHTML =
      '<h2>ملخص الطلب</h2>' +
      '<div class="summary-row"><span>المجموع الفرعي</span><span class="num">' + ui.money(totals.subtotal) + '</span></div>' +
      '<div class="summary-row"><span>التوصيل</span><span>' + (totals.deliveryFee === 0 ? 'مجاني' : '<span class="num">' + ui.money(totals.deliveryFee) + '</span>') + '</span></div>' +
      '<div class="summary-row total"><span>الإجمالي</span><b class="num">' + ui.money(totals.total) + '</b></div>' +
      (totals.belowMin
        ? '<p class="note" style="color:#a4551c"><b>الحد الأدنى للطلب ' + settings.minOrder + ' ' + settings.currency + '</b> — زوّد ' + ui.money(settings.minOrder - totals.subtotal) + ' وكمل.</p>'
        : '<p class="note">' + (totals.deliveryFee === 0 ? 'التوصيل مجاني على الطلبات فوق ' + settings.freeDeliveryOver + ' ' + settings.currency + '.' : 'التوصيل ' + settings.deliveryFee + ' ' + settings.currency + '، ومجاني فوق ' + settings.freeDeliveryOver + ' ' + settings.currency + '.') + '</p>') +
      '<p class="note">وقت التحضير والتوصيل حوالي ' + settings.deliveryMinutes + ' دقيقة.</p>';

    const btn = $('#placeBtn');
    if (btn) btn.disabled = totals.belowMin || !totals.lines.length;
  }

  document.addEventListener('click', (event) => {
    const inc = event.target.closest('[data-inc]');
    const dec = event.target.closest('[data-dec]');
    const remove = event.target.closest('[data-remove]');
    if (inc) {
      const id = inc.getAttribute('data-inc');
      const line = store.getCart().find((l) => l.product === id);
      store.setQty(id, (line ? line.qty : 0) + 1);
    } else if (dec) {
      const id = dec.getAttribute('data-dec');
      const line = store.getCart().find((l) => l.product === id);
      store.setQty(id, (line ? line.qty : 0) - 1);
    } else if (remove) {
      store.removeFromCart(remove.getAttribute('data-remove'));
    } else {
      return;
    }
    ui.updateCartBadge();
    renderCart();
  });

  $('#checkoutForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const error = $('#formError');
    error.hidden = true;
    const payment = document.querySelector('input[name="payment"]:checked');
    const payload = {
      customer: {
        name: $('#cName').value,
        phone: $('#cPhone').value,
        area: $('#cArea').value,
        address: $('#cAddress').value,
        notes: $('#cNotes').value
      },
      branch: $('#cBranch').value,
      paymentMethod: payment ? payment.value : 'cash'
    };
    const button = $('#placeBtn');
    button.disabled = true;
    button.textContent = 'جاري التأكيد…';
    Promise.resolve()
      .then(() => store.placeOrder(payload))
      .then((order) => {
        ui.updateCartBadge();
        $('#cartView').hidden = true;
        $('#confirmView').hidden = false;
        $('#confirmText').textContent = 'شكراً ' + order.customer.name.split(' ')[0] + '، طلبك دخل الفرن. بنكلمك على ' + order.customer.phone + ' لو احتجنا حاجة.';
        $('#confirmNumber').textContent = order.orderNumber;
        $('#confirmEta').textContent = 'التوصيل المتوقع: ' + settings.deliveryMinutes + ' دقيقة · ' + ui.money(order.total) + ' · ' + (order.paymentMethod === 'card' ? 'بطاقة عند الاستلام' : 'كاش عند الاستلام');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
      .catch((err) => {
        error.textContent = err.message;
        error.hidden = false;
        button.disabled = false;
        button.textContent = 'تأكيد الطلب';
      });
  });

  renderCart();
})();
