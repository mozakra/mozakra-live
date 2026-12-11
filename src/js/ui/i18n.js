/**
 * ترجمة الواجهة: العربي أساس والإنجليزي اختياري.
 * النصوص نفسها في i18n.ar.js و i18n.en.js (الأساس) و i18n.design.js (شاشات التصميم).
 */
import { store } from '../lib/store.js';
import { AR } from './i18n.ar.js';
import { EN } from './i18n.en.js';
import { DESIGN_AR, DESIGN_EN } from './i18n.design.js';

/** القاموسين مدمجين مرة واحدة: الأساس + نصوص التصميم */
const FULL_AR = Object.assign({}, AR, DESIGN_AR);
const FULL_EN = Object.assign({}, EN, DESIGN_EN);

/** ترجمة مفتاح، مع تعويض {placeholders} */
export function t(key, vars) {
  const dict = store.lang() === 'en' ? FULL_EN : FULL_AR;
  let out = dict[key] || FULL_AR[key] || key;
  if (vars) {
    Object.keys(vars).forEach(function (k) {
      out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
    });
  }
  return out;
}
