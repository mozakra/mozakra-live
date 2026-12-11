/**
 * حالة الشبكة: بانر هادي بالعربي أول ما النت يقطع، واختفاء لوحده أول ما يرجع.
 * مفيش أي كود تقني ولا كلام إنجليزي بيظهر للمستخدم هنا.
 */
import { esc } from '../ui/dom.js';
import { t } from '../ui/i18n.js';

let bar = null;

/** النت مقطوع دلوقتي؟ */
export function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/** هل الخطأ بتاعه بسبب الشبكة (مش بسبب صلاحيات أو بيانات غلط)؟ */
export function isNetError(err) {
  const m = String((err && (err.message || err)) || '');
  return isOffline() || /Failed to fetch|NetworkError|network|timeout|fetch/i.test(m);
}

/**
 * يركّب بانر الحالة مرة واحدة ويسمع للشبكة.
 * onBack بيتنادى أول ما الاتصال يرجع، عشان الشاشة تتحدّث لوحدها.
 */
export function watchOffline(onBack) {
  if (bar || typeof document === 'undefined') return bar;
  bar = document.createElement('div');
  bar.className = 'netbar';
  bar.setAttribute('role', 'status');
  bar.setAttribute('aria-live', 'polite');
  bar.hidden = true;
  bar.innerHTML = '<span class="netbar-d"></span><span class="netbar-t">' + esc(t('net.offlineBar')) + '</span>';
  document.body.appendChild(bar);
  const paint = function () { bar.hidden = !isOffline(); };
  window.addEventListener('offline', paint);
  window.addEventListener('online', function () {
    paint();
    if (typeof onBack === 'function') onBack();
  });
  paint();
  return bar;
}
