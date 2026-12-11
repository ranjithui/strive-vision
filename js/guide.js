// Strive Vision — guided tour.
// The hero's businessman walks across the bottom of the screen while the page scrolls to
// each section, then turns to the visitor and explains it in a speech bubble. At the end
// (or from "Start a project") he asks for the enquiry one question at a time and sends it
// to the team's Google Sheet, with WhatsApp as the fallback.
// Loaded only when a visitor starts the tour (js/tour.js), and fully torn down when it ends:
// no extra cost for visitors who never open it. Words live in js/tour-script.js.
import * as THREE from 'three';
import { makePerson } from './person.js';
import { STOPS, ENQUIRY } from './tour-script.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';
const VOICE_KEY = 'sv-guide-voice';
const SEND_TIMEOUT = 12000;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

let active = null;
// Answers survive closing and reopening the guide (until the page is left or the enquiry is sent)
let draft = {};

function loadCss() {
  if (document.getElementById('gdCss')) return Promise.resolve();
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.id = 'gdCss';
    link.rel = 'stylesheet';
    link.href = new URL('../css/guide.css?v=2', import.meta.url).href;
    link.onload = link.onerror = () => resolve();
    document.head.appendChild(link);
  });
}

// at: a stop number, or 'enquiry' to go straight to the questions
export async function start(at = 0) {
  if (active === 'starting') return;
  if (active) { at === 'enquiry' ? active.enquire() : active.go(at); return; }
  active = 'starting';
  await loadCss();
  active = createTour(at);
}

/* -------------------------------------------------------------------- */
/* Enquiry helpers                                                       */
/* -------------------------------------------------------------------- */
const firstName = () => String(draft.name || '').trim().split(/\s+/)[0] || 'there';
const fill = (s) => String(s || '').replace(/\{name\}/g, firstName());
const digits = (s) => String(s || '').replace(/\D/g, '');

function validate(q, value) {
  const v = Array.isArray(value) ? value : String(value || '').trim();
  if (q.required && (!v || !v.length)) {
    return q.type === 'multi' || q.type === 'single' ? 'Please pick at least one option.' : 'Please fill this in to continue.';
  }
  if (!v.length) return '';
  if (q.type === 'text' && v.length < 2) return 'Please enter your name.';
  if (q.type === 'tel' && (!/^[+\d\s().-]+$/.test(v) || digits(v).length < 7 || digits(v).length > 15)) {
    return 'That number looks incomplete. Please include the full number.';
  }
  if (q.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'That email address looks incomplete.';
  return '';
}

const show = (q, v) => (Array.isArray(v) ? v.join(', ') : String(v || '').trim()) || (q.required ? '' : '—');

function summaryText() {
  return ENQUIRY.questions
    .filter((q) => show(q, draft[q.id]) && show(q, draft[q.id]) !== '—')
    .map((q) => `${labelFor(q)}: ${show(q, draft[q.id])}`)
    .join('\n');
}
function labelFor(q) {
  return { services: 'Services', name: 'Name', phone: 'Phone', email: 'Email', timeline: 'Start', details: 'Details' }[q.id] || q.id;
}
const waLink = () => `https://wa.me/${ENQUIRY.whatsapp}?text=${encodeURIComponent('Hi Strive Vision, I would like to discuss a project.\n\n' + summaryText())}`;
const mailLink = () => `mailto:${ENQUIRY.email}?subject=${encodeURIComponent('New project enquiry: ' + (draft.name || ''))}&body=${encodeURIComponent(summaryText())}`;

async function send() {
  if (!ENQUIRY.endpoint) throw new Error('No enquiry endpoint set');
  const body = new URLSearchParams();
  ENQUIRY.questions.forEach((q) => body.append(q.id, show(q, draft[q.id]) === '—' ? '' : show(q, draft[q.id])));
  body.append('source', 'Guided tour');
  body.append('page', location.origin + location.pathname);
  body.append('website', ''); // honeypot: bots that fill every field are ignored by the sheet script
  // Only a clear {"ok":true} from the sheet script counts as sent. Anything else (offline,
  // timeout, wrong URL, script not deployed for "Anyone") falls back to WhatsApp, so a lead is never lost.
  const res = await Promise.race([
    fetch(ENQUIRY.endpoint, { method: 'POST', body }),
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), SEND_TIMEOUT)),
  ]);
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.ok !== true) throw new Error((data && data.error) || 'Enquiry not accepted');
}

