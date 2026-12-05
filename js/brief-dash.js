// Strive Vision — live project dashboard (contact section)
// Each service picked in the form brings its photo tile to life; the number of services sets
// the scope badge and reshapes the plan bar; the name becomes the window title; "Send my brief" shows a launch screen with confetti.
// State comes from js/contact.js through the 'sv-brief' event (and window.svBrief).
(function () {
  var dash = document.getElementById('dash');
  if (!dash) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var widgets = Array.prototype.slice.call(dash.querySelectorAll('.dw'));
  var title = document.getElementById('dashTitle');
  var scope = document.getElementById('dashScope');
  var goLive = document.getElementById('dashGoLive');
  var confetti = document.getElementById('confetti');
  var SCOPES = ['Starter', 'Growth', 'Scale', 'Enterprise'];
  // by number of services: scope badge, phase lengths (Discover, Plan, Make, Launch), go-live text, "today" marker speed
  function planFor(n) {
    if (n <= 1) return { scope: 0, g: [.6, .6, 2, 1], text: n ? 'Go-live in ~4 weeks' : 'Go-live in ~8 weeks', t: '4s' };
    if (n === 2) return { scope: 1, g: [1, 1, 3, 1.5], text: 'Go-live in ~8 weeks', t: '6s' };
    if (n <= 4) return { scope: 2, g: [1.2, 1.3, 3.6, 2], text: 'Go-live in ~12 weeks', t: '7.5s' };
    return { scope: 3, g: [1.4, 1.6, 4, 2.5], text: 'Go-live in ~16 weeks', t: '9s' };
  }
  var lastScope = -1;

  // count a number up inside a widget header
  function countUp(el) {
    var to = +el.dataset.to, pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    if (reduce) { el.textContent = pre + to + suf; return; }
    var start = performance.now();
    (function tick(now) {
      var k = Math.min(1, (now - start) / 1100);
      el.textContent = pre + Math.round(to * (1 - Math.pow(1 - k, 3))) + suf;
      if (k < 1) requestAnimationFrame(tick);
    })(start);
  }

  function apply(s) {
    if (!s) return;
    widgets.forEach(function (w) {
      var on = s.services.indexOf(w.dataset.s) !== -1;
      var was = w.classList.contains('is-on');
      w.classList.toggle('is-on', on);
      if (on && !was) {
        w.classList.remove('is-new'); void w.offsetWidth; w.classList.add('is-new');
        w.querySelectorAll('[data-to]').forEach(countUp);
      }
    });
    dash.classList.toggle('has-any', s.services.length > 0);
    var plan = planFor(s.services.length);
    var sc = s.services.length ? plan.scope : 1;
    scope.textContent = SCOPES[sc];
    if (lastScope !== -1 && lastScope !== sc) { scope.classList.remove('is-bump'); void scope.offsetWidth; scope.classList.add('is-bump'); }
    lastScope = sc;
    plan.g.forEach(function (v, i) { dash.style.setProperty('--g' + (i + 1), v); });
    dash.style.setProperty('--gt', plan.t);
    goLive.textContent = plan.text;
    var n = (s.name || '').trim();
    title.textContent = n ? n + (/s$/i.test(n) ? "' project" : "'s project") : 'Your project';
  }

  window.addEventListener('sv-brief', function (e) { apply(e.detail); });
  window.addEventListener('sv-brief-send', function () {
    dash.classList.add('is-launched');
    if (reduce) return;
    confetti.innerHTML = '';
    var cols = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
    for (var i = 0; i < 36; i++) {
      var p = document.createElement('i');
      var a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 140;
      p.style.setProperty('--c', cols[i % 6]);
      p.style.setProperty('--x', (Math.cos(a) * d).toFixed(0) + 'px');
      p.style.setProperty('--y', (Math.sin(a) * d - 60).toFixed(0) + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      p.style.animationDelay = (Math.random() * .15).toFixed(2) + 's';
      confetti.appendChild(p);
    }
  });
  window.addEventListener('sv-brief-edit', function () { dash.classList.remove('is-launched'); confetti.innerHTML = ''; });

  // tilt + glare that follow the cursor over the panel
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var aside = dash.closest('.contact-aside');
    aside.addEventListener('pointermove', function (e) {
      var r = dash.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      dash.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg');
      dash.style.setProperty('--rx', ((.5 - y) * 8).toFixed(2) + 'deg');
      dash.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      dash.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      dash.classList.add('is-tilting');
    });
    aside.addEventListener('pointerleave', function () {
      dash.classList.remove('is-tilting');
      dash.style.setProperty('--rx', '0deg'); dash.style.setProperty('--ry', '0deg');
    });
  }

  apply(window.svBrief || { services: [], name: '' });
})();
