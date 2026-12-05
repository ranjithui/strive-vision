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

  rail(document.querySelector('.pj-steps'));
  // First build once layout (and fonts) have settled
  requestAnimationFrame(function () { dispatchEvent(new Event('resize')); });
  addEventListener('load', function () { dispatchEvent(new Event('resize')); });


  /* ---------- Endless auto-scroll strips (phones) ----------
     Appends hidden copies of the items so the strip loops with no visible seam.
     Copies mirror the real item's classes (selected / dimmed) and forward taps to it.
     `sets` = copies to add: 1 for a single row; 2 for a two-row grid with an odd count.
     Pauses while touched (and 2.5s after), off-screen, in a hidden tab, or when `isPaused()` says so. */
  function autoLoop(strip, items, opts) {
    if (!strip || !items.length) return;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var speed = opts.speed || 28, sets = opts.sets || 1;
    var firstCopy = null;

    for (var k = 0; k < sets; k++) {
      items.forEach(function (it, i) {
        var c = it.cloneNode(true);
        c.classList.add('is-clone');
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('tabindex');
        c.querySelectorAll('button, a, [tabindex]').forEach(function (n) { n.tabIndex = -1; });
        var src = opts.mirror ? opts.mirror(it) : it, dst = opts.mirror ? opts.mirror(c) : c;
        new MutationObserver(function () {
          dst.className = src.className + (dst === c ? ' is-clone' : '');
          if (src.hasAttribute('aria-pressed')) dst.setAttribute('aria-pressed', src.getAttribute('aria-pressed'));
        }).observe(src, { attributes: true, attributeFilter: ['class', 'aria-pressed'] });
        if (opts.forwardClick) dst.addEventListener('click', function () { src.click(); });
        strip.appendChild(c);
        if (k === sets - 1 && i === 0) firstCopy = c;   // the loop restarts at the last copy set
      });
    }

    var pos = 0, last = 0, holdUntil = 0, touching = false, inView = false;
    function period() { return firstCopy.offsetLeft - items[0].offsetLeft; }
    function wrap() {
      var p = period();
      if (p > 0 && strip.scrollLeft >= p) strip.scrollLeft -= p;
      pos = strip.scrollLeft;
    }
    function paused() {
      return reduce || !small.matches || !inView || touching || document.hidden ||
        performance.now() < holdUntil || (opts.isPaused && opts.isPaused());
    }
    function tick(t) {
      var dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
      last = t;
      if (!paused()) {
        pos += speed * dt;
        strip.scrollLeft = pos;
        if (strip.scrollLeft >= period()) wrap();
      } else pos = strip.scrollLeft;
      requestAnimationFrame(tick);
    }
    function hold() { holdUntil = performance.now() + 2500; }
    strip.addEventListener('touchstart', function () { touching = true; }, { passive: true });
    strip.addEventListener('touchend', function () { touching = false; hold(); }, { passive: true });
    strip.addEventListener('pointerdown', hold);
    strip.addEventListener('wheel', hold, { passive: true });
    strip.addEventListener('scroll', function () { if (touching || performance.now() < holdUntil) wrap(); }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }).observe(strip);
    } else inView = true;
    requestAnimationFrame(tick);
  }

  // Industries: service filter row (stops while a service is selected, so it stays in view)
  var legend = document.querySelector('.ind-legend');
  if (legend) autoLoop(legend, Array.prototype.slice.call(legend.children), {
    speed: 28, sets: 1, forwardClick: true,
    mirror: function (li) { return li.querySelector('button'); },
    isPaused: function () { return !!legend.querySelector('button[aria-pressed="true"]'); }
  });

  // Industries: the cards themselves, in a two-row strip (9 cards → 2 copy sets so rows line up)
  var indList = document.querySelector('.ind-list');
  if (indList) autoLoop(indList, Array.prototype.slice.call(indList.querySelectorAll(':scope > .ind')), {
    speed: 22, sets: 2
  });

  // Selected work: filter row (stops while a filter other than "All" is on)
  var workFilters = document.querySelector('.filters');
  var workGrid = document.getElementById('workGrid');
  if (workFilters) autoLoop(workFilters, Array.prototype.slice.call(workFilters.querySelectorAll(':scope > .filter')), {
    speed: 26, sets: 1, forwardClick: true,
    isPaused: function () { return !!(workGrid && workGrid.classList.contains('is-filtered')); }
  });
  // Selected work: project cards. A filter hides the copies (CSS) and stops the motion,
  // so only the matching projects show; back to "All" and the loop picks up again.
  if (workGrid) {
    autoLoop(workGrid, Array.prototype.slice.call(workGrid.querySelectorAll(':scope > .project')), {
      speed: 24, sets: 1,
      isPaused: function () { return workGrid.classList.contains('is-filtered'); }
    });
    if (workFilters) workFilters.addEventListener('click', function () {
      setTimeout(function () { workGrid.scrollTo({ left: 0, behavior: 'smooth' }); }, 300);
    });
  }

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
