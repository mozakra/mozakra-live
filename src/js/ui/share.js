/**
 * لينك الجلسة: بناء اللينك، والنسخ أو المشاركة من الموبايل.
 * لينك واحد ثابت: https://<الموقع>/#/room/<id>
 */
import { toast } from './components.js';
import { t } from './i18n.js';

/** لينك الجلسة المباشر (بيشتغل من بره التطبيق) */
export function sessionLink(id) {
  return location.origin + location.pathname + '#/room/' + id;
}

/** أيقونة مشاركة */
export function shareIcon() {
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 15V4"/><path d="m8 8 4-4 4 4"/><path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/></svg>';
}

/** مشاركة عبر نظام الموبايل لو متاح، وإلا نسخ */
export async function shareSession(id) {
  const url = sessionLink(id);
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Sesh', url: url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return; // المستخدم قفل نافذة المشاركة
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast(t('d.linkCopied'));
  } catch (e) {
    window.prompt(t('d.copyLink'), url);
  }
}

/** ربط كل أزرار المشاركة في شاشة واحدة */
export function mountShare(root) {
  Array.prototype.forEach.call(root.querySelectorAll('[data-share]'), function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      shareSession(b.getAttribute('data-share'));
    });
  });
}
