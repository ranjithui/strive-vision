// Strive Vision — Industries map
// Draws curved connectors from the hub to each industry (desktop), sends pulses along them,
// and links industries <-> services: point at an industry to light its services in the hub
// and legend; point at (or tap) a service to see which industries use it.
(function () {
  var map = document.getElementById('indMap');
  if (!map) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var svg = map.querySelector('.ind-links');
  var hub = map.querySelector('.ind-hub');
  var inds = Array.prototype.slice.call(map.querySelectorAll('.ind'));
  var arcs = map.querySelectorAll('.hub-arc');
  var legend = document.querySelector('.ind-legend');
  var chips = legend ? Array.prototype.slice.call(legend.querySelectorAll('button')) : [];
  var hubLabel = map.querySelector('.hub-label');
  var links = new Map();
  var pinned = null; // service number pinned by a click on the legend

  function el(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function servicesOf(ind) { return ind.dataset.s.split(' '); }

  /* ---------- Connectors ---------- */
  function draw() {
    svg.innerHTML = '';
    links.clear();
    if (getComputedStyle(svg).display === 'none' || !hub) return;
    // layout boxes (offset*) ignore hover and reveal transforms
    var list = map.querySelector('.ind-list');
    function box(e) { return { L: e.offsetLeft + list.offsetLeft, T: e.offsetTop + list.offsetTop, W: e.offsetWidth, H: e.offsetHeight }; }
    var hb = box(hub);
    var cx = hb.L + hb.W / 2, cy = hb.T + hb.H / 2;
    var R = hub.querySelector('svg').clientWidth * 0.47;
    var ho = map.querySelector('[data-area="ho"]');

    inds.forEach(function (ind, i) {
      var b = box(ind);
      var L = b.L, T = b.T, W = b.W, H = b.H;
      var kind = ind.dataset.link;
      var d, ax, ay;
      if (kind === 'left' || kind === 'right') {
        ax = kind === 'left' ? L + W : L;
        ay = T + H / 2;
        var dir = kind === 'left' ? -1 : 1;
        // leave the hub at an angle that points toward the card
        var ang = Math.atan2(ay - cy, ax - cx);
        var sx = cx + Math.cos(ang) * R, sy = cy + Math.sin(ang) * R;
        var mid = (sx + ax) / 2;
        d = 'M' + sx + ' ' + sy + ' C' + (mid + dir * 10) + ' ' + sy + ' ' + (mid - dir * 10) + ' ' + ay + ' ' + ax + ' ' + ay;
      } else if (kind === 'top') {
        ax = L + W / 2; ay = T + H;
        d = 'M' + cx + ' ' + (cy - R) + ' L' + ax + ' ' + ay;
      } else if (kind === 'bottom') {
        ax = L + W / 2; ay = T;
        d = 'M' + cx + ' ' + (cy + R) + ' L' + ax + ' ' + ay;
      } else { // chain: from the card above (Hospitality) to this one
        var a = box(ho);
        ax = L + W / 2; ay = T;
        d = 'M' + (a.L + a.W / 2) + ' ' + (a.T + a.H) + ' L' + ax + ' ' + ay;
      }

      var g = el('g', {});
      g.style.setProperty('--ic', ind.style.getPropertyValue('--ic'));
      var base = el('path', { d: d, class: 'lk-base', pathLength: '1' });
      base.style.transitionDelay = (i * 0.08) + 's';
      g.appendChild(base);
      g.appendChild(el('path', { d: d, class: 'lk-flow' }));
      g.appendChild(el('circle', { cx: ax, cy: ay, r: 4.5, class: 'lk-end' }));
      g.appendChild(el('circle', { cx: ax, cy: ay, r: 4.5, class: 'lk-end-ring' }));
      if (!reduce) {
        var p = el('circle', { r: 3.5, class: 'lk-pulse' });
        var anim = el('animateMotion', { dur: '2.6s', repeatCount: 'indefinite', begin: (i * 0.35) + 's', path: d });
        p.appendChild(anim);
        g.appendChild(p);
      }
      svg.appendChild(g);
      links.set(ind, g);
    });
    refresh();
  }

  /* ---------- Highlight state ---------- */
  var hovered = null;     // industry under the pointer / focus
  var hoverService = null; // service chip under the pointer / focus

  function refresh() {
    var activeServices = null, matchInd = null;
    if (hovered) {
      activeServices = servicesOf(hovered);
    } else {
      var s = hoverService || pinned;
      if (s) { activeServices = [s]; matchInd = s; }
    }
    // arcs + legend
    arcs.forEach(function (a) { a.classList.toggle('is-on', !!activeServices && activeServices.indexOf(a.dataset.s) !== -1); });
    if (hub) hub.classList.toggle('has-on', !!activeServices);
    chips.forEach(function (c) { c.classList.toggle('is-on', !!activeServices && activeServices.indexOf(c.dataset.s) !== -1); });
    if (legend) legend.classList.toggle('has-on', !!activeServices);
    // cards + links
    inds.forEach(function (ind) {
      var on, dim;
      if (hovered) { on = ind === hovered; dim = false; }
      else if (matchInd) { on = servicesOf(ind).indexOf(matchInd) !== -1; dim = !on; }
      else { on = false; dim = false; }
      ind.classList.toggle('is-active', on && !hovered);
      ind.classList.toggle('is-dim', dim);
      var g = links.get(ind);
      if (g) { g.classList.toggle('is-on', on); g.classList.toggle('is-dim', (hovered && !on) || dim); }
    });
    if (hubLabel) {
      if (hovered) hubLabel.textContent = activeServices.length + ' services';
      else if (matchInd) hubLabel.textContent = inds.filter(function (i) { return servicesOf(i).indexOf(matchInd) !== -1; }).length + ' industries';
      else hubLabel.textContent = '9 industries';
    }
  }

  inds.forEach(function (ind) {
    ind.addEventListener('pointerenter', function () { hovered = ind; refresh(); });
    ind.addEventListener('pointerleave', function () { if (hovered === ind) hovered = null; refresh(); });
    ind.addEventListener('focus', function () { hovered = ind; refresh(); });
    ind.addEventListener('blur', function () { if (hovered === ind) hovered = null; refresh(); });
  });
  chips.forEach(function (c) {
    c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hoverService = c.dataset.s; refresh(); } });
    c.addEventListener('pointerleave', function () { hoverService = null; refresh(); });
    c.addEventListener('focus', function () { if (c.matches(':focus-visible')) { hoverService = c.dataset.s; refresh(); } });
    c.addEventListener('blur', function () { hoverService = null; refresh(); });
    c.addEventListener('click', function () {
      pinned = pinned === c.dataset.s ? null : c.dataset.s;
      chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o.dataset.s === pinned)); });
      refresh();
    });
  });

  /* ---------- Draw in when the map scrolls into view ---------- */
  if (reduce || !('IntersectionObserver' in window)) map.classList.add('is-drawn');
  else {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { map.classList.add('is-drawn'); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(map);
  }

  var raf = 0;
  function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(map);
  addEventListener('resize', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  draw();
})();
