// Strive Vision — page behaviour (theme, nav, services, portfolio filter)
(function () {
  var root = document.documentElement;

  /* ---------- Theme ---------- */
  var toggle = document.getElementById('themeToggle');
  function setToggleLabel() {
    var t = root.getAttribute('data-theme');
    toggle.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  setToggleLabel();
  toggle.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('sv-theme', next); } catch (e) {}
    setToggleLabel();
    window.dispatchEvent(new CustomEvent('sv-themechange', { detail: next }));
  });

  /* ---------- Header state + mobile menu ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 20); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var menuBtn = document.getElementById('menuToggle');
  var nav = document.getElementById('nav');
  function closeMenu() {
    nav.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
  }
  menuBtn.addEventListener('click', function () {
    var open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Service cards: "What's included" panel ---------- */
  var services = document.querySelectorAll('.svc');
  function openService(li, open, focus) {
    if (open) services.forEach(function (o) { if (o !== li) openService(o, false); });
    var btn = li.querySelector('.svc-open');
    var panel = li.querySelector('.svc-detail');
    var wasOpen = li.classList.contains('is-open');
    li.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
    if (focus && open) panel.querySelector('.svc-close').focus({ preventScroll: true });
    if (focus && !open && wasOpen) btn.focus({ preventScroll: true });
  }
  services.forEach(function (li) {
    li.querySelector('.svc-card').addEventListener('click', function (e) {
      if (e.target.closest('.svc-detail')) return;
      openService(li, true, true);
    });
    li.querySelector('.svc-close').addEventListener('click', function () { openService(li, false, true); });
    li.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && li.classList.contains('is-open')) openService(li, false, true);
    });
  });

  // Hero steps link to a service: open its panel on arrival
  function openFromHash() {
    var el = location.hash && document.querySelector(location.hash);
    if (el && el.classList.contains('svc')) openService(el, true);
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* Portfolio filter lives in interactions.js (animated re-layout) */

  /* ---------- Footer year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
