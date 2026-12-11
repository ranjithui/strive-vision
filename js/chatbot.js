/* =========================================================
   Strive Vision — site assistant (chatbot)
   No backend: answers come from the knowledge base below.
   Typed questions are matched by keywords; quick replies
   drive guided flows. The project-brief flow ends with a
   pre-filled WhatsApp message or email.

   To edit answers: change KB / SERVICES below.
   ========================================================= */
(function () {
  'use strict';

  var WA_NUMBER = '919629373640';
  var EMAIL = 'hello@strivevision.com';
  var PHONE = '+91 96293 73640';
  var STORE = 'sv-chat-v1';
  var onHome = /(^|\/)(index\.html)?$/.test(location.pathname);
  var CONTACT_URL = onHome ? '#contact' : 'index.html#contact';

  /* ---------- Knowledge ---------- */
  var SERVICES = {
    marketing: {
      name: 'Digital Marketing', color: 'var(--c1)',
      keys: ['marketing', 'seo', 'social', 'ads', 'google ads', 'meta', 'instagram', 'linkedin', 'leads', 'ppc', 'campaign', 'performance'],
      text: 'We run SEO, social media and performance ads that bring in real customers, not just clicks.',
      items: ['SEO: technical audits, content plans and link building', 'Social media: calendars, content and community management', 'Performance ads: Google, Meta and LinkedIn, run against cost per lead']
    },
    web: {
      name: 'Web & Software', color: 'var(--c2)',
      keys: ['website', 'web', 'software', 'app', 'e-commerce', 'ecommerce', 'shop', 'store', 'portal', 'dashboard', 'mobile app', 'cms', 'develop'],
      text: 'We build websites, e-commerce stores, web apps, portals, dashboards and mobile apps, built around how your business already works.',
      items: ['Websites and e-commerce your team can update without calling us', 'Custom web apps, portals and dashboards', 'Mobile apps built to scale']
    },
    branding: {
      name: 'Branding & Creative', color: 'var(--c3)',
      keys: ['brand', 'branding', 'logo', 'identity', 'design', 'graphic', 'creative', 'guidelines', 'positioning'],
      text: 'We create identities and brand strategies that people remember.',
      items: ['Brand identity: logo, colour, type and full guidelines', 'Brand strategy: positioning, audience research and messaging', 'Graphic design: campaign creative, decks and social assets']
    },
    video: {
      name: 'Video Production', color: 'var(--c4)',
      keys: ['video', 'film', 'shoot', 'reel', 'reels', 'edit', 'editing', 'script', 'youtube', 'commercial', 'testimonial'],
      text: 'We handle video end to end, from concept and script to shoot, edit and delivery, with our own crew and kit.',
      items: ['Shooting: brand films, product shoots, testimonials and reels', 'Script writing for the platform and the seconds you have', 'Editing, colour, motion graphics and sound for every aspect ratio']
    },
    ai: {
      name: 'AI & Automation', color: 'var(--c5)',
      keys: ['ai', 'automation', 'automate', 'chatbot', 'bot', 'agent', 'workflow', 'crm', 'gpt', 'zapier', 'process'],
      text: 'We build AI agents and automated workflows that save hours every week.',
      items: ['AI agents that answer customers, qualify leads and draft content', 'Workflow automation across your CRM, forms, sheets and inboxes', 'Business process automation for approvals, reports and hand-offs']
    },
    print: {
      name: 'Print & Packaging', color: 'var(--c6)',
      keys: ['print', 'packaging', 'package', 'box', 'label', 'brochure', 'catalogue', 'catalog', 'flyer', 'stationery', 'standee', 'collateral'],
      text: 'We design packaging, collateral and commercial print that carry your brand offline.',
      items: ['Packaging design: boxes, labels and pouches', 'Commercial printing with proofing and quality checks', 'Brochures, catalogues, stationery, standees and event material']
    }
  };

  var MAIN_CHIPS = [
    { label: 'Our services', go: 'services' },
    { label: 'Start a project', go: 'brief' },
    { label: 'How it works', go: 'process' },
    { label: 'Pricing', go: 'pricing' },
    { label: 'Talk to a person', go: 'human' },
    onHome ? { label: 'Take a guided tour', go: 'tour' } : { label: 'Take a guided tour', href: 'index.html#tour' }
  ];

  /* Topic answers. keys = words that trigger it when typed. */
  var KB = {
    greet: {
      keys: ['hi', 'hello', 'hey', 'hola', 'good morning', 'good evening', 'namaste', 'yo'],
      say: ['Hi there! How can I help today?'], chips: MAIN_CHIPS
    },
    services: {
      keys: ['service', 'services', 'what do you do', 'offer', 'offerings', 'help with', 'disciplines'],
      say: ['We cover six disciplines under one roof, run by one team from one plan. Pick one to see what is included:'],
      chips: Object.keys(SERVICES).map(function (k) { return { label: SERVICES[k].name, go: 'svc:' + k }; })
    },
    process: {
      keys: ['process', 'how it works', 'how do you work', 'steps', 'timeline', 'how long', 'duration', 'weeks', 'time', 'deadline'],
      say: [
        'Every project follows four steps:',
        { list: ['<b>Discover</b> (week 1): 60-min kick-off workshop, then a one-page brief you sign off', '<b>Plan</b> (week 2): one plan for every channel and how we measure it', '<b>Make</b> (weeks 3–8): designers, developers, editors and marketers working side by side', '<b>Launch & grow</b> (ongoing): a short report every week on what moved and what\'s next'] },
        'Most projects go live in about <b>eight weeks</b>.'
      ],
      chips: [{ label: 'Start a project', go: 'brief' }, { label: 'Our services', go: 'services' }]
    },
    pricing: {
      keys: ['price', 'pricing', 'cost', 'costs', 'quote', 'budget', 'rate', 'rates', 'charge', 'fee', 'fees', 'how much', 'package', 'packages', 'expensive', 'cheap'],
      say: ['Pricing depends on scope and the mix of services, so we quote each project after a short call. There are no surprise costs: you get one plan and one quote.', 'Want to share a few details so the team can send you a quote?'],
      chips: [{ label: 'Yes, get a quote', go: 'brief' }, { label: 'Talk to a person', go: 'human' }]
    },
    about: {
      keys: ['about', 'who are you', 'company', 'team', 'strive vision', 'mission', 'vision', 'values'],
      say: ['Strive Vision Technologies is one team for strategy, technology, creative work and growth: strategists, developers, designers, filmmakers, marketers and automation specialists.', 'You get one team, one roadmap and one report, so nothing gets lost between agencies.'],
      chips: [{ label: 'Our services', go: 'services' }, { label: 'Read about us', href: 'about.html' }]
    },
    industries: {
      keys: ['industry', 'industries', 'sector', 'real estate', 'healthcare', 'hospital', 'retail', 'education', 'school', 'manufacturing', 'finance', 'insurance', 'hospitality', 'hotel', 'restaurant', 'fmcg', 'saas', 'startup', 'clients'],
      say: ['We work with startups through to established brands across real estate, healthcare, retail & e-commerce, education, manufacturing, finance & insurance, hospitality, FMCG and SaaS.', 'Whatever the industry, the focus is the same: results you can measure.'],
      chips: [{ label: 'Start a project', go: 'brief' }, { label: 'See our work', href: onHome ? '#work' : 'index.html#work' }]
    },
    work: {
      keys: ['work', 'portfolio', 'projects', 'case study', 'case studies', 'examples', 'results'],
      say: ['You can browse recent projects in our Work section. Our clients typically see measurable lifts in leads and return on ad spend, and we report on them every week.'],
      chips: [{ label: 'See our work', href: onHome ? '#work' : 'index.html#work' }, { label: 'Start a project', go: 'brief' }]
    },
    human: {
      keys: ['human', 'person', 'agent', 'talk', 'call', 'phone', 'contact', 'email', 'whatsapp', 'reach', 'speak', 'number', 'meeting', 'hours', 'location', 'address', 'where'],
      say: ['Happy to connect you with the team (Mon–Sat, 10:00–19:00 IST):'],
      chips: [
        { label: 'WhatsApp us', href: 'https://wa.me/' + WA_NUMBER, ext: true, kind: 'wa' },
        { label: 'Call ' + PHONE, href: 'tel:+' + WA_NUMBER },
        { label: 'Email us', href: 'mailto:' + EMAIL },
        { label: 'Contact form', href: CONTACT_URL }
      ]
    },
    thanks: {
      keys: ['thanks', 'thank you', 'thx', 'cool', 'great', 'awesome', 'ok', 'okay', 'perfect'],
      say: ['Glad to help! Anything else?'], chips: MAIN_CHIPS
    },
    bye: {
      keys: ['bye', 'goodbye', 'see you', 'later'],
      say: ['Thanks for stopping by. We\'re here whenever you\'re ready to grow.'], chips: [{ label: 'Start over', go: 'restart' }]
    }
  };

  /* ---------- Project-brief flow ---------- */
  var BRIEF = [
    { id: 'services', ask: 'What do you need help with? Pick all that apply, then tap Done.', multi: true,
      options: Object.keys(SERVICES).map(function (k) { return SERVICES[k].name; }).concat(['Not sure yet']) },
    { id: 'stage', ask: 'Where is your business today?', options: ['Just starting', 'Growing', 'Established brand'] },
    { id: 'timeline', ask: 'When would you like to start?', options: ['ASAP', 'Within a month', '1–3 months', 'Just exploring'] },
    { id: 'name', ask: 'Great. What\'s your name?', input: 'Your name' },
    { id: 'details', ask: 'Anything else we should know? A line or two about the project is perfect (or tap Skip).', input: 'Tell us about it', skip: true }
  ];

  /* ---------- State ---------- */
  var state = load() || { open: false, log: [], brief: null, step: -1, picked: [] };

  function load() { try { return JSON.parse(sessionStorage.getItem(STORE)); } catch (e) { return null; } }
  function save() { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }

  /* ---------- DOM ---------- */
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.createElement('div');
  root.className = 'svc-bot';
  root.innerHTML =
    '<button class="svb-launch" type="button" aria-expanded="false" aria-controls="svbPanel" aria-label="Chat with us">' +
      '<svg class="i-chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/></svg>' +
      '<svg class="i-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
      '<span class="svb-ping" aria-hidden="true"></span>' +
    '</button>' +
    '<p class="svb-teaser" role="status" hidden>Hi! Need help planning a project? <button type="button" aria-label="Dismiss">×</button></p>' +
    '<section class="svb-panel" id="svbPanel" role="dialog" aria-label="Strive Vision assistant" aria-modal="false" hidden>' +
      '<header class="svb-head">' +
        '<span class="svb-avatar" aria-hidden="true">SV</span>' +
        '<div class="svb-title"><strong>Strive Assistant</strong><small><i></i>Usually replies instantly</small></div>' +
        '<button class="svb-icon svb-restart" type="button" aria-label="Restart conversation" title="Restart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/></svg></button>' +
        '<button class="svb-icon svb-close" type="button" aria-label="Close chat" title="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '</header>' +
      '<div class="svb-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
      '<div class="svb-chips" role="group" aria-label="Suggested replies"></div>' +
      '<form class="svb-form" autocomplete="off">' +
        '<label class="sr-only" for="svbInput">Type a message</label>' +
        '<input id="svbInput" class="svb-input" type="text" maxlength="400" placeholder="Ask about services, pricing, timelines…">' +
        '<button class="svb-send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
      '</form>' +
    '</section>';
  document.body.appendChild(root);

  var launch = root.querySelector('.svb-launch');
  var panel = root.querySelector('.svb-panel');
  var logEl = root.querySelector('.svb-log');
  var chipsEl = root.querySelector('.svb-chips');
  var form = root.querySelector('.svb-form');
  var input = root.querySelector('.svb-input');
  var teaser = root.querySelector('.svb-teaser');
  var busy = false;

  /* ---------- Rendering ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  // Bot content is trusted (from this file); user text is always escaped.
  function bubbleHTML(m) {
    if (m.list) return '<ul>' + m.list.map(function (li) { return '<li>' + li + '</li>'; }).join('') + '</ul>';
    if (m.card) return m.card;
    return m.from === 'user' ? esc(m.text) : m.text;
  }

  function renderMsg(m, animate) {
    var row = document.createElement('div');
    row.className = 'svb-msg ' + (m.from === 'user' ? 'is-user' : 'is-bot') + (animate && !reduceMotion ? ' is-new' : '');
    row.innerHTML = '<div class="svb-bubble">' + bubbleHTML(m) + '</div>';
    logEl.appendChild(row);
    scrollDown();
  }

  function scrollDown() { logEl.scrollTop = logEl.scrollHeight; }

  function setChips(chips) {
    state.chips = chips || [];
    chipsEl.innerHTML = '';
    state.chips.forEach(function (c, i) {
      var el;
      if (c.href) {
        el = document.createElement('a');
        el.href = c.href;
        if (c.ext) { el.target = '_blank'; el.rel = 'noopener'; }
        el.addEventListener('click', function () { if (!c.ext && c.href.charAt(0) === '#') close(); });
      } else {
        el = document.createElement('button');
        el.type = 'button';
        el.addEventListener('click', function () { onChip(c); });
      }
      el.className = 'svb-chip' + (c.kind ? ' is-' + c.kind : '') + (c.on ? ' is-on' : '');
      if (c.on !== undefined) el.setAttribute('aria-pressed', c.on ? 'true' : 'false');
      el.textContent = c.label;
      if (!reduceMotion) el.style.animationDelay = (i * 40) + 'ms';
      chipsEl.appendChild(el);
    });
    save();
  }

  function addMsg(m, animate) {
    state.log.push(m);
    if (state.log.length > 80) state.log = state.log.slice(-80);
    renderMsg(m, animate);
    save();
  }

  // Bot replies one bubble at a time with a short typing indicator.
  function botSay(parts, chips, done) {
    busy = true;
    setChips([]);
    var queue = [].concat(parts);
    (function next() {
      if (!queue.length) { busy = false; setChips(chips); if (done) done(); return; }
      var part = queue.shift();
      var m = typeof part === 'string' ? { from: 'bot', text: part } : Object.assign({ from: 'bot' }, part);
      if (reduceMotion) { addMsg(m, false); next(); return; }
      var t = document.createElement('div');
      t.className = 'svb-msg is-bot svb-typing';
      t.innerHTML = '<div class="svb-bubble"><span></span><span></span><span></span></div>';
      logEl.appendChild(t); scrollDown();
      var len = (m.text || '').length;
      setTimeout(function () { t.remove(); addMsg(m, true); next(); }, Math.min(350 + len * 8, 1100));
    })();
  }

  /* ---------- Conversation ---------- */
  function welcome() {
    var h = new Date().getHours();
    var hello = h < 12 ? 'Good morning!' : h < 17 ? 'Good afternoon!' : 'Good evening!';
    botSay([hello + ' 👋 I\'m the Strive Vision assistant.', 'I can tell you about our services, how projects run, or help you put together a quick project brief. What would you like to do?'], MAIN_CHIPS);
  }

  function restart() {
    state.log = []; state.brief = null; state.step = -1; state.picked = [];
    logEl.innerHTML = '';
    welcome();
  }

  function go(key) {
    if (key === 'restart') return restart();
    if (key === 'tour') { close(); window.dispatchEvent(new CustomEvent('sv-tour-start')); return; }
    if (key === 'brief') return startBrief();
    if (key === 'menu') return botSay(['What else can I help with?'], MAIN_CHIPS);
    if (key.indexOf('svc:') === 0) return showService(key.slice(4));
    var t = KB[key];
    if (t) botSay(t.say, t.chips);
  }

  function showService(k) {
    var s = SERVICES[k];
    if (!s) return;
    botSay([
      { card: '<div class="svb-card" style="--sc:' + s.color + '"><strong>' + esc(s.name) + '</strong><p>' + s.text + '</p><ul>' + s.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>' },
      'Most clients combine a few disciplines. Want to plan a project?'
    ], [{ label: 'Plan ' + s.name, go: 'brief', preset: s.name }, { label: 'Other services', go: 'services' }, { label: 'Pricing', go: 'pricing' }]);
  }

  function onChip(c) {
    if (busy) return;
    if (state.brief && c.answer !== undefined) return answerBrief(c);
    addMsg({ from: 'user', text: c.label }, true);
    if (c.preset) { state.picked = [c.preset]; }
    go(c.go);
  }

  /* --- Brief flow --- */
  function startBrief() {
    state.brief = {};
    state.step = 0;
    if (!state.picked) state.picked = [];
    botSay(['Let\'s put together a quick brief. It takes about 30 seconds and goes straight to the team.'], [], askStep);
  }

  function askStep() {
    var q = BRIEF[state.step];
    if (!q) return finishBrief();
    var chips = [];
    if (q.options) {
      chips = q.options.map(function (o) { return { label: o, answer: o, on: q.multi ? state.picked.indexOf(o) > -1 : undefined }; });
      if (q.multi) chips.push({ label: 'Done ✓', answer: '__done', kind: 'primary' });
    }
    if (q.skip) chips.push({ label: 'Skip', answer: '__skip' });
    chips.push({ label: 'Cancel', answer: '__cancel', kind: 'quiet' });
    input.placeholder = q.input || 'Or type your answer…';
    botSay([q.ask], chips, function () { if (q.input) input.focus(); });
  }

  function answerBrief(c) {
    var q = BRIEF[state.step];
    if (c.answer === '__cancel') {
      state.brief = null; state.step = -1; state.picked = [];
      input.placeholder = 'Ask about services, pricing, timelines…';
      addMsg({ from: 'user', text: 'Cancel' }, true);
      return botSay(['No problem. What else can I help with?'], MAIN_CHIPS);
    }
    if (q.multi && c.answer !== '__done') {
      var i = state.picked.indexOf(c.answer);
      if (i > -1) state.picked.splice(i, 1); else state.picked.push(c.answer);
      return setChips(state.chips.map(function (x) { return x.on === undefined ? x : Object.assign({}, x, { on: state.picked.indexOf(x.answer) > -1 }); }));
    }
    if (q.multi) {
      if (!state.picked.length) return botSay(['Pick at least one option (or "Not sure yet").'], state.chips);
      return record(q, state.picked.join(', '));
    }
    record(q, c.answer === '__skip' ? '' : c.answer, c.answer === '__skip' ? 'Skip' : c.answer);
  }

  function record(q, value, shown) {
    state.brief[q.id] = value;
    addMsg({ from: 'user', text: shown || value }, true);
    state.step++;
    askStep();
  }

  function finishBrief() {
    var b = state.brief;
    input.placeholder = 'Ask about services, pricing, timelines…';
    var lines = [
      'Hi Strive Vision, I\'d like to start a project.',
      'Name: ' + b.name,
      'Services: ' + b.services,
      'Stage: ' + b.stage,
      'Timeline: ' + b.timeline
    ];
    if (b.details) lines.push('Details: ' + b.details);
    var msg = lines.join('\n');
    var first = String(b.name || '').split(' ')[0];

    var card = '<div class="svb-card svb-summary"><strong>Your brief</strong><dl>' +
      [['Services', b.services], ['Stage', b.stage], ['Timeline', b.timeline], ['Details', b.details]].filter(function (r) { return r[1]; })
        .map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl></div>';

    state.brief = null; state.step = -1; state.picked = [];
    botSay([
      'Thanks, ' + esc(first) + '! Here\'s your brief:',
      { card: card },
      'Send it to the team and you\'ll hear back within one working day (Mon–Sat, 10:00–19:00 IST).'
    ], [
      { label: 'Send on WhatsApp', href: 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg), ext: true, kind: 'wa' },
      { label: 'Send by email', href: 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('New project: ' + b.name) + '&body=' + encodeURIComponent(msg) },
      { label: 'Back to menu', go: 'menu' }
    ]);
  }

  /* --- Free text --- */
  // Lower-case, strip punctuation, and add a singular form of plural words ("logos" also matches "logo").
  function norm(s) {
    var words = s.toLowerCase().replace(/[^a-z0-9&\s-]/g, ' ').trim().split(/\s+/);
    return ' ' + words.map(function (w) {
      return w.length > 3 && /[^s]s$/.test(w) ? w + ' ' + w.slice(0, -1) : w;
    }).join(' ') + ' ';
  }

  function score(text, keys) {
    var n = 0;
    keys.forEach(function (k) { if (text.indexOf(' ' + k + ' ') > -1) n += k.indexOf(' ') > -1 ? 3 : 2; });
    return n;
  }

  function onText(raw) {
    var text = raw.trim();
    if (!text || busy) return;
    addMsg({ from: 'user', text: text }, true);

    // Inside the brief flow, typed text answers the current question.
    if (state.brief) {
      var q = BRIEF[state.step];
      if (q.multi) state.picked.push(text);
      state.brief[q.id] = q.multi ? state.picked.join(', ') : text;
      state.step++;
      return askStep();
    }

    var t = norm(text);
    var best = null, bestScore = 0;
    Object.keys(SERVICES).forEach(function (k) {
      var s = score(t, SERVICES[k].keys);
      if (s > bestScore) { bestScore = s; best = 'svc:' + k; }
    });
    Object.keys(KB).forEach(function (k) {
      var s = score(t, KB[k].keys);
      // greetings/thanks only win if nothing more specific matched
      if (k === 'greet' || k === 'thanks') s = s ? 1 : 0;
      if (s > bestScore) { bestScore = s; best = k; }
    });

    if (best) return go(best);
    botSay([
      'I\'m not sure I caught that. I\'m a simple assistant, but the team can answer anything.',
      'Try one of these, or reach a person directly:'
    ], MAIN_CHIPS);
  }

  /* ---------- Open / close ---------- */
  function open() {
    state.open = true; save();
    panel.hidden = false;
    requestAnimationFrame(function () { root.classList.add('is-open'); });
    launch.setAttribute('aria-expanded', 'true');
    launch.setAttribute('aria-label', 'Close chat');
    hideTeaser();
    if (!state.log.length) welcome();
    setTimeout(function () { if (window.innerWidth > 640) input.focus(); scrollDown(); }, 60);
  }

  function close() {
    state.open = false; save();
    root.classList.remove('is-open');
    launch.setAttribute('aria-expanded', 'false');
    launch.setAttribute('aria-label', 'Chat with us');
    setTimeout(function () { if (!state.open) panel.hidden = true; }, reduceMotion ? 0 : 260);
  }

  function hideTeaser() {
    teaser.hidden = true;
    try { sessionStorage.setItem(STORE + '-teased', '1'); } catch (e) {}
  }

  launch.addEventListener('click', function () { state.open ? (close(), launch.focus()) : open(); });
  root.querySelector('.svb-close').addEventListener('click', function () { close(); launch.focus(); });
  root.querySelector('.svb-restart').addEventListener('click', function () { if (!busy) restart(); });
  teaser.querySelector('button').addEventListener('click', hideTeaser);
  teaser.addEventListener('click', function (e) { if (e.target === teaser) open(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; onText(v); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.open) { close(); launch.focus(); } });

  // Any element with data-chat-open opens the assistant (e.g. a "Chat with us" button).
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-chat-open]');
    if (!t) return;
    e.preventDefault();
    open();
    var topic = t.getAttribute('data-chat-open');
    if (topic && !busy) { addMsg({ from: 'user', text: t.textContent.trim() || topic }, true); go(topic); }
  });

  /* ---------- Restore ---------- */
  state.log.forEach(function (m) { renderMsg(m, false); });
  if (state.chips) setChips(state.chips);
  if (state.brief && BRIEF[state.step]) input.placeholder = BRIEF[state.step].input || 'Or type your answer…';
  if (state.open) open();

  // Gentle nudge once per session after 12s, if the visitor hasn't opened the chat.
  var teased = false;
  try { teased = sessionStorage.getItem(STORE + '-teased'); } catch (e) {}
  if (!teased && !state.log.length) {
    setTimeout(function () { if (!state.open) { teaser.hidden = false; root.classList.add('has-teaser'); } }, 12000);
  }
})();
