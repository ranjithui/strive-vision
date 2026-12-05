// Strive Vision — mobile touches: swipe-rail dots, menu scroll lock, floating action dock
(function () {
  var root = document.documentElement;
  var small = matchMedia('(max-width: 640px)');

  /* ---------- Swipe rails with dots ---------- */
  function rail(el) {
    if (!el) return;
    var dots = document.createElement('div');
    dots.className = 'm-dots';
    dots.setAttribute('aria-hidden', 'true');
    el.after(dots);
    var items = [];

    function build() {
      items = Array.prototype.filter.call(el.children, function (c) { return !c.hidden; });
      // Two-row rails (industries) step by column
      var rows = getComputedStyle(el).gridTemplateRows.split(' ').length;
      if (el.classList.contains('ind-list') && rows > 1) {
        items = items.filter(function (c, i) { return i % rows === 0; });
      }
      dots.innerHTML = '';
      items.forEach(function (it, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.tabIndex = -1;
        b.addEventListener('click', function () {
          el.scrollTo({ left: it.offsetLeft - el.firstElementChild.offsetLeft, behavior: 'smooth' });
        });
        dots.appendChild(b);
      });
      sync();
    }
    function sync() {
      if (!items.length) return;
      var x = el.scrollLeft, best = 0, bestD = Infinity, base = el.firstElementChild.offsetLeft;
      items.forEach(function (it, i) {
        var d = Math.abs(it.offsetLeft - base - x);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (x + el.clientWidth >= el.scrollWidth - 4) best = items.length - 1;
      Array.prototype.forEach.call(dots.children, function (b, i) { b.classList.toggle('is-on', i === best); });
    }
    var t = 0;
    el.addEventListener('scroll', function () {
      if (t) return;
      t = requestAnimationFrame(function () { sync(); t = 0; });
    }, { passive: true });
    small.addEventListener('change', build);
    addEventListener('resize', build);
    return { build: build, el: el };
  }

  rail(document.querySelector('.ind-list'));
  rail(document.querySelector('.pj-steps'));
  var work = rail(document.getElementById('workGrid'));
  // First build once layout (and fonts) have settled
  requestAnimationFrame(function () { dispatchEvent(new Event('resize')); });
  addEventListener('load', function () { dispatchEvent(new Event('resize')); });

  // Portfolio filter: rebuild dots and return to the first card
  document.querySelectorAll('.filter').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setTimeout(function () {
        work.el.scrollTo({ left: 0, behavior: 'smooth' });
        work.build();
      }, 320);
    });
  });

  /* ---------- Services (phones): tap outside the details sheet to close it ---------- */
  document.querySelectorAll('.svc').forEach(function (li) {
    li.addEventListener('click', function (e) {
      if (e.target === li && li.classList.contains('is-open')) li.querySelector('.svc-close').click();
    });
    var link = li.querySelector('.svc-link');
    if (link) link.addEventListener('click', function () {
      if (li.classList.contains('is-open')) li.querySelector('.svc-close').click();
    });
  });

  /* ---------- Menu: lock page scroll while open ---------- */
  var nav = document.getElementById('nav');
  if (nav) new MutationObserver(function () {
    root.classList.toggle('menu-open', nav.classList.contains('is-open'));
    if (dock) update();
  }).observe(nav, { attributes: true, attributeFilter: ['class'] });

  /* ---------- Floating action dock ---------- */
  var dock = document.getElementById('mDock');
  var hero = document.querySelector('.hero');
  var hideZones = [document.getElementById('contact'), document.querySelector('.site-footer')].filter(Boolean);
  var inZone = new Set();
  var contactInView = false;
  function update() {
    var past = window.scrollY > (hero ? hero.offsetHeight * 0.6 : 400);
    dock.classList.toggle('is-on', past && !contactInView && !root.classList.contains('menu-open'));
  }
  if (dock) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) inZone.add(e.target); else inZone.delete(e.target); });
        contactInView = inZone.size > 0; update();
      }, { rootMargin: '0px 0px -30% 0px' });
      hideZones.forEach(function (z) { io.observe(z); });
    }
    addEventListener('scroll', update, { passive: true });
    update();
  }
})();
