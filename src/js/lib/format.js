/**
 * تنسيقات العرض: الوقت والمدة والأرقام.
 * كل النصوص هنا بتتبع اللغة الحالية (ar أو en).
 */
import { store } from './store.js';

const LOC = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' };
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** كل الأرقام عربية-هندية في الواجهة العربي، ولاتينية في الإنجليزي */
/** الأرقام لاتينية في كل التطبيق، والفاصل والاتجاه بس هما العربي */
export function arNum(value) {
  const n = Number(value);
  // أرقام كبيرة: فاصل آلاف بدل رقم طويل ملزوق (1250 -> 1,250)
  if (isFinite(n) && Math.abs(n) >= 10000) return n.toLocaleString('en-US');
  return String(value);
}

/** يوم نسبي: النهاردة / امبارح / اسم اليوم */
export function relDay(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((b - a) / 86400000);
  if (store.lang() === 'en') {
    if (diff === 0) return 'today';
    if (diff === 1) return 'yesterday';
    return d.toLocaleDateString('en-GB', { weekday: 'long' });
  }
  if (diff === 0) return 'النهاردة';
  if (diff === 1) return 'امبارح';
  return d.toLocaleDateString(LOC.ar, { weekday: 'long' });
}

/** أيام متتالية بصيغة عربية صحيحة (١ يوم / ٢ يومين / ٣ أيام) */
export function streakText(n) {
  const k = Math.max(0, Math.round(n));
  if (store.lang() === 'en') return k + (k === 1 ? ' day streak' : ' day streak');
  // الواحد والاتنين بالكلمة: «يوم متتالي» و«يومين متتاليين»، مش «1 يوم متتالي»
  if (k === 1) return 'يوم متتالي';
  if (k === 2) return 'يومين متتاليين';
  return arNum(k) + ' ' + unitAr(k, 'يوم متتالي', 'يومين متتاليين', 'أيام متتالية', 'يوم متتالي');
}

/** لابل «أيام ورا بعض» صح: الرقم بيتعرض لوحده، فاللابل بيتغيّر مع العد
 *  يوم ورا بعض / يومين ورا بعض / أيام ورا بعض */
export function daysRowLabel(n) {
  const k = Math.max(0, Math.round(n));
  if (store.lang() === 'en') return k === 1 ? 'day in a row' : 'days in a row';
  if (k === 1) return 'يوم ورا بعض';
  if (k === 2) return 'يومين ورا بعض';
  if (k >= 3 && k <= 10) return 'أيام ورا بعض';
  return 'يوم ورا بعض';
}

/** ساعات بصيغة عربية صحيحة (١ ساعة / ٣ ساعات) */
export function hoursText(n) {
  const k = Math.max(0, Math.round(n));
  if (store.lang() === 'en') return k + 'h';
  // «ساعة» و«ساعتين» من غير رقم، زي باقي العدّادات
  if (k === 1) return 'ساعة';
  if (k === 2) return 'ساعتين';
  return arNum(k) + ' ' + unitAr(k, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
}

/** جمع عربي صحيح: دقيقة/دقيقتين/دقايق/دقيقة */
function unitAr(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return few;
  return many;
}

/** اللغة الحالية للعرض */
function loc() { return LOC[store.lang()] || LOC.ar; }

/** ساعة 12 ساعة بالعربي: «2:40 م» (من غير صفر قبل الساعة، وص/م عشان مفيش لبس) */
export function t12(d) {
  const date = d instanceof Date ? d : new Date(d);
  let h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const ap = h < 12 ? 'ص' : 'م';
  const h12 = h % 12 || 12;
  return h12 + ':' + m + ' ' + ap;
}

/** ساعة زي 8:30 م / 8:30 PM */
export function clock(iso) {
  if (!iso) return '';
  const out = new Date(iso).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' });
  return arNum(out);
}

/** يوم زي الأحد 12 أكتوبر */
export function dayLabel(iso) {
  if (!iso) return '';
  return arNum(new Date(iso).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }));
}

