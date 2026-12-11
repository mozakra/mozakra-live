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
import { weightedPick, pickFromMoment } from './lines-pick.js';
import { store } from './store.js';

const LAST = 'sesh.line.last';

// البنك الكامل بييجي من lines.json بعد أول رسم (lines-load.js). لحد ما يوصل، المصغّر هو الشغال.
let BANK = MIN_BANK.slice();

/** تبديل البنك بالكامل (من lines.json) — بيتشال الكاش بتاع اللحظات المختارة */
export function setBank(rows) {
  if (!rows || !rows.length) return;
  BANK = rows;
  Object.keys(shown).forEach(function (k) { delete shown[k]; });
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

/** جملة للحظة معيّنة، أو null لو مفيش جمل للحظة دي */
export function lineFor(moment, key) {
  const k = key || moment;
  if (shown[k]) return shown[k];
  // السحب مرجّح حسب نوع المصدر، والجملة اللي ظهرت قبل كده بتتشال (مفيش تكرار ورا نفسها)
  const pick = pickFromMoment(BANK, moment, lastId());
  shown[k] = pick;
  saveLast(pick.id);
  return pick;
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
