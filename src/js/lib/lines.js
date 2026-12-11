/**
 * اختيار جملة من بنك الجمل للحظة الحالية.
 *
 * القواعد:
 * - الاسم الأول بس، وملفوف في <bdi> كماركب (مش محارف عزل، لأن esc بيمسحهم).
 * - لو الاسم مش متاح بنستخدم text_no_name مش الجملة اللي فيها {name}.
 * - الاختيار عشوائي، ومفيش جملة تتكرر ورا اللي قبلها (آخر جملة محفوظة في المتصفح).
 * - النص الشرعي بيتعرض زي ما هو بالحرف، والمرجع بيتحط جنبه صغير.
 * - الجمل مؤلَّفة بالعربي المصري، فمش بتتعرض في الواجهة الإنجليزية.
 */
import { esc } from '../ui/dom.js';
import { MIN_BANK } from '../data/lines-min.js';
import { weightedPick, weightOf } from './lines-pick.js';
import { store } from './store.js';

const LAST = 'sesh.line.last';

// البنك الكامل بييجي من lines.json بعد أول رسم (lines-load.js). لحد ما يوصل، المصغّر هو الشغال.
let BANK = MIN_BANK.slice();
// البنك الكامل وصل؟ الدور المحفوظ مابيتلمسش قبل كده (المصغّر مش بنحفظ عليه دورة)
let bankReady = false;

const bankListeners = [];

/** تبديل البنك بالكامل (من lines.json) — بيتشال الكاش بتاع اللحظات المختارة */
export function setBank(rows) {
  if (!rows || !rows.length) return;
  BANK = rows;
  Object.keys(shown).forEach(function (k) { delete shown[k]; });
  // ملاحظة: مابنمسحش الدورات المحفوظة هنا. الدورة اللي اتعملت على المصغّر
  // بتبان غلط في nextLine (الـids مش موجودة في البنك الكامل) وبتتعاد لوحدها،
  // أما دورة البنك الكامل فلازم تفضل عشان الوضع يتحفظ بين الـrefresh.
  bankReady = true;
  bankListeners.forEach(function (cb) { try { cb(); } catch (e) { /* مش هنكسر الرسم */ } });
}

/** لما البنك الكامل يوصل، اللي معروض حاليًا بيتغيّر عشان مايفضلش سطر من المصغّر */
export function onBankChange(cb) {
  bankListeners.push(cb);
  return function () {
    const i = bankListeners.indexOf(cb);
    if (i >= 0) bankListeners.splice(i, 1);
  };
}
// الغرفة بتعيد الرسم كل ثانية: الجملة بتتختار مرة واحدة لكل مفتاح وبتفضل زي ما هي
const shown = {};

function lastId() {
  try { return localStorage.getItem(LAST) || ''; } catch (e) { return ''; }
}

function saveLast(id) {
  try { localStorage.setItem(LAST, id); } catch (e) { /* التخزين ممكن يكون مقفول */ }
}

/** الاسم الأول بس */
export function firstName(full) {
  const parts = String(full || '').trim().split(/\s+/);
  return parts[0] || '';
}

// ===== دَور الجمل (deck) =====
// البنك بيتخلط مرة واحدة لكل لحظة، وبنمشي عليه بالترتيب: مفيش جملة تتكرر
// لحد ما كل جمل اللحظة تخلص، وبعدها بنعيد الخلط. الموضع محفوظ في sessionStorage
// فلو الصفحة اتعملها refresh في نفس الجلسة، بنكمل من نفس المكان بدل ما نرجع للأول.
const DECK = 'sesh.deck.';

function deckRead(moment) {
  try {
    const raw = sessionStorage.getItem(DECK + moment);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || !d.ids || !d.ids.length || typeof d.i !== 'number') return null;
    return d;
  } catch (e) { return null; }
}

function deckWrite(moment, d) {
  try { sessionStorage.setItem(DECK + moment, JSON.stringify(d)); } catch (e) { /* مقفول */ }
}

function poolOf(moment) {
  return BANK.filter(function (l) { return l.moment === moment; });
}

