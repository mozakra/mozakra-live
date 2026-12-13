/**
 * قواعد البحث الموحّدة في التطبيق كله (الجلسات والمكتبة وأي خانة بحث).
 * نفس القواعد: مش بتفرق بين حروف كبيرة وصغيرة، ولا بين العربي والإنجليزي،
 * وبتشيل التشكيل والتطويل، وبتوحّد الألف والياء والتاء المربوطة،
 * والمسافات الزيادة بتتجاهل — وكل كلمة في البحث لازم تكون موجودة.
 */

/** تطبيع نص للمقارنة */
export function norm(v) {
  return String(v == null ? '' : v)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')        // تشكيل + تطويل
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')   // أ إ آ ٱ ← ا
    .replace(/\u0649/g, '\u064A')                          // ى ← ي
    .replace(/\u0629/g, '\u0647')                          // ة ← ه
    .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
    .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** كلمات البحث بعد التطبيع */
export function searchWords(q) {
  const n = norm(q);
  return n ? n.split(' ').filter(Boolean) : [];
}

/** هل النص فيه كل كلمات البحث؟ (فاضي = مطابقة) */
export function matchText(hay, q) {
  const w = searchWords(q);
  if (!w.length) return true;
  const h = norm(hay);
  return w.every(function (x) { return h.indexOf(x) > -1; });
}

/** نص البحث الجاهز للسيرفر: مسافات واحدة وبحد أقصى ٨٠ حرف */
export function cleanQuery(q) {
  return String(q == null ? '' : q).replace(/\s+/g, ' ').trim().slice(0, 80);
}
