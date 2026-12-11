/**
 * مكوّنات التصميم النهائي: شريط الحالة، الكيكر، العنوان الضخم، صفوف القوايم،
 * الشرائح، صفوف الحقول، شريط الأكشن، والأيقونات.
 * كلها بترجع HTML نصي، وكل نص بيمر على esc.
 */
import { esc } from './dom.js';
import { store } from '../lib/store.js';

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** أرقام عربية-هندية في الواجهة العربي، ولاتينية في الإنجليزي */
export function num(n) {
  return String(n);
}

/** الشريط الليموني اللي فوق */
export function band(items) {
  const parts = (items || []).filter(Boolean);
  if (!parts.length) return '';
  return '<div class="topband">' +
    parts.map(function (p) { return '<span>' + esc(p) + '</span>'; })
      .join('<span class="sep">·</span>') + '</div>';
}

/** كيكر لاتيني + عنوان ضخم */
export function head(kicker, title, opts) {
  const o = opts || {};
  return '<div class="head">' +
    (kicker ? '<span class="kicker' + (o.violet ? ' violet' : '') + (o.muted ? ' muted' : '') + '">' +
      esc(kicker) + '</span>' : '') +
    '<div class="h1' + (o.small ? ' sm' : '') + (o.cls ? ' ' + o.cls : '') + '">' + esc(title) + '</div></div>';
}

/** رقم ضخم ليموني مع لابل مونو تحته */
export function bigNum(value, label, cls) {
  return '<div><div class="bignum' + (cls ? ' ' + cls : '') + '">' + esc(value) + '</div>' +
    (label ? '<div class="bignum-l">' + esc(label) + '</div>' : '') + '</div>';
}

/** صف: رقم + عنوان/ميتا + عنصر على الجناب (زرار أو لابل) */
export function row(o) {
  const tag = o.href ? 'a' : 'div';
  const attrs = o.href ? ' href="' + esc(o.href) + '"' : '';
  return '<' + tag + ' class="drow"' + attrs + '>' +
    (o.num ? '<span class="drow-n">' + esc(o.num) + '</span>' : '') +
    '<span class="drow-b">' +
      '<span class="drow-t">' + esc(o.title || '') + '</span>' +
      (o.meta ? '<span class="drow-m">' + esc(o.meta) + '</span>' : '') +
    '</span>' +
    (o.tag ? '<span class="drow-tag">' + esc(o.tag) + '</span>' : '') +
    (o.action || '') +
  '</' + tag + '>';
}

/** زرار دايرة (أو مربع ليموني) على جنب الصف */
export function rowBtn(o) {
  const opt = o || {};
  const cls = 'drow-act' + (opt.square ? ' sq' : '') + (opt.violet ? ' violet' : '');
  const attr = opt.attr || '';
  return '<button type="button" class="' + cls + '" ' + attr + '>' + (opt.icon || '+') + '</button>';
}

/** شرائح اختيار: items = [{id,label,on}]، وname بيتبعت في data-chip */
export function chips(name, items) {
  return '<div class="chips">' + (items || []).map(function (it) {
    return '<button type="button" class="chip' + (it.on ? ' on' : '') + '" data-chip="' + esc(name) +
      '" data-val="' + esc(it.id) + '">' + esc(it.label) + '</button>';
  }).join('') + '</div>';
}

/** صف حقل: لابل يمين وقيمة شمال */
export function field(label, inner) {
  return '<div class="frow"><span class="frow-l">' + esc(label) + '</span>' +
    '<span class="frow-v">' + inner + '</span></div>';
}

/** صف حقل بعنوان فوقه (للشرائح والمدخلات العريضة) */
export function fieldCol(label, inner) {
  return '<div class="frow-col"><span class="frow-l">' + esc(label) + '</span>' + inner + '</div>';
}