function createTour(startAt) {
  const opener = document.activeElement;
  const html = document.documentElement;

  /* ---------------------------------------------------------------- */
  /* DOM                                                               */
  /* ---------------------------------------------------------------- */
  const root = document.createElement('div');
  root.className = 'gd';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Guided tour');
  root.innerHTML = `
    <div class="gd-fig" aria-hidden="true">
      <canvas></canvas>
      <span class="gd-avatar"><img src="images/icon.png" alt=""></span>
      <span class="gd-shadow"></span>
    </div>
    <div class="gd-bubble" role="dialog" aria-labelledby="gdTitle" aria-describedby="gdLive">
      <div class="gd-top">
        <span class="gd-count"></span>
        <span class="gd-tools">
          <button class="gd-start" type="button">Start a project</button>
          <button class="gd-icon gd-voice" type="button" aria-pressed="false" aria-label="Read aloud">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path class="w1" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18.2 6.8a7.5 7.5 0 0 1 0 10.4"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>
          </button>
          <button class="gd-icon gd-close" type="button" aria-label="Close the guide">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </span>
      </div>
      <h3 class="gd-title" id="gdTitle"></h3>
      <p class="gd-text" aria-hidden="true"><span class="gd-ghost"></span><span class="gd-typed"></span></p>
      <p class="sr-only" id="gdLive" aria-live="polite"></p>
      <div class="gd-chips"></div>
      <div class="gd-form" hidden></div>
      <div class="gd-nav">
        <button class="gd-btn gd-back" type="button">Back</button>
        <span class="gd-dots" aria-hidden="true"></span>
        <button class="gd-btn gd-next" type="button"><span>Next</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      </div>
    </div>`;
  document.body.appendChild(root);
  html.classList.add('gd-on');

  const $ = (s) => root.querySelector(s);
  const fig = $('.gd-fig');
  const canvas = $('canvas');
  const bubble = $('.gd-bubble');
  const countEl = $('.gd-count');
  const titleEl = $('.gd-title');
  const ghostEl = $('.gd-ghost'); // full text, invisible: holds the bubble at its final size
  const textEl = $('.gd-typed');
  const liveEl = $('#gdLive');
  const chipsEl = $('.gd-chips');
  const formEl = $('.gd-form');
  const backBtn = $('.gd-back');
  const nextBtn = $('.gd-next');
  const nextLabel = nextBtn.querySelector('span');
  const startBtn = $('.gd-start');
  const voiceBtn = $('.gd-voice');
  const dotsEl = $('.gd-dots');

  /* ---------------------------------------------------------------- */
  /* The figure: a small separate canvas, drawn only while the guide is open */
  /* ---------------------------------------------------------------- */
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    renderer = null;
  }
  if (!renderer) fig.classList.add('is-flat');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 0.74, 0.1, 50);
  camera.position.set(0, 1.0, 4.1);
  camera.lookAt(0, 0.9, 0);
  const VIEW_H = 2 * 4.1 * Math.tan(THREE.MathUtils.degToRad(13)); // world units visible top to bottom
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb8b4ff, 1.6);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2, 4, 5);
  const rim = new THREE.DirectionalLight(0xa78bfa, 2.5); // edge light so he stands out from a dark page
  rim.position.set(-3, 3, -4);
  scene.add(hemi, sun, rim);
  const person = makePerson();
  scene.add(person.root);

  function applyTheme() {
    const light = isLight();
    hemi.intensity = light ? 1.7 : 2.3;
    hemi.groundColor.set(light ? '#d8d2ff' : '#8a80e0');
    sun.intensity = light ? 2.2 : 2.8;
    rim.intensity = light ? 1.2 : 3.2;
  }
  applyTheme();
  window.addEventListener('sv-themechange', applyTheme);
  if (renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  }

  /* ---------------------------------------------------------------- */
  /* Layout                                                            */
  /* ---------------------------------------------------------------- */
  let FW = 0, FH = 0, narrow = false, minX = 0, maxX = 0;
  function layout() {
    FW = fig.offsetWidth;
    FH = fig.offsetHeight;
    narrow = window.innerWidth < 720;
    const vw = document.documentElement.clientWidth;
    const bw = narrow ? 0 : bubble.offsetWidth;
    minX = narrow ? 4 : 16;
    // leave room for the bubble beside him, and for the chat button on the right
    maxX = Math.max(minX, narrow ? vw - FW - 4 : vw - FW * 0.62 - bw - 96);
    if (renderer) {
      renderer.setSize(FW, FH, false);
      camera.aspect = FW / FH;
      camera.updateProjectionMatrix();
    }
  }
  layout();
  // x: 0..1 across the free width, or 'auto' to stand on the side away from what he's showing
  function xFor(stop, el) {
    if (stop.x === 'auto') {
      if (!el) return minX;
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2 < document.documentElement.clientWidth / 2 ? maxX : minX;
    }
    return lerp(minX, maxX, clamp(stop.x ?? 0.1, 0, 1));
  }

  // Phones: keep the bubble above the on-screen keyboard (iOS overlays it on the page)
  const vv = window.visualViewport;
  function onViewport() {
    const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    root.style.setProperty('--kb', kb + 'px');
    root.classList.toggle('kb-open', kb > 80);
  }
  if (vv) vv.addEventListener('resize', onViewport);

  /* ---------------------------------------------------------------- */
  /* State                                                             */
  /* ---------------------------------------------------------------- */
  let mode = 'tour';       // 'tour' | 'enquiry'
  let index = -1;          // main stop
  let sub = -1;            // chosen "more" item, -1 when none
  let q = 0;               // enquiry step: 0..n-1 questions, n = review
  let gx = -FW - 30;       // his x on screen (px)
  let walk = null;         // { from, to, t0, dur, onArrive }
  let scroll = null;       // { from, el, t0, dur }
  let heading = Math.PI / 2;
  let phase = 0, walkAmt = 0, talkAmt = 0;
  let gesture = 'none', gestureT0 = 0;
  let typing = null;       // { text, t0 }
  let spotEl = null;
  let sending = false;
  let ending = false;
  let raf = 0;
  let last = performance.now();
  let frameSkip = 0;
  let voiceOn = false;
  try { voiceOn = sessionStorage.getItem(VOICE_KEY) === '1'; } catch (e) {}
  const canSpeak = 'speechSynthesis' in window;
  if (!canSpeak) voiceBtn.hidden = true;
  voiceBtn.setAttribute('aria-pressed', String(voiceOn));
  let view = null;         // what the bubble shows now

  const pose = { s0x: 0, s0z: -0.06, e0x: -0.25, e0z: 0 };
  root.style.setProperty('--gx', gx + 'px');

  /* ---------------------------------------------------------------- */
  /* Moving between places                                             */
  /* ---------------------------------------------------------------- */
  function moveTo(target, to, onArrive) {
    hideBubble();
    setSpot(null);
    stopSpeaking();
    const now = performance.now();
    const dist = Math.abs(to - gx);
    const pxPerUnit = FH / VIEW_H;
    const walkDur = reduce || dist < 4 ? 0 : clamp(dist / (pxPerUnit * 1.9) * 1000, 500, 2800);
    let scrollDur = 0;
    if (target) {
      const d = Math.abs(topOf(target) - window.scrollY);
      scrollDur = reduce || d < 4 ? 0 : clamp(d / 2.4, 450, 1800);
      revealSideways(target);
    }
    const dur = Math.max(walkDur, scrollDur);
    gesture = 'none';
    scroll = target ? { from: window.scrollY, el: target, t0: now, dur: scrollDur || 1 } : null;
    if (dur === 0) {
      gx = to;
      walk = null;
      if (scroll) { window.scrollTo({ top: topOf(target), behavior: 'instant' }); scroll = null; }
      onArrive();
    } else {
      walk = { from: gx, to, t0: now, dur, onArrive };
    }
  }

  function topOf(el) {
    const header = document.querySelector('.site-header');
    const off = (header ? header.offsetHeight : 0) + (narrow ? 8 : 20);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return clamp(el.getBoundingClientRect().top + window.scrollY - off, 0, max);
  }

  // Cards in a sideways scroller (mobile) are brought into view inside it as well
  function revealSideways(el) {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const ox = getComputedStyle(p).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth + 2) {
        const left = el.getBoundingClientRect().left - p.getBoundingClientRect().left + p.scrollLeft;
        p.scrollTo({ left: Math.max(0, left - 16), behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      p = p.parentElement;
    }
  }

  function setSpot(el) {
    if (spotEl) spotEl.classList.remove('gd-spot');
    spotEl = el;
    if (el) el.classList.add('gd-spot');
  }

  function greet(kind) {
    gesture = kind;
    gestureT0 = performance.now();
  }

  /* ---------------------------------------------------------------- */
  /* Tour                                                              */
  /* ---------------------------------------------------------------- */
  function currentStop() {
    const s = STOPS[index];
    return sub > -1 && s.more ? Object.assign({ x: 'auto' }, s.more[sub]) : s;
  }

  function go(i, subIndex = -1) {
    if (ending || sending) return;
    mode = 'tour';
    index = clamp(i, 0, STOPS.length - 1);
    sub = subIndex;
    const stop = currentStop();
    const target = document.querySelector(stop.target);
    moveTo(target, xFor(stop, target), () => {
      greet(index === 0 && sub < 0 ? 'wave' : 'talk');
      setSpot(stop.focus === false ? null : document.querySelector(stop.focus || stop.target));
      render(tourView(stop));
    });
  }

  function tourView(stop) {
    const main = STOPS[index];
    const chips = [];
    if (main.more) main.more.forEach((m, k) => chips.push({ label: m.label, on: k === sub, run: () => go(index, k) }));
    if (main.final) {
      chips.push({ label: 'Tell me about your project', primary: true, run: enquire });
      chips.push({ label: 'Fill in the form myself', run: () => finish('brief') });
      chips.push({ label: 'Take the tour again', run: () => go(0) });
    }
    return {
      count: sub > -1 ? main.title : `Stop ${index + 1} of ${STOPS.length}`,
      title: stop.title,
      text: stop.text,
      chips,
      dots: [STOPS.length, index],
      back: index === 0 && sub < 0 ? null : () => (sub > -1 ? go(index) : go(index - 1)),
      next: main.final ? null : { label: sub > -1 ? 'Continue tour' : 'Next', run: () => go(index + 1) },
      showStart: !main.final,
    };
  }

  /* ---------------------------------------------------------------- */
  /* Enquiry                                                           */
  /* ---------------------------------------------------------------- */
  const QS = ENQUIRY.questions;

  function enquire() {
    if (ending || sending) return;
    const contact = document.querySelector('#contact');
    const fresh = mode !== 'enquiry';
    mode = 'enquiry';
    index = STOPS.length - 1;
    sub = -1;
    if (fresh) q = firstUnanswered();
    moveTo(contact, xFor({ x: 0.1 }), () => { greet('talk'); ask(); });
  }

  function firstUnanswered() {
    const k = QS.findIndex((x) => x.required && validate(x, draft[x.id]));
    return k < 0 ? QS.length : k;
  }

  function ask() {
    if (q >= QS.length) return render(reviewView());
    const qq = QS[q];
    render(questionView(qq));
  }

  function step(dir) {
    q = clamp(q + dir, 0, QS.length);
    greet('talk');
    hideBubble();
    // a short beat between questions, so each one reads as him speaking
    setTimeout(() => { if (!ending && mode === 'enquiry') ask(); }, reduce ? 0 : 160);
  }

  function questionView(qq) {
    const form = document.createElement('div');
    const err = el('p', 'gd-err');
    err.setAttribute('role', 'alert');
    const value = draft[qq.id];
    let input = null;
    const chips = [];
    let nextSpec = { label: 'Next', run: () => commit() };

    if (qq.type === 'multi') {
      const picked = new Set(Array.isArray(value) ? value : []);
      qq.options.forEach((o) => chips.push({
        label: o, toggle: true, on: picked.has(o),
        run: (b) => {
          picked.has(o) ? picked.delete(o) : picked.add(o);
          b.classList.toggle('is-on', picked.has(o));
          b.setAttribute('aria-pressed', String(picked.has(o)));
          draft[qq.id] = qq.options.filter((x) => picked.has(x));
          err.textContent = '';
        },
      }));
      nextSpec = { label: 'Next', run: () => commit() };
    } else if (qq.type === 'single') {
      qq.options.forEach((o) => chips.push({
        label: o, toggle: true, on: value === o,
        run: () => { draft[qq.id] = o; commit(); },
      }));
      nextSpec = value ? { label: 'Next', run: () => commit() } : null;
    } else {
      input = document.createElement(qq.type === 'textarea' ? 'textarea' : 'input');
      input.className = 'gd-input';
      input.id = 'gdInput';
      if (qq.type !== 'textarea') {
        input.type = qq.type;
        input.enterKeyHint = 'next';
        if (qq.type === 'tel') input.inputMode = 'tel';
      } else {
        input.rows = 3;
      }
      input.maxLength = qq.type === 'textarea' ? 1000 : 120;
      input.placeholder = qq.placeholder || '';
      if (qq.autocomplete) input.autocomplete = qq.autocomplete;
      input.value = value || '';
      input.setAttribute('aria-labelledby', 'gdTitle');
      input.setAttribute('aria-describedby', 'gdErr');
      if (qq.required) input.required = true;
      const label = () => (!qq.required && !input.value.trim() ? 'Skip' : 'Next');
      nextSpec = { label: label(), run: () => commit() };
      input.addEventListener('input', () => {
        draft[qq.id] = input.value;
        err.textContent = '';
        input.removeAttribute('aria-invalid');
        nextLabel.textContent = label();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (qq.type !== 'textarea' || e.ctrlKey || e.metaKey)) { e.preventDefault(); commit(); }
      });
      form.appendChild(input);
    }
    err.id = 'gdErr';
    form.appendChild(err);

    function commit() {
      const v = input ? input.value : draft[qq.id];
      if (input) draft[qq.id] = input.value.trim();
      const problem = validate(qq, v);
      if (problem) {
        err.textContent = problem;
        if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
        greet('shake');
        return;
      }
      step(1);
    }

    return {
      count: `Your project · ${q + 1} of ${QS.length + 1}`,
      title: fill(qq.title),
      text: fill(qq.text),
      chips,
      chipsLabel: qq.type === 'multi' || qq.type === 'single' ? fill(qq.title) : '',
      form,
      focus: input,
      dots: [QS.length + 1, q],
      back: () => (q > 0 ? step(-1) : go(STOPS.length - 1)),
      next: nextSpec,
    };
  }

  function reviewView() {
    const form = document.createElement('div');
    const dl = el('dl', 'gd-review');
    QS.forEach((qq, k) => {
      const v = show(qq, draft[qq.id]);
      const row = el('div', 'gd-row');
      const dt = el('dt', '', labelFor(qq));
      const dd = el('dd', '', v);
      const edit = el('button', 'gd-edit', 'Change');
      edit.type = 'button';
      edit.setAttribute('aria-label', `Change ${labelFor(qq).toLowerCase()}`);
      edit.addEventListener('click', () => { q = k; step(0); });
      row.append(dt, dd, edit);
      dl.appendChild(row);
    });
    const consent = el('label', 'gd-consent');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = !!draft._consent;
    box.addEventListener('change', () => { draft._consent = box.checked; err.textContent = ''; });
    consent.append(box, el('span', '', ENQUIRY.consent));
    const err = el('p', 'gd-err');
    err.id = 'gdErr';
    err.setAttribute('role', 'alert');
    form.append(dl, consent, err);

    async function submit() {
      if (sending) return;
      if (!box.checked) { err.textContent = 'Please tick the box so we can reply to you.'; box.focus(); greet('shake'); return; }
      const missing = firstUnanswered();
      if (missing < QS.length) { q = missing; step(0); return; }
      if (!ENQUIRY.endpoint) return render(fallbackView());
      sending = true;
      bubble.classList.add('is-busy');
      nextLabel.textContent = 'Sending…';
      nextBtn.disabled = true;
      backBtn.disabled = true;
      try {
        await send();
        sending = false;
        bubble.classList.remove('is-busy');
        const name = draft.name;
        greet('wave');
        render(sentView());
        draft = { name }; // keep the first name for the thank-you, clear the rest
      } catch (e) {
        sending = false;
        bubble.classList.remove('is-busy');
        render(fallbackView(true));
      }
    }

    return {
      count: `Your project · ${QS.length + 1} of ${QS.length + 1}`,
      title: fill(ENQUIRY.review.title),
      text: fill(ENQUIRY.review.text),
      chips: [],
      form,
      focus: box,
      dots: [QS.length + 1, QS.length],
      back: () => step(-1),
      next: { label: 'Send enquiry', run: submit },
    };
  }

  function sentView() {
    return {
      count: 'Enquiry sent',
      title: fill(ENQUIRY.sent.title),
      text: fill(ENQUIRY.sent.text),
      chips: [
        { label: 'Explore the site', primary: true, run: () => finish('close') },
        { label: 'Chat on WhatsApp now', href: `https://wa.me/${ENQUIRY.whatsapp}` },
      ],
      dots: null,
      back: null,
      next: null,
    };
  }

  function fallbackView(failed) {
    return {
      count: 'Your project',
      title: fill(ENQUIRY.fallback.title),
      text: (failed ? "Sorry, our enquiry box didn't respond. " : '') + fill(ENQUIRY.fallback.text),
      chips: [
        { label: 'Send on WhatsApp', primary: true, href: waLink(), after: () => setTimeout(() => render(sentView()), 400) },
        { label: 'Send by email', href: mailLink(), self: true },
      ],
      dots: [QS.length + 1, QS.length],
      back: () => { q = QS.length; step(0); },
      next: null,
    };
  }

  /* ---------------------------------------------------------------- */
  /* Speech bubble                                                     */
  /* ---------------------------------------------------------------- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function hideBubble() {
    bubble.classList.remove('is-on');
    typing = null;
  }

  function render(v) {
    view = v;
    countEl.textContent = v.count;
    titleEl.textContent = v.title;
    liveEl.textContent = v.title + '. ' + v.text;
    ghostEl.textContent = v.text;
    if (reduce) { textEl.textContent = v.text; typing = null; }
    else { textEl.textContent = ''; typing = { text: v.text, t0: performance.now() }; }

    if (v.dots) {
      dotsEl.innerHTML = '<i></i>'.repeat(v.dots[0]);
      [...dotsEl.children].forEach((d, k) => d.classList.toggle('on', k === v.dots[1]));
    } else dotsEl.innerHTML = '';

    chipsEl.innerHTML = '';
    chipsEl.toggleAttribute('role', false);
    if (v.chipsLabel) { chipsEl.setAttribute('role', 'group'); chipsEl.setAttribute('aria-label', v.chipsLabel); }
    else chipsEl.removeAttribute('aria-label');
    v.chips.forEach((c) => {
      const b = el(c.href ? 'a' : 'button', 'gd-chip' + (c.primary ? ' is-primary' : '') + (c.on ? ' is-on' : ''), c.label);
      if (c.href) {
        b.href = c.href;
        if (!c.self) { b.target = '_blank'; b.rel = 'noopener'; }
        if (c.after) b.addEventListener('click', c.after);
      } else {
        b.type = 'button';
        b.addEventListener('click', () => c.run(b));
      }
      if (c.toggle) b.setAttribute('aria-pressed', String(!!c.on));
      else if (c.on) b.setAttribute('aria-current', 'true');
      chipsEl.appendChild(b);
    });
    chipsEl.hidden = !v.chips.length;

    formEl.innerHTML = '';
    if (v.form) formEl.appendChild(v.form);
    formEl.hidden = !v.form;

    backBtn.disabled = !v.back;
    backBtn.hidden = !v.back && !v.next;
    nextBtn.hidden = !v.next;
    nextBtn.disabled = false;
    if (v.next) nextLabel.textContent = v.next.label;
    $('.gd-nav').hidden = !v.back && !v.next && !v.dots;
    startBtn.hidden = !v.showStart;
    bubble.classList.toggle('is-form', !!v.form);

    bubble.classList.add('is-on');
    if (!narrow) layout();
    speak(v.title + '. ' + v.text);

    // keep keyboard focus in the bubble, unless the visitor is typing somewhere on the page
    const a = document.activeElement;
    const typingElsewhere = a && !root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    const target = v.focus || (v.next ? nextBtn : chipsEl.querySelector('.is-primary') || chipsEl.querySelector('.gd-chip') || backBtn);
    if (target && !typingElsewhere) target.focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------- */
  /* Voice (the browser's own speech, free and offline)                */
  /* ---------------------------------------------------------------- */
  function pickVoice() {
    const voices = speechSynthesis.getVoices();
    return voices.find((v) => /en-IN/i.test(v.lang)) || voices.find((v) => /en-GB/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
  }
  function speak(text) {
    if (!voiceOn || !canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = 1.02;
    speechSynthesis.speak(u);
  }
  function stopSpeaking() { if (canSpeak) speechSynthesis.cancel(); }
  voiceBtn.addEventListener('click', () => {
    voiceOn = !voiceOn;
    voiceBtn.setAttribute('aria-pressed', String(voiceOn));
    try { sessionStorage.setItem(VOICE_KEY, voiceOn ? '1' : '0'); } catch (e) {}
    if (voiceOn && !walk && view) speak(view.title + '. ' + view.text); else stopSpeaking();
  });

  /* ---------------------------------------------------------------- */
  /* Ending                                                            */
  /* ---------------------------------------------------------------- */
  function finish(reason) {
    if (ending) return;
    ending = true;
    hideBubble();
    setSpot(null);
    stopSpeaking();
    scroll = null;
    const to = -FW - 40;
    walk = { from: gx, to, t0: performance.now(), dur: reduce ? 0 : clamp((gx + FW) * 4, 500, 2000), onArrive: null };
    if (reason === 'brief') {
      const form = document.getElementById('briefForm');
      if (form) {
        window.scrollTo({ top: topOf(form), behavior: reduce ? 'instant' : 'smooth' });
        const first = form.querySelector('input, textarea, select');
        if (first) setTimeout(() => first.focus({ preventScroll: true }), reduce ? 0 : 600);
      }
    } else if (opener && opener.focus && document.contains(opener)) {
      opener.focus({ preventScroll: true });
    }
  }

  function destroy() {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('wheel', stopAutoScroll);
    window.removeEventListener('touchstart', stopAutoScroll);
    window.removeEventListener('sv-themechange', applyTheme);
    if (vv) vv.removeEventListener('resize', onViewport);
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
    root.remove();
    html.classList.remove('gd-on');
    active = null;
  }

  /* ---------------------------------------------------------------- */
  /* Input                                                             */
  /* ---------------------------------------------------------------- */
  nextBtn.addEventListener('click', () => { if (view && view.next && !walk) view.next.run(); });
  backBtn.addEventListener('click', () => { if (view && view.back && !walk && !sending) view.back(); });
  startBtn.addEventListener('click', enquire);
  $('.gd-close').addEventListener('click', () => finish('close'));

  function onKey(e) {
    if (ending) return;
    const t = e.target;
    if (e.key === 'Escape') { e.preventDefault(); finish('close'); return; }
    if (mode !== 'tour' || walk) return;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === 'ArrowRight' && view && view.next) { e.preventDefault(); view.next.run(); }
    else if (e.key === 'ArrowLeft' && view && view.back) { e.preventDefault(); view.back(); }
  }
  // If the visitor scrolls by hand, stop steering the page
  function stopAutoScroll() { scroll = null; }
  function onResize() {
    layout();
    if (walk || ending) return;
    if (mode === 'enquiry') gx = xFor({ x: 0.1 });
    else if (index > -1) { const s = currentStop(); gx = xFor(s, document.querySelector(s.target)); }
  }
  window.addEventListener('keydown', onKey);
  window.addEventListener('wheel', stopAutoScroll, { passive: true });
  window.addEventListener('touchstart', stopAutoScroll, { passive: true });
  window.addEventListener('resize', onResize);

  /* ---------------------------------------------------------------- */
  /* Animation                                                         */
  /* ---------------------------------------------------------------- */
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now / 1000;

    // page scroll
    if (scroll) {
      const k = clamp((now - scroll.t0) / scroll.dur, 0, 1);
      const y = lerp(scroll.from, topOf(scroll.el), ease(k));
      window.scrollTo({ top: y, behavior: 'instant' });
      if (k >= 1) scroll = null;
    }

    // walking across the screen
    const before = gx;
    if (walk) {
      const k = walk.dur ? clamp((now - walk.t0) / walk.dur, 0, 1) : 1;
      gx = lerp(walk.from, walk.to, ease(k));
      if (k >= 1) {
        gx = walk.to;
        if (ending) { destroy(); return; }
        const cb = walk.onArrive;
        walk = null;
        if (cb) cb();
      }
    }
    const dx = gx - before;
    root.style.setProperty('--gx', gx.toFixed(1) + 'px');

    // facing: sideways while walking, three-quarter towards the bubble while talking
    const moving = Math.abs(dx) > 0.05;
    let want = narrow ? 0.15 : 0.4;
    if (moving) want = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
    else if (gesture === 'shake' && now - gestureT0 < 700) want += Math.sin((now - gestureT0) / 55) * 0.35;
    let diff = want - heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    heading += diff * Math.min(1, dt * (gesture === 'shake' ? 18 : 9));
    person.root.rotation.y = heading;

    // walk cycle driven by distance covered, so the feet match the ground
    walkAmt += ((moving ? 1 : 0) - walkAmt) * Math.min(1, dt * 8);
    phase += (Math.abs(dx) / (FH / VIEW_H)) * 6.5;
    const sw = Math.sin(phase);
    const w = walkAmt;
    person.legs[0].hip.rotation.x = -sw * 0.55 * w;
    person.legs[1].hip.rotation.x = sw * 0.55 * w;
    person.legs[0].knee.rotation.x = (0.12 + Math.max(0, sw) * 0.7) * w;
    person.legs[1].knee.rotation.x = (0.12 + Math.max(0, -sw) * 0.7) * w;

    // arms: swing while walking, wave hello, or explain with an open hand
    const talking = typing ? 1 : 0.35;
    talkAmt += (talking - talkAmt) * Math.min(1, dt * 3);
    const g = clamp((now - gestureT0) / 400, 0, 1) * (1 - w);
    let s0x = sw * 0.5 * w, s0z = -0.06, e0x = -0.25 - Math.max(0, sw) * 0.3 * w, e0z = 0;
    if (gesture === 'wave' && now - gestureT0 < 2600) {
      s0x = lerp(s0x, -0.2, g);
      s0z = lerp(s0z, -2.45 + Math.sin(t * 10) * 0.22, g);
      e0x = lerp(e0x, -0.15, g);
      e0z = lerp(e0z, -0.35 + Math.sin(t * 10) * 0.25, g);
    } else if (gesture !== 'none') {
      s0x = lerp(s0x, -0.85 + Math.sin(t * 2.4) * 0.14 * talkAmt, g);
      s0z = lerp(s0z, -0.38, g);
      e0x = lerp(e0x, -0.95 + Math.sin(t * 3.3) * 0.18 * talkAmt, g);
    }
    const f = Math.min(1, dt * 10);
    pose.s0x += (s0x - pose.s0x) * f;
    pose.s0z += (s0z - pose.s0z) * f;
    pose.e0x += (e0x - pose.e0x) * f;
    pose.e0z += (e0z - pose.e0z) * f;
    person.arms[0].shoulder.rotation.set(pose.s0x, 0, pose.s0z);
    person.arms[0].elbow.rotation.set(pose.e0x, 0, pose.e0z);
    person.arms[1].shoulder.rotation.x = -sw * 0.22 * w;
    person.arms[1].elbow.rotation.x = -0.08;
    person.body.position.y = Math.abs(Math.cos(phase)) * 0.035 * w + (reduce ? 0 : Math.sin(t * 2) * 0.006);
    person.body.rotation.x = 0.05 * w;
    person.body.rotation.z = reduce ? 0 : Math.sin(t * 1.3) * 0.012 * (1 - w);

    // typewriter text
    if (typing) {
      const n = Math.floor(((now - typing.t0) / 1000) * 75);
      textEl.textContent = typing.text.slice(0, n);
      if (n >= typing.text.length) typing = null;
    }

    // draw: every frame while moving, half rate while standing
    if (renderer) {
      const since = now - gestureT0;
      const busy = walk || walkAmt > 0.02 || (gesture === 'wave' && since < 3000) || (gesture === 'shake' && since < 900);
      if (busy || (frameSkip++ & 1) === 0) renderer.render(scene, camera);
    }
  }

  raf = requestAnimationFrame((n) => { last = n; frame(n); });
  if (startAt === 'enquiry') enquire(); else go(startAt);

  return { go, enquire, finish };
}
