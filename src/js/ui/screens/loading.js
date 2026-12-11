/**
 * شاشات الحالة: تحميل بهيكل متحرك (تصميم 09)، وخطأ شبكة (تصميم 10).
 * الهدف إن المستخدم يشوف حاجة مفهومة بدل شاشة فاضية في أي لحظة.
 */
import { esc } from '../dom.js';
import { t } from '../i18n.js';
import { band, head, offlineIcon, num } from '../design.js';
import { lastNet } from '../../lib/supabase.js';

/** هيكل صف واحد */
function skRow() {
  return '<div class="sk-row"><span class="sk sk-c"></span>' +
    '<span class="sk-lines"><span class="sk sk-l1"></span><span class="sk sk-l2"></span></span>' +
    '<span class="sk sk-num"></span></div>';
}

/** شاشة تحميل: الشكل النهائي بهيكل مكان البيانات */
export function loadingHtml() {
  return '<div class="page">' +
    band([t('d.syncing'), t('nav.sessions')]) +
    '<div class="headrow">' +
      '<div class="sk sk-block"></div>' +
      head('', t('nav.sessions')) +
    '</div>' +
    skRow() + skRow() + skRow() + skRow() + skRow() +
    '<div class="statebar"><span>' + esc(t('d.syncingBody')) + '</span></div>' +
  '</div>';
}

/**
 * شاشة انقطاع: حالة هادية بالعربي بس. مفيش كود ولا URL ولا تقرير تقني،
 * والزرار بيحاول تاني، والتطبيق كمان بيحاول لوحده أول ما النت يرجع.
 */
export function errorHtml(kind, stuck) {
  // kind: 'offline' (الجهاز نفسه مش متصل) أو 'slow' (النت موجود بس السيرفر مردش في الوقت)
  // الرسالة كانت واحدة في الحالتين وبتقول «النت قطع» والنت سليم.
  const offline = kind !== 'slow';
  const title = offline ? t('net.offlineTitle') : t('net.slowTitle');
  const body = offline ? t('net.offlineBody') : t('net.slowBody');
  const note = offline ? t('net.autoRetry') : t('net.slowNote');
  return '<div class="page">' +
    band([t('d.noNet')]) +
    head('', title) +
    '<div class="state-icon">' + offlineIcon() + '</div>' +
    '<div class="state-t">' + esc(title) + '</div>' +
    '<div class="state-b">' + esc(body) + '</div>' +
    // محاولة تانية ماوصلتش لحاجة (نفس الحالة تاني): الزرار يبقى «رجوع» بدل
    // «جرّب تاني» اللي بيلف على نفس الشاشة من غير ما يغيّر حاجة.
    (stuck
      ? '<a class="btn-line violet state-btn" href="#/sessions">' + esc(t('d.stuckBack')) + '</a>'
      : '<button class="btn-line violet state-btn" type="button" data-retry>&#8635; ' +
        esc(t('d.tryAgain')) + '</button>') +
    '<div class="state-note">' + esc(stuck ? t('d.stuckNote') : note) + '</div>' +
    '</div>';
}