/** شريط الأكشن الليموني تحت */
export function actionBar(o) {
  const opt = o || {};
  const tag = opt.attr ? 'button' : 'a';
  const attr = opt.attr ? ' type="button" ' + opt.attr : ' href="' + esc(opt.href || '#') + '"';
  return '<' + tag + ' class="actionbar"' + attr + '>' +
    '<span class="ab-txt"><span class="actionbar-t">' + esc(opt.label || '') + '</span>' +
      (opt.hint ? '<span class="actionbar-h">' + esc(opt.hint) + '</span>' : '') + '</span>' +
    (opt.side ? '<span class="actionbar-side">' + esc(opt.side) + '</span>' : '') +
    '<span class="actionbar-i">' + (opt.icon || '+') + '</span>' +
  '</' + tag + '>';
}

/** شريط تقدم رفيع مع سطرين مونو */
export function meter(left, right, percent) {
  return '<div class="meter-row"><span>' + esc(left) + '</span><span>' + esc(right) + '</span></div>' +
    '<div class="meter"><i style="width:' + Math.max(0, Math.min(100, percent || 0)) + '%"></i></div>';
}

/** أيقونة قفل (جلسة مقفولة) — بلون النص، وبتورّث لون الأكسنت من .state-icon */
export function lockIcon() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
    'stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="1.5"/>' +
    '<path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
}

/** أيقونة واي فاي مقطوع (خطأ نت) */
export function offlineIcon() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
    'stroke-linecap="round"><path d="M2 5l20 14"/>' +
    '<path d="M4.5 9.5a13 13 0 0 1 5-2.6"/><path d="M14.5 7.2a13 13 0 0 1 5 2.3"/>' +
    '<path d="M7.5 13a8 8 0 0 1 3-1.4"/><path d="M13.5 11.9a8 8 0 0 1 3 1.1"/>' +
    '<circle cx="12" cy="17.5" r="1.3" fill="currentColor" stroke="none"/></svg>';
}

/** صف جلسة: ساعة كبيرة + تفاصيل عربي صريحة + شيب حالة + اسم صاحبها في سطر */
export function sessionRow(o) {
  const st = o.status || 'soon';
  const chip = st === 'live' ? '<span class="chipst live">' + esc(o.statusText) + '</span>' :
    st === 'off' ? '<span class="chipst off">' + esc(o.statusText) + '</span>' :
    '<span class="chipst soon">' + esc(o.statusText) + '</span>';
  // الشيب جنب العنوان (مش في آخر الصف) لما الشاشة تطلب كده
  const title = '<span class="srow2-t">' + esc(o.title) + '</span>';
  const titleLine = o.inlineStatus ? '<span class="srow2-tl">' + title + chip + '</span>' : title;
  return '<a class="srow2" href="' + esc(o.href || '#') + '">' +
    '<span class="srow2-clock">' + esc(o.clock) + '</span>' +
    '<span class="srow2-b">' +
      titleLine +
      '<span class="srow2-m">' + esc(o.details) + '</span>' +
      (o.goal ? '<span class="srow2-goal">' + esc(o.goal) + '</span>' : '') +
      (o.who ? '<span class="srow2-who">' + esc(o.who) + '</span>' : '') +
    '</span>' + (o.inlineStatus ? '' : chip) +
  '</a>';
}

/** زر عائم صغير لإنشاء جلسة (بيظهر في الرئيسية والجلسات بس) */
/**
 * شريط أكشن ثابت تحت: زر أساسي واحد بعرض الشاشة فوق التاب بار.
 * بيتحط في آخر الصفحة، والصفحة بتاخد padding-bottom عشان مفيش حاجة تتغطى.
 */
export function ctaBar(label, href) {
  return '<div class="ctabar"><a class="cta-btn" href="' + esc(href || '#/new') + '">' +
    esc(label) + '</a></div>';
}

export function fab(href) {
  return '<a class="fab" href="' + esc(href || '#/new') + '" aria-label="+">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></a>';
}
