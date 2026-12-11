/* =========================================================
   Strive Vision — guided tour launcher
   Tiny on purpose: the tour itself (js/guide.js, css/guide.css)
   is fetched only when a visitor asks for it.
   Start it with any [data-tour-start] button (value "enquiry"
   skips to the project questions), the chatbot's "Take a guided
   tour" chip, or a link to index.html#tour.
   ========================================================= */
(function () {
  'use strict';
  if (!document.querySelector('.hero')) return;
  var mod = null;

  function load() {
    if (!mod) {
      mod = import(new URL('js/guide.js?v=3', document.baseURI).href);
      mod.catch(function () { mod = null; });
    }
    return mod;
  }
  function start(at) {
    load().then(function (m) { m.start(at || 0); })
      .catch(function (err) { console.error('Guided tour could not load', err); });
  }
  function trigger(e) { return e.target.closest ? e.target.closest('[data-tour-start]') : null; }

  document.addEventListener('click', function (e) {
    var t = trigger(e);
    if (!t) return;
    e.preventDefault();
    var at = t.getAttribute('data-tour-start');
    start(at === 'enquiry' ? at : parseInt(at, 10) || 0);
  });
  // Fetch it as soon as someone reaches for the button, so it starts instantly
  document.addEventListener('pointerover', function (e) { if (trigger(e)) load(); }, { passive: true });
  document.addEventListener('focusin', function (e) { if (trigger(e)) load(); });

  window.addEventListener('sv-tour-start', function (e) { start(e.detail && e.detail.at); });
  function fromHash() {
    if (location.hash !== '#tour') return;
    history.replaceState(null, '', location.pathname + location.search);
    start(0);
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