/**
 * خلط مرجّح (Efraimidis–Spirakis): كل جملة بتاخد مفتاح random^(1/weight)
 * وبنرتّب تنازلي. النتيجة: ترتيب عشوائي بيحافظ على أوزان النوع (آية/حديث/بيت)
 * على طول الدورة، بدل سحب عشوائي ممكن يكرر نفس الجملة.
 */
function deckBuild(moment, avoidId) {
  const pool = poolOf(moment);
  const keyed = pool.map(function (l) {
    return { id: l.id, k: Math.pow(Math.random(), 1 / Math.max(0.01, weightOf(l))) };
  });
  keyed.sort(function (a, b) { return b.k - a.k; });
  const ids = keyed.map(function (x) { return x.id; });
  // الجملة اللي لسه ظاهرة ماتبقاش أول واحدة في الدورة الجديدة
  if (avoidId && ids.length > 1 && ids[0] === avoidId) {
    const t = ids[0]; ids[0] = ids[1]; ids[1] = t;
  }
  return { ids: ids, i: 0 };
}

/** الجملة اللي بعدها في الدور — بتحفظ الموضع في sessionStorage */
export function nextLine(moment) {
  const pool = poolOf(moment);
  if (!pool.length) return null;
  // قبل ما البنك الكامل يوصل: سحب مؤقت من المصغّر من غير ما نحفظ دورة،
  // عشان موضع الدور الحقيقي مايتلغبطش كل مرة الصفحة تتحمّل.
  if (!bankReady) {
    const tmp = pool.filter(function (l) { return l.id !== lastId(); });
    return weightedPick(tmp.length ? tmp : pool);
  }
  const idset = {};
  pool.forEach(function (l) { idset[l.id] = 1; });
  let d = deckRead(moment);
  // البنك اتغيّر (مصغّر → كامل): الدورة القديمة مابقتش تنفع
  if (d && !d.ids.every(function (id) { return idset[id]; })) d = null;
  if (!d) d = deckBuild(moment, lastId());
  if (d.i >= d.ids.length) d = deckBuild(moment, lastId());  // خلصت → خلط جديد
  const id = d.ids[d.i++];
  deckWrite(moment, d);
  const line = pool.filter(function (l) { return l.id === id; })[0] || pool[0];
  saveLast(line.id);
  return line;
}

/** موضع الدور الحالي (للتشخيص والاختبار) */
export function deckState(moment) {
  const d = deckRead(moment);
  return d ? { i: d.i, size: d.ids.length } : { i: 0, size: 0 };
}

/** جملة للحظة معيّنة، أو null لو مفيش جمل للحظة دي */
export function lineFor(moment, key) {
  const k = key || moment;
  if (shown[k]) return shown[k];
  const pick = nextLine(moment);
  shown[k] = pick;
  return pick;
}

/**
 * سطر حي في عنصر: بيتغيّر على التايمر ولما الشاشة ترجع ظاهرة،
 * ومش بيتكرر لحد ما بنك اللحظة يخلص.
 */
export function startQuoteRotation(el, momentOf, nameOf, ms) {
  if (!el) return { stop: function () {}, refresh: function () {} };
  const render = function () {
    const line = nextLine(typeof momentOf === 'function' ? momentOf() : momentOf);
    const name = typeof nameOf === 'function' ? nameOf() : nameOf;
    const html = lineCardHtml(line, name);
    if (html) el.innerHTML = html;
  };
  render();
  const id = setInterval(render, ms || 30000);
  const onVis = function () { if (document.visibilityState === 'visible') render(); };
  document.addEventListener('visibilitychange', onVis);
  const offBank = onBankChange(render);
  return {
    refresh: render,
    stop: function () {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
      offBank();
    }
  };
}

