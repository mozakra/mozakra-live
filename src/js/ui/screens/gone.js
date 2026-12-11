/**
 * شاشة الجلسة المتمسوحة: اللينك قديم أو الجلسة اتقفلت واتمسحت.
 */
import { esc } from '../dom.js';
import { t } from '../i18n.js';

/**
 * شاشة «مش موجود» عامة: عنوان + سطر توضيحي + زرار رجوع.
 * بتتستخدم للجلسة المتمسوحة وللملف اللي مش موجود.
 */
export function missingView(titleKey, noteKey, href, label) {
  return {
    html: '<div class="page page--plain">' +
      '<div class="state-t">' + esc(t(titleKey)) + '</div>' +
      '<div class="state-note">' + esc(t(noteKey)) + '</div>' +
      '<a class="btn-lemon mt" href="' + esc(href) + '">' + esc(label) + '</a>' +
      '</div>'
  };
}

export function goneView() {
  return {
    html: '<div class="page page--plain">' +
      '<div class="state-t">' + esc(t('d.sessionGone')) + '</div>' +
      '<div class="state-note">' + esc(t('d.sessionGoneNote')) + '</div>' +
      '<a class="btn-lemon mt" href="#/sessions">' + esc(t('nav.sessions')) + '</a>' +
      '</div>'
  };
}
