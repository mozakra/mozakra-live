/**
 * مكوّنات مشتركة: الهيدر، الشريط السفلي، التوست، الحالة الفاضية، الصورة الرمزية.
 * كلها بترجع HTML نصي، والصور والنصوص بتمر على esc.
 */
import { esc } from './dom.js';
import { t } from './i18n.js';

/**
 * رابط صورة مصغّر: صور سوبا بيز بتتحوّل على السيرفر بدل ما نحمّل الصورة
 * الأصلية (ميجا) في مكان 32px.
 */
export function thumbUrl(url, px) {
  if (!url) return url;
  const marker = '/storage/v1/object/public/';
  if (url.indexOf(marker) < 0) return url;
  const base = url.replace(marker, '/storage/v1/render/image/public/');
  return base + (base.indexOf('?') >= 0 ? '&' : '?') +
    'width=' + px + '&height=' + px + '&resize=cover&quality=80';
}

/** صورة رمزية: صورة لو موجودة، وإلا أول حرف من الاسم */
export function avatar(profile, size) {
  const cls = 'av' + (size === 'lg' ? ' av-lg' : '');
  const name = (profile && profile.full_name) || '?';
  if (profile && profile.avatar_url) {
    const px = size === 'lg' ? 96 : 48;
    return '<img class="' + cls + '" src="' + esc(thumbUrl(profile.avatar_url, px)) + '" alt="' +
      esc(name) + '" width="' + px + '" height="' + px + '" loading="lazy" decoding="async">';
  }
  // مفيش صورة مرفوعة: مفيش دايرة ومفيش حرف. الاسم لوحده كفاية.
  return '';
}

/** هيدر الصفحة: تحية واسم وصورة */
export function header(profile, subtitle) {
  return '<header class="topbar">' +
    '<div class="topbar-txt">' +
      '<div class="greet">' + esc(t('home.hi', { name: (profile && profile.full_name) || '' })) + '</div>' +
      '<div class="sub">' + esc(subtitle || '') + '</div>' +
    '</div>' +
    // الدايرة بتظهر بس لو في صورة مرفوعة فعلًا؛ غير كده الهيدر اسم بس
    ((profile && profile.avatar_url)
      ? '<a href="#/profile" aria-label="' + esc(t('nav.profile')) + '">' + avatar(profile, 'lg') + '</a>'
      : '') +
  '</header>';
}

/** الشريط الليموني اللي فوق (حالة سريعة) */
export function topBand(items) {
  const parts = (items || []).filter(Boolean);
  if (!parts.length) return '';
  return '<div class="topband">' + parts.map(esc).join('<span class="sep">·</span>') + '</div>';
}

/** عنوان ضخم بستايل التصميم: كيكر مونو + رقم كبير */
export function hero(o) {
  const opt = o || {};
  return '<div class="hero">' +
    '<div>' + (opt.num ? '<div class="hero-num">' + esc(opt.num) + '</div>' +
      (opt.numLabel ? '<div class="hero-num-l">' + esc(opt.numLabel) + '</div>' : '') : '') + '</div>' +
    '<div>' + (opt.kicker ? '<div class="hero-kicker' + (opt.kickerMuted ? ' muted' : '') + '">' +
      esc(opt.kicker) + '</div>' : '') +
      '<div class="hero-title">' + esc(opt.title || '') + '.</div></div>' +
  '</div>';
}

/** شريط الأكشن الليموني تحت */
export function actionBar(o) {
  const opt = o || {};
  return '<a class="actionbar" href="' + esc(opt.href || '#') + '">' +
    '<span class="actionbar-i">' + esc(opt.icon || '+') + '</span>' +
    '<span><span class="actionbar-t">' + esc(opt.label || '') + '</span>' +
      (opt.hint ? '<span class="actionbar-h">' + esc(opt.hint) + '</span>' : '') + '</span>' +
  '</a>';
}

/** شريط تنقّل سفلي */
export function nav(active) {
  const items = [
    { id: 'home', href: '#/home', label: t('nav.home') },
    { id: 'sessions', href: '#/sessions', label: t('nav.sessions') },
    { id: 'library', href: '#/library', label: t('nav.library') },
    { id: 'profile', href: '#/profile', label: t('nav.profile') }
  ];
  return '<nav class="nav">' + items.map(function (it) {
    return '<a class="nav-item' + (it.id === active ? ' on' : '') + '" href="' + it.href + '">' +
      esc(it.label) + '</a>';
  }).join('') + '</nav>';
}

/** حالة فاضية برسالة واضحة */
export function empty(title, hint) {
  return '<div class="card empty"><div class="empty-t">' + esc(title) + '</div>' +
    (hint ? '<div class="muted small">' + esc(hint) + '</div>' : '') + '</div>';
}

/** رسالة خطأ قابلة لإعادة المحاولة */
export function errorBox(message) {
  return '<div class="card empty"><div class="empty-t">' + esc(t('common.error')) + '</div>' +
    '<div class="muted small">' + esc(message) + '</div>' +
    '<button class="btn-ghost mt" data-retry="1">' + esc(t('common.retry')) + '</button></div>';
}

/** هيكل تحميل */
export function loading() {
  return '<div class="card empty"><div class="muted small">' + esc(t('common.loading')) + '</div></div>';
}

/** شريط علوي بزرار رجوع */
export function backBar(title, href) {
  return '<div class="backbar"><a class="back" href="' + (href || '#/home') + '">←</a>' +
    '<div class="backbar-t">' + esc(title) + '</div></div>';
}

let toastTimer = null;

/** رسالة قصيرة أسفل الشاشة */
export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    el.classList.remove('on');
    el.hidden = true;
  }, 3200);
}

/**
 * تأكيد داخلي بدل window.confirm (الممنوع في التطبيق كله).
 * بيرجع Promise بيتحل true لو المستخدم أكد، وfalse لو لغى.
 */
export function confirmDialog(message, yesLabelKey) {
  return new Promise(function (resolve) {
    const wrap = document.createElement('div');
    wrap.className = 'confirm';
    wrap.innerHTML = '<div class="confirm-card" role="dialog" aria-modal="true">' +
      '<div class="confirm-t">' + esc(message) + '</div>' +
      '<div class="confirm-btns">' +
        '<button type="button" class="btn-line" data-no>' + esc(t('d.cancel')) + '</button>' +
        '<button type="button" class="btn-danger" data-yes>' + esc(t(yesLabelKey || 'd.outYes')) + '</button>' +
      '</div></div>';
    document.body.appendChild(wrap);
    function done(v) {
      try { document.body.removeChild(wrap); } catch (e) {}
      resolve(v);
    }
    wrap.querySelector('[data-yes]').addEventListener('click', function () { done(true); });
    wrap.querySelector('[data-no]').addEventListener('click', function () { done(false); });
    wrap.querySelector('[data-no]').focus();
  });
}