/** مدة بالدقايق → «ساعة و17 دقيقة» / «1h 17m» */
export function duration(minutes) {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (store.lang() === 'en') {
    if (h && r) return h + 'h ' + r + 'm';
    if (h) return h + 'h';
    return r + 'm';
  }
  // الواحد والاتنين بالكلمة من غير رقم: «ساعة و30 دقيقة» مش «1 ساعة و30 دقيقة»
  const hours = h ? (h <= 2 ? unitAr(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')
    : arNum(h) + ' ' + unitAr(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')) : '';
  // الدقايق لوحدها لازم يبان معاها الرقم: «1 دقيقة» مش «دقيقة»
  const mins = r ? (h ? (r <= 2 ? unitAr(r, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة')
    : arNum(r) + ' ' + unitAr(r, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'))
    : arNum(r) + ' ' + unitAr(r, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة')) : '';
  if (hours && mins) return hours + ' و' + mins;
  return hours || mins || '0 دقيقة';
}

/** مدة بالساعات والدقايق بأرقام لاتينية: «ساعتين و50 دقيقة» */
export function durText(minutes) {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (store.lang() === 'en') {
    if (h && r) return h + 'h ' + r + 'm';
    return h ? h + 'h' : r + 'm';
  }
  // «ساعة و30 دقيقة» مش «1 ساعة»، و«3 ساعات» مش «3 ساعة»
  const hp = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + ' ساعات';
  const mp = r === 1 ? 'دقيقة' : r === 2 ? 'دقيقتين' : (r >= 3 && r <= 10 ? r + ' دقايق' : r + ' دقيقة');
  if (h && r) return hp + ' و' + mp;
  if (h) return hp;
  return r ? mp : '0 دقيقة';
}

/** «فاضل 25 دقيقة» / «in 25m» */
export function untilLabel(iso) {
  const diff = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (diff <= 0) return store.lang() === 'en' ? 'started' : 'بدأت';
  return store.lang() === 'en' ? 'in ' + duration(diff) : 'بعد ' + duration(diff);
}

/** حجم الملف بشكل مقروء */
/** حجم بالعربي: 15 ميجا / 800 كيلو */
export function sizeAr(n) {
  const mb = n / 1048576;
  if (mb >= 1) return arNum(Math.round(mb * 10) / 10) + ' ميجا';
  return arNum(Math.round(n / 1024)) + ' كيلو';
}

/** وحدات لاتينية جوه نص عربي: لازم تتعزل وإلا السطر بيتقلب (KB 343)
 *  LRI/PDI = U+2066/U+2069، عزل بدون ما يغيّر النص الظاهر */
function iso(s) { return '\u2066' + s + '\u2069'; }

export function bytes(n) {
  if (!n) return '';
  const mb = n / (1024 * 1024);
  if (mb >= 1) return iso(mb.toFixed(1) + ' MB');
  return iso(Math.max(1, Math.round(n / 1024)) + ' KB');
}

/** نسبة مئوية 0..100 */
export function pct(part, total) {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((part / total) * 100)));
}

/** عدد + اسم بصيغة عربية صحيحة: 1 ملف / 2 ملفين / 3 ملفات / 11 ملف */
export function countOf(n, kind) {
  const raw = Number(n);
  // قيمة مش رقم (جاية ناقصة من السيرفر) ما تتطبعش «NaN» في الكارت
  if (!isFinite(raw)) return '';
  const k = Math.max(0, Math.round(raw));
  const words = {
    file: ['ملف', 'ملفين', 'ملفات', 'ملف'],
    subject: ['مادة', 'مادتين', 'مواد', 'مادة'],
    session: ['جلسة', 'جلستين', 'جلسات', 'جلسة'],
    period: ['فترة', 'فترتين', 'فترات', 'فترة'],
    break: ['راحة', 'راحتين', 'راحات', 'راحة'],
    minute: ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة']
  };
  const w = words[kind] || ['', '', '', ''];
  if (store.lang() === 'en') {
    return k + ' ' + (kind === 'file' ? (k === 1 ? 'file' : 'files')
      : kind === 'subject' ? (k === 1 ? 'subject' : 'subjects')
      : kind === 'period' ? (k === 1 ? 'period' : 'periods')
      : kind === 'break' ? (k === 1 ? 'break' : 'breaks')
      : kind === 'minute' ? (k === 1 ? 'minute' : 'minutes')
      : (k === 1 ? 'session' : 'sessions'));
  }
  // الواحد في العربي بيتكتب بالكلمة مش بالرقم: «راحة واحدة» / «ملف واحد»
  if (k === 1) return w[0] + (kind === 'file' ? ' واحد' : ' واحدة');
  // الاثنين بالكلمة زي الواحد: «فترتين» مش «2 فترتين» (ونفس الحال لكل الأنواع)
  if (k === 2) return unitAr(k, w[0], w[1], w[2], w[3]);
  return arNum(k) + ' ' + unitAr(k, w[0], w[1], w[2], w[3]);
}
