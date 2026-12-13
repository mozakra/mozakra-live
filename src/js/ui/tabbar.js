/**
 * شريط التنقّل: 4 تبويبات بأيقونات واضحة (house / calendar-clock / library / sliders / user).
 * ثابت تحت الشاشة على الموبايل والتابلت، وبيظهر كسايدبار على اللاب.
 */
import { t } from './i18n.js';
import { toPath } from '../lib/nav.js';

/** الأيقونات: نفس مسارات Lucide، بحجم 22 وخط 1.8 */
const ICONS = {
  home: '<path d="M3 10.4 12 3l9 7.4"/><path d="M5.5 9.4V20.5h13V9.4"/><path d="M10 20.5v-5h4v5"/>',
  sessions: '<rect x="3" y="5" width="18" height="16" rx="2"/>' +
    '<path d="M8 3v4M16 3v4M3 11h18"/><circle cx="12" cy="15.5" r="2.6"/>' +
    '<path d="M12 14.2v1.5l1 .8"/>',
  library: '<path d="M4 4.5h4.5V20H4z"/><path d="M10.5 4.5H15V20h-4.5z"/>' +
    '<path d="M17 5.6 20 19.4"/>',
  filter: '<path d="M4 7h9M17 7h3M4 17h4M12 17h8"/>' +
    '<circle cx="15" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  profile: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.4-4 4-6 7.5-6s6.1 2 7.5 6"/>'
};

/** الأيقونة كـSVG */
export function icon(name) {
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
}

/** التبويبات الأربعة (الفلتر مش تبويب، بقى لوحة من هيدر الجلسات) */
export function tabs() {
  return [
    { id: 'home', href: toPath('/home'), label: t('nav.home'), icon: 'home' },
    { id: 'sessions', href: toPath('/sessions'), label: t('nav.sessions'), icon: 'sessions' },
    { id: 'library', href: toPath('/library'), label: t('nav.library'), icon: 'library' },
    { id: 'profile', href: toPath('/profile'), label: t('nav.profile'), icon: 'profile' }
  ];
}

/** شريط التنقّل السفلي (موبايل/تابلت) */
export function tabbar(active) {
  return '<nav class="tabbar">' + tabs().map(function (it) {
    return '<a class="tab' + (it.id === active ? ' on' : '') + '" href="' + it.href + '">' +
      icon(it.icon) + '<span>' + it.label + '</span></a>';
  }).join('') + '</nav>';
}

/** نفس التبويبات في السايدبار (لاب) */
export function railNav(active) {
  return '<nav class="rail-nav">' + tabs().map(function (it) {
    return '<a class="rail-link' + (it.id === active ? ' on' : '') + '" href="' + it.href + '">' +
      '<span class="rail-ic">' + icon(it.icon) + '</span><span>' + it.label + '</span></a>';
  }).join('') + '</nav>';
}
