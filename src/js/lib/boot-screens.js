/**
 * شاشات الحالة الأولى: دخول، تحميل، خطأ شبكة، إعداد ناقص.
 * كلها بترسم HTML جاهز وبترجع عنصر يتركّب على #app.
 */
import { t } from '../ui/i18n.js';
import { esc } from '../ui/dom.js';
import { loadingHtml, errorHtml } from '../ui/screens/loading.js';
import * as authScreen from '../ui/screens/auth.js';

/** شاشة الدخول/التسجيل/الاسترجاع */
export function authHtml(mode) {
  return authScreen.view(mode || 'signin');
}

/** شاشة تحميل واضحة */
export function loading() {
  return loadingHtml();
}

/** خطأ شبكة + زرار جرب تاني */
export function netError(kind, stuck) {
  return errorHtml(kind, stuck);
}

/** إعدادات ناقصة (مفاتيح Supabase) */
export function setup() {
  return '<div class="auth-wrap"><div class="auth-card card">' +
    '<div class="auth-logo">' + esc(t('app.name')) + '</div>' +
    '<div class="empty-t">' + esc(t('common.setupTitle')) + '</div>' +
    '<div class="muted small">' + esc(t('common.setupBody')) + '</div></div></div>';
}
