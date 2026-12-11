/**
 * شبكة أمان للأخطاء: أي خطأ أو promise مرفوض من غير معالج بيتسجل هنا
 * بدل ما يختفي في الكونسول. مفيش إرسال لأي سيرفر خارجي — تسجيل محلي بس،
 * وبنسيب آخر 20 خطأ في الذاكرة عشان أي تشخيص يقدر يقرأهم من window.__seshErrors.
 */

const MAX = 20;
const list = [];

/** تسجيل خطأ واحد بصيغة مقروءة */
export function reportError(err, where) {
  const name = (err && (err.name || err.kind)) || 'Error';
  const msg = String((err && err.message) || err || '');
  const item = { at: new Date().toISOString(), where: where || '', name: name, message: msg.slice(0, 300) };
  list.push(item);
  if (list.length > MAX) list.shift();
  if (window.__seshErrors) window.__seshErrors = list;
  try { console.error('[sesh] ' + (where || 'error') + ':', name + ' — ' + msg.slice(0, 160)); } catch (e) {}
  return item;
}

/** آخر الأخطاء المسجلة */
export function recentErrors() { return list.slice(); }

/** تركيب المستمعين مرة واحدة عند التشغيل */
export function watchErrors() {
  window.__seshErrors = list;
  window.addEventListener('error', function (e) {
    reportError(e.error || new Error(e.message), 'window.onerror');
  });
  window.addEventListener('unhandledrejection', function (e) {
    reportError(e.reason, 'unhandledrejection');
  });
}
