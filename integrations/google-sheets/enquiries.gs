/**
 * Strive Vision — website enquiries → Google Sheet
 *
 * Receives the enquiry the tour guide collects (js/guide.js) and adds it as a row
 * to the sheet this script is attached to. Optionally emails the team for each one.
 * Free: runs on Google Apps Script with your own Google account.
 *
 * Setup: see README.md in this folder.
 */

// Who gets an email for each new enquiry. Leave '' for no email.
const NOTIFY_EMAIL = '';

const SHEET_NAME = 'Enquiries';
const HEADERS = ['Received', 'Name', 'Phone', 'Email', 'Services', 'Start', 'Details', 'Source', 'Page'];
const MAX_PER_HOUR = 60; // simple flood guard: extra enquiries in the same hour are ignored

function doPost(e) {
  const p = (e && e.parameter) || {};

  // Bots that fill every field (the site always sends this one empty)
  if (p.website) return reply({ ok: true });

  const name = clean(p.name, 120);
  const phone = clean(p.phone, 40);
  if (name.length < 2 || phone.replace(/\D/g, '').length < 7) {
    return reply({ ok: false, error: 'Name and phone are required' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (tooMany()) return reply({ ok: false, error: 'Too many enquiries, try again later' });

    const sheet = getSheet();
    const row = [
      new Date(),
      name,
      phone,
      clean(p.email, 160),
      clean(p.services, 300),
      clean(p.timeline, 80),
      clean(p.details, 1000),
      clean(p.source, 60),
      clean(p.page, 300),
    ];
    sheet.appendRow(row);

    if (NOTIFY_EMAIL) {
      const body = HEADERS.map(function (h, i) { return h + ': ' + (i === 0 ? row[0].toString() : row[i]); }).join('\n');
      const mail = {
        to: NOTIFY_EMAIL,
        subject: 'New website enquiry: ' + name,
        body: body + '\n\nOpen the sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
      };
      if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row[3])) mail.replyTo = row[3];
      MailApp.sendEmail(mail);
    }
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Visiting the web app URL in a browser shows this: a quick way to check it is live.
function doGet() {
  return reply({ ok: true, service: 'Strive Vision enquiries' });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

// Trim, cap the length, and stop text that starts with = + - @ being run as a formula
function clean(value, max) {
  let s = String(value == null ? '' : value).trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function tooMany() {
  const props = PropertiesService.getScriptProperties();
  const hour = Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  const key = 'count_' + hour;
  const n = Number(props.getProperty(key) || 0) + 1;
  props.setProperty(key, String(n));
  // tidy up old counters
  props.getKeys().forEach(function (k) { if (k.indexOf('count_') === 0 && k !== key) props.deleteProperty(k); });
  return n > MAX_PER_HOUR;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