/** HTML كارت جملة معيّنة */
export function lineCardHtml(line, name) {
  if (!line || store.lang() !== 'ar') return '';
  const n = firstName(name);
  let body;
  if (line.uses_name && n) {
    // الاسم بيتلف في <bdi> عشان مايتقلبش لو كان لاتيني أو فيه أرقام
    body = line.text.split('{name}').map(esc).join('<bdi class="ln-n">' + esc(n) + '</bdi>');
  } else {
    body = esc(line.text_no_name || line.text.replace(/\{name\}\s*،?\s*/g, ''));
  }
  // مفيش سطر مصدر ولا رقم آية تحت النص — المرجع مش بيتعرض خالص
  // سطر آية بياخد خط النسخ (فيه علامات المصحف)، وغيره بيفضل على خط التطبيق
  const isQuran = !!(line.source && line.source.kind === 'quran');
  // سطر إنجليزي: اتجاه LTR ومتوسّط، وخط لاتيني — مش خط عربي
  const isEn = !!(line.source && line.source.lang === 'en');
  const cls = 'ln-t' + (isQuran ? ' ln-q' : '') + (isEn ? ' ln-en' : '');
  const dir = isEn ? ' dir="ltr"' : '';
  // السطر الإنجليزي بيتعرض وتحته ترجمته العربية (source.ar) — لو مش موجودة، الإنجليزي لوحده
  const ar = isEn ? String((line.source && line.source.ar) || '').trim() : '';
  return '<div class="line-card"><p class="' + cls + '"' + dir + '>' + body + '</p>' +
    (ar ? '<p class="ln-ar" dir="rtl">' + esc(ar) + '</p>' : '') + '</div>';
}

/** جملة محددة بالـid (للسطور اللي لازم تبقى ثابتة، مش عشوائية) */
export function lineById(id, name) {
  const line = BANK.filter(function (l) { return l.id === id; })[0];
  return line ? lineCardHtml(line, name) : '';
}

/** HTML كارت الجملة للحظة الحالية، أو '' لو مفيش جمل للحظة دي */
export function lineHtml(moment, name, key) {
  return lineCardHtml(lineFor(moment, key), name);
}

// الجمل المستخدمة في كل جلسة: الاحتفال بيظهر بعد كل فترة، ومفيش جملة تتكرر في نفس الجلسة
const usedInSession = {};

/**
 * جملة الاحتفال: صيغة اللحظة، ولو استخدمت قبل كده في نفس الجلسة بنختار
 * جملة احتفال تانية لسه ما اتقالتش (البنك فيه جملة واحدة لكل لحظة احتفال).
 */
export function celebrationHtml(sessionId, moment, name) {
  if (store.lang() !== 'ar') return '';
  const key = sessionId || 'session';
  const used = usedInSession[key] || (usedInSession[key] = []);
  const pool = BANK.filter(function (l) { return l.moment === moment; });
  if (!pool.length) return '';
  const unused = pool.filter(function (l) { return used.indexOf(l.id) === -1; });
  let pick = unused.length ? weightedPick(unused) : null;
  if (!pick) {
    const anyCeleb = BANK.filter(function (l) {
      return l.moment.indexOf('celebration') === 0 && used.indexOf(l.id) === -1;
    });
    pick = anyCeleb.length ? weightedPick(anyCeleb) : pool[0];
  }
  used.push(pick.id);
  return lineCardHtml(pick, name);
}

/**
 * لحظة الاحتفال بعد إغلاق الجلسة — بتتحدد من حالة الطالب مش بالعشوائية:
 * أول جلسة خالص ← أول جلسة النهاردة ← هدف الأسبوع ← رجوع بعد انقطاع ← جلسة عادية.
 * stats لازم تكون الحالة *قبل* إغلاق الجلسة دي، وmins الدقايق اللي اتقفلت بيها.
 */
export function celebrationMoment(stats, mins) {
  const s = stats || {};
  const goalMin = (s.goalHours || 20) * 60;
  const last = s.last && s.last.starts_at ? new Date(s.last.starts_at) : null;
  if (!s.sessions) return 'celebration_first_ever';
  const sameDay = Boolean(last) && last.toDateString() === new Date().toDateString();
  if (!sameDay) return 'celebration_first_today';
  if ((s.weekMinutes || 0) + (mins || 0) >= goalMin) return 'celebration_weekly_goal';
  const gapDays = last ? (Date.now() - last.getTime()) / 86400000 : 0;
  if (gapDays >= 3) return 'celebration_return';
  return 'celebration_regular';
}
