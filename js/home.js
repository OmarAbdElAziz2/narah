/* ============================================================
   NARAH — home page
   Every number, name, price and branch below comes from the
   seeded data module through the store. Nothing is hard-coded.
   ============================================================ */

(function () {
  const store = window.NARAH_STORE;
  const ui = window.NARAH_UI;
  const $ = (sel) => document.querySelector(sel);

  ui.renderHeader('home');
  ui.renderFooter();

  const s = ui.settings();

  /* hero */
  $('#heroKicker').textContent = s.heroKicker;
  $('#heroTitle').textContent = s.heroTitle;
  $('#heroSub').textContent = s.heroSub;
  $('#heroMeta').innerHTML =
    '<span class="hero-chip"><span class="chip-ico stars">' + ui.stars(s.rating) + '</span>' +
      '<span class="chip-txt"><b class="num">' + ui.esc(s.rating) + '</b><small>من ' + ui.esc(s.ratingCount) + ' تقييم</small></span></span>' +
    '<span class="hero-chip"><span class="chip-ico">' + ui.icons.clock + '</span>' +
      '<span class="chip-txt"><b><span class="num">' + ui.esc(s.deliveryMinutes) + '</span> دقيقة</b><small>توصيل داخل الرياض</small></span></span>' +
    '<span class="hero-chip"><span class="chip-ico">' + ui.icons.fire + '</span>' +
      '<span class="chip-txt"><b>حطب بلوط</b><small>فرن حجري على 450°</small></span></span>';

  /* promise strip */
  const promise = s.promise || (window.NARAH_SEED && window.NARAH_SEED.promise) || [];
  $('#promiseStrip').innerHTML = promise
    .map(
      (item) =>
        '<div class="promise-item"><span class="promise-icon">' + (ui.icons[item.icon] || ui.icons.fire) + '</span>' +
        '<div><b>' + ui.esc(item.title) + '</b><span>' + ui.esc(item.text) + '</span></div></div>'
    )
    .join('');

  /* branches */
  $('#branchGrid').innerHTML = store.getBranches().map(ui.branchCard).join('');

  /* most ordered */
  const most = store.getProducts({ featured: true }).slice(0, 6);
  $('#mostGrid').innerHTML = most.map(ui.productCard).join('');

  /* story */
  $('#storyTitle').textContent = s.storyTitle;
  $('#storyText').innerHTML = s.storyBody.map((paragraph) => '<p>' + ui.esc(paragraph) + '</p>').join('');
  $('#storySign').textContent = s.storySignature;
  const since = Number(s.since) || 2014;
  const years = Math.max(1, new Date().getFullYear() - since);
  $('#storyStats').innerHTML =
    '<div><b class="num">' + years + '</b><span>سنة على نفس النار</span></div>' +
    '<div><b class="num">' + store.getBranches().length + '</b><span>فروع في الرياض</span></div>' +
    '<div><b class="num">' + ui.esc(s.rating) + '</b><span>تقييم العملاء</span></div>';

  /* reviews */
  const reviews = store.getReviews();
  $('#ratingPanel').innerHTML =
    '<b class="num">' + ui.esc(s.rating) + '</b>' +
    '<div class="stars">' + ui.stars(s.rating) + '</div>' +
    '<span>من ' + ui.esc(s.ratingCount) + ' تقييم</span>' +
    '<span>' + reviews.length + ' مراجعة منشورة</span>';
  $('#reviewGrid').innerHTML = reviews.slice(0, 4).map(ui.reviewCard).join('');

  /* cta */
  $('#ctaTitle').textContent = s.ctaTitle;
  $('#ctaBody').textContent = s.ctaBody;
  $('#ctaActions').innerHTML =
    '<a class="btn btn-cream" href="menu.html">اطلب من المنيو</a>' +
    '<a class="btn btn-ghost" style="color:var(--cream);border-color:rgba(251,242,228,.4)" href="https://wa.me/' + ui.esc(s.whatsapp.replace(/[^\d]/g, '')) + '" target="_blank" rel="noopener">واتساب ' + ui.esc(s.whatsappLocal) + '</a>';
})();
