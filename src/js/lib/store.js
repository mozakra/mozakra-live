/**
 * حالة بسيطة للعرض: اللغة والوضع الليلي والمستخدم الحالي.
 * مفيش أي بيانات منتجات هنا؛ دي حاجات تخص المتصفح بس.
 */
import { CONFIG } from './config.js';
import { effective, apply } from './theme.js';

const KEY = 'mozakra.ui.v1';
let state = null;

/** تحميل التفضيلات من المتصفح */
export function loadUi() {
  if (state) return state;
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { state = null; }
  if (!state) state = { theme: 'dark', lang: CONFIG.DEFAULT_LANG, notify: true };
  if (state.theme !== 'light') state.theme = 'dark';
  if (state.lang !== 'en') state.lang = CONFIG.DEFAULT_LANG;
  return state;
}

/** حفظ التفضيلات */
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(loadUi())); } catch (e) {}
}

/** تطبيق اللغة والاتجاه والوضع على الصفحة */
export function applyUi() {
  const s = loadUi();
  const html = document.documentElement;
  html.setAttribute('lang', s.lang);
  html.setAttribute('dir', s.lang === 'en' ? 'ltr' : 'rtl');
  // مفيش data-theme خلاص: السكين واللون بيتحكموا من lib/theme.js في مكان واحد
  apply(effective());
}

export const store = {
  lang: function () { return loadUi().lang; },
  theme: function () { return loadUi().theme; },
  setLang(l) { loadUi().lang = l === 'en' ? 'en' : 'ar'; save(); applyUi(); },
  setTheme(t) { loadUi().theme = t === 'dark' ? 'dark' : 'light'; save(); applyUi(); },
  notify: function () { return loadUi().notify !== false; },
  setNotify(on) { loadUi().notify = Boolean(on); save(); }
};
