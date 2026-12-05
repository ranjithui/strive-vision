// Strive Vision — "How a project runs" journey
// Desktop: the section pins while you scroll; a glowing orb travels the path through four
// milestones, the path fills behind it, and the matching step card swaps in.
// Click a milestone to jump to it. Tablets, phones and reduced motion get a stacked list.
(function () {
  var section = document.getElementById('process');
  if (!section) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var path = section.querySelector('.pj-fill');
  var orb = section.querySelector('.pj-orb');
  var nodes = Array.prototype.slice.call(section.querySelectorAll('.pj-node'));
  var steps = Array.prototype.slice.call(section.querySelectorAll('.pstep'));
  var N = steps.length;
  var NODE_PTS = [[80, 85], [440, 35], [760, 95], [1120, 45]]; // must match the SVG path
  var nodeLen = [];   // where each milestone sits along the path (0..1)
  var total = 0;
  var pinned = false;
  var current = -1;

  // Find each milestone's position along the path by sampling
  function measure() {
    total = path.getTotalLength();
    var samples = 400;
    nodeLen = NODE_PTS.map(function (pt) {
      var best = 0, bestD = Infinity;
      for (var i = 0; i <= samples; i++) {
        var p = path.getPointAtLength(total * i / samples);
        var d = (p.x - pt[0]) * (p.x - pt[0]) + (p.y - pt[1]) * (p.y - pt[1]);
        if (d < bestD) { bestD = d; best = i / samples; }
      }
      return best;
    });
  }

  function setCurrent(i) {
    if (i === current) return;
    current = i;
    steps.forEach(function (s, k) {
      s.classList.toggle('is-current', k === i);
      s.classList.toggle('is-before', k < i);
      s.setAttribute('aria-hidden', pinned && k !== i ? 'true' : 'false');
    });
    nodes.forEach(function (n, k) {
      n.setAttribute('aria-selected', String(k === i));
      n.classList.toggle('is-done', k < i);
    });
    // replay the chart line when its step comes in
    var line = steps[i] && steps[i].querySelector('.pj-line');
    if (line) { line.style.animation = 'none'; void line.getBoundingClientRect(); line.style.animation = ''; }
  }

  function progress() {
    var rect = section.getBoundingClientRect();
    var scrollable = section.offsetHeight - innerHeight;
    return scrollable > 0 ? Math.min(Math.max(-rect.top / scrollable, 0), 1) : 0;
  }

  // Each step owns 1/N of the scroll. The orb rests on a milestone for the first
  // 55% of that slice, then travels on to the next milestone.
  function update() {
    if (!pinned) return;
    var seg = Math.min(progress() * N, N - 0.0001);
    var i = Math.floor(seg);
    var local = seg - i;
    var f = nodeLen[i];
    if (i < N - 1 && local > 0.55) {
      var t = (local - 0.55) / 0.45;
      t = t * t * (3 - 2 * t);
      f = nodeLen[i] + (nodeLen[i + 1] - nodeLen[i]) * t;
    }
    var pt = path.getPointAtLength(total * f);
    orb.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
    section.style.setProperty('--pf', f.toFixed(4));
    setCurrent(i);
  }

  function size() {
    pinned = !reduce && innerWidth >= 1000 && innerHeight >= 620;
    section.classList.toggle('is-pinned', pinned);
    if (!pinned) {
      section.style.height = '';
      steps.forEach(function (s) { s.setAttribute('aria-hidden', 'false'); });
      return;
    }
    section.style.height = (innerHeight * (N * 0.75 + 1)) + 'px';
    current = -1;
    update();
  }

  // Click a milestone: scroll to the middle of its resting zone
  nodes.forEach(function (n, k) {
    n.addEventListener('click', function () {
      if (!pinned) { steps[k].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return; }
      var scrollable = section.offsetHeight - innerHeight;
      var top = section.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + scrollable * ((k + 0.25) / N), behavior: reduce ? 'auto' : 'smooth' });
    });
    n.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var next = nodes[(k + d + N) % N];
      next.focus(); next.click();
    });
  });

  // Stacked list: fade each step in as it arrives
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.2 });
    steps.forEach(function (s) { io.observe(s); });
  } else steps.forEach(function (s) { s.classList.add('is-in'); });

  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }, { passive: true });
  addEventListener('resize', size);
  measure();
  size();
  setCurrent(0);
})();
