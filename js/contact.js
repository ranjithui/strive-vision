// Strive Vision — contact brief builder
// Service chips build the live project dashboard on the left (js/brief-dash.js listens for 'sv-brief'), a progress bar tracks how complete the
// brief is, and "Send on WhatsApp" opens WhatsApp (WhatsApp Web on desktop, the app on phones) with the brief filled in.
(function () {
  var form = document.getElementById('briefForm');
  if (!form) return;
  var WA_NUMBER = '919629373640'; // country code + number, digits only

  var chips = Array.prototype.slice.call(form.querySelectorAll('input[name="services"]'));
  var caption = document.getElementById('orbitCaption');
  var bar = document.getElementById('briefBar');
  var pct = document.getElementById('briefPct');
  var name = document.getElementById('fName');
  var phone = document.getElementById('fPhone');
  var email = document.getElementById('fEmail');
  var msg = document.getElementById('fMsg');
  var done = document.getElementById('briefDone');

  function selected() { return chips.filter(function (c) { return c.checked; }); }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
  function validPhone(v) { var d = v.replace(/\D/g, ''); return d.length >= 10 && d.length <= 15 && /^[+\d\s()-]+$/.test(v.trim()); }

  function update() {
    var sel = selected();
    if (!sel.length) caption.textContent = 'Pick services on the right and watch your project come to life.';
    else caption.innerHTML = '<strong>' + sel.length + (sel.length === 1 ? ' discipline' : ' disciplines') + '</strong>, one team, one plan' + (name.value.trim() ? ' for <strong>' + name.value.trim().replace(/[<>&]/g, '') + '</strong>.' : '.');
    window.svBrief = { services: sel.map(function (c) { return c.dataset.s; }), name: name.value };
    window.dispatchEvent(new CustomEvent('sv-brief', { detail: window.svBrief }));

    // progress: services, name, phone, email, message
    var parts = [sel.length > 0, name.value.trim() !== '', validPhone(phone.value), validEmail(email.value), msg.value.trim() !== ''];
    var p = Math.round(parts.filter(Boolean).length / parts.length * 100);
    bar.parentNode.style.setProperty('--pct', p + '%');
    bar.style.width = p + '%';
    pct.textContent = p + '%';
  }

  form.addEventListener('input', function (e) {
    if (e.target.closest('.field')) e.target.closest('.field').classList.remove('is-invalid');
    update();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = [];
    if (!name.value.trim()) bad.push(name);
    if (!validPhone(phone.value)) bad.push(phone);
    if (email.value.trim() && !validEmail(email.value)) bad.push(email);
    bad.forEach(function (el) {
      var f = el.closest('.field');
      f.classList.remove('is-invalid'); void f.offsetWidth; f.classList.add('is-invalid');
    });
    if (bad.length) { bad[0].focus(); return; }

    var sel = selected().map(function (c) { return c.value; });
    var text = [
      'Hi Strive Vision! I would like to start a project.',
      '',
      '*Services:* ' + (sel.length ? sel.join(', ') : 'Not sure yet'),
      '*Name:* ' + name.value.trim(),
      '*Phone:* ' + phone.value.trim()
    ];
    if (email.value.trim()) text.push('*Email:* ' + email.value.trim());
    if (msg.value.trim()) text.push('', '*About the project:*', msg.value.trim());
    text = text.join('\n');
    // WhatsApp Web on desktop, the WhatsApp app on phones and tablets
    var mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    var url = (mobile ? 'https://wa.me/' + WA_NUMBER + '?text=' : 'https://web.whatsapp.com/send?phone=' + WA_NUMBER + '&text=') + encodeURIComponent(text);
    var win = window.open(url, '_blank');
    if (win) win.opener = null; else window.location.href = url;
    done.hidden = false;
    window.dispatchEvent(new CustomEvent('sv-brief-send'));
    done.querySelector('button').focus({ preventScroll: true });
  });
  document.getElementById('briefAgain').addEventListener('click', function () {
    done.hidden = true;
    window.dispatchEvent(new CustomEvent('sv-brief-edit'));
    form.querySelector('.brief-send').focus({ preventScroll: true });
  });

  /* ---------- Copy buttons ---------- */
  var toast = document.getElementById('copyToast');
  var toastTimer;
  document.querySelectorAll('.copy[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.dataset.copy;
      var ok = function () {
        toast.textContent = 'Copied ' + text;
        toast.classList.add('is-shown');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('is-shown'); }, 1800);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () {});
    });
  });

  /* ---------- Live office status (India time, Mon–Sat 10:00–19:00) ---------- */
  var dot = document.getElementById('statusDot');
  var label = document.getElementById('statusText');
  function status() {
    var now = new Date();
    var ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
    var day = ist.getDay(), h = ist.getHours() + ist.getMinutes() / 60;
    var open = day !== 0 && h >= 10 && h < 19;
    var clock = ist.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    dot.classList.toggle('is-open', open);
    label.textContent = open ? 'Studio open · ' + clock + ' IST · fast replies' : 'Studio closed · ' + clock + ' IST · we reply next working day';
  }
  status();
  setInterval(status, 30000);

  update();
})();
