/* ============================================================
   NARAH — menu page
   Categories and products come from the data module.
   ============================================================ */

(function () {
  const store = window.NARAH_STORE;
  const ui = window.NARAH_UI;
  const $ = (sel) => document.querySelector(sel);

  ui.renderHeader('menu');
  ui.renderFooter();

  const settings = ui.settings();
  $('#menuIntro').textContent =
    'كل بيتزا تخرج من فرن الحطب على 450 درجة. الأسعار بالريال السعودي، والحد الأدنى للطلب ' +
    settings.minOrder + ' ' + settings.currency + '.';

  const categories = store.getCategories();
  const products = store.getProducts({ includeHidden: false });
  let active = 'all';

  function renderTabs() {
    const total = products.length;
    const tabs = [{ id: 'all', name: 'الكل (' + total + ')' }].concat(categories.map((c) => ({ id: c.id, name: c.name })));
    $('#menuTabs').innerHTML = tabs
      .map(
        (tab) =>
          '<button class="tab" role="tab" type="button" data-cat="' + ui.esc(tab.id) + '" aria-selected="' +
          (tab.id === active ? 'true' : 'false') + '">' + ui.esc(tab.name) + '</button>'
      )
      .join('');
  }

  function renderBody() {
    const shown = active === 'all' ? categories : categories.filter((c) => c.id === active);
    const blocks = shown
      .map((category) => {
        const items = products.filter((p) => p.category === category.id);
        if (!items.length) return '';
        return (
          '<section class="cat-block" id="cat-' + ui.esc(category.id) + '">' +
            '<h2>' + ui.esc(category.name) + '</h2>' +
            '<p class="tag">' + ui.esc(category.tagline || '') + '</p>' +
            '<div class="pgrid" style="margin-top:20px">' + items.map(ui.productCard).join('') + '</div>' +
          '</section>'
        );
      })
      .join('');
    $('#menuBody').innerHTML = blocks || '<div class="empty"><h3>ما في أصناف في القسم ده</h3><p>جرّب قسم تاني من التابات فوق.</p></div>';
    const count = products.filter((p) => active === 'all' || p.category === active).length;
    $('#menuCount').textContent = count + ' صنف';
  }

  function renderCartBar() {
    const totals = store.cartTotals();
    const bar = $('#cartBar');
    if (!bar) return;
    document.body.classList.toggle('has-cartbar', totals.count > 0);
    if (totals.count > 0) {
      bar.classList.add('show');
      $('#cartBarTotal').textContent = ui.money(totals.total);
      $('#cartBarCount').textContent = totals.count + ' صنف في السلة' + (totals.deliveryFee === 0 ? ' · التوصيل مجاني' : '');
    } else {
      bar.classList.remove('show');
    }
  }

  document.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-cat]');
    if (!tab) return;
    active = tab.getAttribute('data-cat');
    renderTabs();
    renderBody();
    renderCartBar();
  });

  document.addEventListener('narah:cart', renderCartBar);

  renderTabs();
  renderBody();
  renderCartBar();
})();
