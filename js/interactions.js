// Strive Vision — interactive and animated layouts
// Scroll reveals, card tilt,
// animated portfolio re-layout, magnetic buttons, scroll progress.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  root.classList.add('js');

  /* ---------- Scroll progress (spectrum line under the header) ---------- */
  var bar = document.getElementById('scrollProgress');
  function updateProgress() {
    var max = root.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
  }

  /* ---------- Reveal on scroll ---------- */
  var groups = [
    ['.section-head', false],
    ['.svc-grid', true],
    ['.ind-list', true],
    ['.work-grid', true],
    ['.contact-grid', true],
    ['[data-reveal]', true]
  ];
  var revealTargets = [];
  groups.forEach(function (g) {
    document.querySelectorAll(g[0]).forEach(function (el) {
      if (g[1]) {
        Array.prototype.forEach.call(el.children, function (child, i) {
          child.classList.add('reveal');
          child.style.setProperty('--i', i % 6);
          revealTargets.push(child);
        });
      } else {
        el.classList.add('reveal', 'reveal-head');
        revealTargets.push(el);
      }
    });
  });

  // SVG (SMIL) motion in the service scenes ignores CSS, so stop it here
  if (reduce) document.querySelectorAll('.scene').forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });

  if (reduce || !('IntersectionObserver' in window)) {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    revealTargets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Scroll loop ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      updateProgress();
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', updateProgress);
  updateProgress();

  /* ---------- Pointer effects (desktop only) ---------- */
  if (finePointer && !reduce) {
    // Card tilt with parallax art and a moving glare
    document.querySelectorAll('.project-link').forEach(function (card) {
      var cover = card.querySelector('.cover');
      card.addEventListener('pointermove', function (e) {
        var r = cover.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        cover.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
        cover.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
        cover.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        cover.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        cover.style.setProperty('--px', ((x - 0.5) * -24).toFixed(1) + 'px');
        cover.style.setProperty('--py', ((y - 0.5) * -24).toFixed(1) + 'px');
        cover.classList.add('is-tilting');
      });
      card.addEventListener('pointerleave', function () {
        cover.classList.remove('is-tilting');
        ['--rx', '--ry', '--px', '--py'].forEach(function (v) { cover.style.setProperty(v, '0'); });
      });
    });

    // Service cards: gentle 3D tilt and a glow that follows the cursor
    document.querySelectorAll('.svc-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        if (card.parentNode.classList.contains('is-open')) return;
        card.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
        card.classList.add('is-tilting');
      });
      card.addEventListener('pointerleave', function () {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    // Magnetic buttons
    document.querySelectorAll('.btn, .theme-toggle').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var x = e.clientX - (r.left + r.width / 2);
        var y = e.clientY - (r.top + r.height / 2);
        btn.style.translate = (x * 0.25).toFixed(1) + 'px ' + (y * 0.35).toFixed(1) + 'px';
      });
      btn.addEventListener('pointerleave', function () { btn.style.translate = ''; });
    });
  }

  /* ---------- Portfolio filter with animated re-layout (FLIP) ---------- */
  var filters = document.querySelectorAll('.filter');
  var gridEl = document.getElementById('workGrid');
  if (!gridEl) return; // pages without the portfolio (e.g. About)
  var projects = Array.prototype.slice.call(gridEl.querySelectorAll('.project'));
  var empty = document.getElementById('workEmpty');
  var busy = false;

  function applyFilter(f) {
    var matchFn = function (p) { return f === 'all' || p.dataset.tags.split(' ').indexOf(f) !== -1; };

    if (reduce) {
      projects.forEach(function (p) { p.hidden = !matchFn(p); });
      gridEl.classList.toggle('is-filtered', f !== 'all');
      empty.hidden = projects.some(function (p) { return !p.hidden; });
      return;
    }

    busy = true;
    var leaving = projects.filter(function (p) { return !p.hidden && !matchFn(p); });
    leaving.forEach(function (p) { p.classList.add('is-leaving'); });

    setTimeout(function () {
      // First: record where the cards that stay are now
      var first = new Map();
      projects.forEach(function (p) { if (!p.hidden) first.set(p, p.getBoundingClientRect()); });

      projects.forEach(function (p) {
        p.classList.remove('is-leaving');
        p.hidden = !matchFn(p);
      });
      gridEl.classList.toggle('is-filtered', f !== 'all');

      // Last + Invert + Play
      projects.forEach(function (p) {
        if (p.hidden) return;
        var last = p.getBoundingClientRect();
        var prev = first.get(p);
        if (prev && !p.classList.contains('reveal-pending')) {
          var dx = prev.left - last.left;
          var dy = prev.top - last.top;
          var sx = prev.width / last.width;
          var sy = prev.height / last.height;
          p.animate([
            { transformOrigin: 'top left', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')' },
            { transformOrigin: 'top left', transform: 'none' }
          ], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
        } else {
          p.animate([
            { opacity: 0, transform: 'scale(.92) translateY(16px)' },
            { opacity: 1, transform: 'none' }
          ], { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)', delay: 80 });
        }
        p.classList.add('is-in');
      });

      empty.hidden = projects.some(function (p) { return !p.hidden; });
      setTimeout(function () { busy = false; }, 200);
    }, leaving.length ? 220 : 0);
  }

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (busy || btn.classList.contains('is-active')) return;
      filters.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      applyFilter(btn.dataset.filter);
    });
  });
})();
