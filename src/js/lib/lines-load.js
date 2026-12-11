/**
 * تحميل البنك الكامل بعد أول رسم — مش blocking.
 * مهلة 2 ثانية، محاولة واحدة، مفيش spinner. لو الملف مجاش، المصغّر المدمج بيفضل شغال ونسكت.
 */
import { setBank } from './lines.js';

const TIMEOUT = 2000;
// البنك محفوظ في المتصفح مع رقم البناء: بيتحمّل مرة واحدة، وبعد كده بييجي من
// localStorage على طول (47KB مش بيتنزّلوا كل زيارة). أي بناء جديد = مفتاح جديد.
const STORE = 'sesh.lines.bank';

function fromStore() {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || d.v !== __BUILD__ || !Array.isArray(d.rows) || !d.rows.length) return null;
    return d.rows;
  } catch (e) { return null; }
}

function toStore(rows) {
  try {
    localStorage.setItem(STORE, JSON.stringify({ v: __BUILD__, rows: rows }));
  } catch (e) { /* التخزين مقفول أو اتملى: بنكمل من غير كاش */ }
}

function load() {
  const cached = fromStore();
  if (cached) { setBank(cached); return; }
  const url = 'lines.json?v=' + encodeURIComponent(__BUILD__);
  let done = false;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(function () {
    if (done) return;
    done = true;
    if (ctl) ctl.abort();
  }, TIMEOUT);
  fetch(url, ctl ? { signal: ctl.signal } : undefined)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (done || !data) return;
      done = true;
      clearTimeout(timer);
      const rows = Array.isArray(data) ? data : (data.lines || []);
      if (rows.length) { setBank(rows); toStore(rows); }
    })
    .catch(function () { /* مفيش نت أو الملف مش موجود: المصغّر كفاية */ });
}

/** نستنى أول رسم بعد، وبعدها نحمّل في وقت الفراغ */
export function loadLines() {
  function later() {
    if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 200);
  }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
}
