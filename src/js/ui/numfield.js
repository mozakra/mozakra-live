/**
 * حقل رقم حر: المستخدم يكتب الرقم بنفسه، وفيه − / + واختيارات سريعة جنبه.
 * مفيش سقف مخفي: أي رقم بين min و max مقبول، والرقم اللي عدّى حد التنبيه
 * بيظهر تحته تنبيه بس ومش بيتمنع.
 */
import { esc, qs } from './dom.js';
import { t } from './i18n.js';

/** HTML الحقل: لابل + [−][رقم][+] + اختيارات سريعة + مكان التنبيه */
export function numField(o) {
  const presets = (o.presets || []).map(function (v) {
    return '<button type="button" class="numf-p' + (Number(o.value) === Number(v) ? ' on' : '') +
      '" data-nf-set="' + esc(o.name) + '" data-nf-v="' + esc(String(v)) + '">' + esc(String(v)) + '</button>';
  }).join('');
  return '<div class="frow-col" data-nf-wrap="' + esc(o.name) + '">' +
    '<span class="frow-l">' + esc(o.label) + '</span>' +
    '<div class="numf">' +
      '<button type="button" class="numf-b" data-nf-step="' + esc(o.name) + '" data-nf-d="-1" aria-label="−">−</button>' +
      '<input class="numf-i" type="number" inputmode="numeric" pattern="[0-9]*" min="' + o.min +
        '" max="' + o.max + '" step="' + (o.step || 1) + '" value="' + esc(String(o.value)) +
        '" data-nf-inp="' + esc(o.name) + '">' +
      '<button type="button" class="numf-b" data-nf-step="' + esc(o.name) + '" data-nf-d="1" aria-label="+">+</button>' +
      (o.unit ? '<span class="numf-u">' + esc(o.unit) + '</span>' : '') +
    '</div>' +
    (presets ? '<div class="numf-pres">' + presets + '</div>' : '') +
    '<div class="numf-warn" data-nf-warn="' + esc(o.name) + '"></div>' +
  '</div>';
}

/**
 * ربط الحقول: spec = { periods: {min, max, warnAbove, warnText}, ... }
 * onChange(name, value) بيتنادى بعد أي تغيير مقبول.
 */
export function mountNumFields(root, spec, onChange) {
  root.addEventListener('input', function (e) {
    const inp = e.target.closest('[data-nf-inp]');
    if (!inp) return;
    apply(root, spec, inp.getAttribute('data-nf-inp'), inp.value, false, onChange);
  });
  // لو المستخدم مسح الرقم وخرج من الحقل، نرجّعه للحد الأدنى
  root.addEventListener('blur', function (e) {
    const inp = e.target.closest('[data-nf-inp]');
    if (!inp) return;
    apply(root, spec, inp.getAttribute('data-nf-inp'), inp.value, true, onChange);
  }, true);
  root.addEventListener('click', function (e) {
    const b = e.target.closest('[data-nf-set],[data-nf-step]');
    if (!b) return;
    const name = b.getAttribute('data-nf-set') || b.getAttribute('data-nf-step');
    const inp = qs('[data-nf-inp="' + name + '"]', root);
    if (!inp) return;
    const d = b.getAttribute('data-nf-d');
    const next = d ? Number(inp.value || 0) + Number(d) : Number(b.getAttribute('data-nf-v'));
    apply(root, spec, name, next, true, onChange);
  });
}

/** تثبيت القيمة داخل الحدود، تحديث الاختيار السريع، وإظهار التنبيه لو عدّى */
function apply(root, spec, name, raw, force, onChange) {
  const c = spec[name] || {};
  let v = Math.round(Number(raw));
  if (!isFinite(v)) {
    if (!force) return;
    v = c.min || 0;
  }
  // لو الرقم عدّى الحد، بنقصّه بس بنقول للمستخدم ليه
  let clipped = '';
  if (force && v < c.min) { v = c.min; clipped = 'min'; }
  if (v > c.max) { v = c.max; clipped = 'max'; }
  const inp = qs('[data-nf-inp="' + name + '"]', root);
  if (inp && String(v) !== inp.value) inp.value = String(v);
  const warn = qs('[data-nf-warn="' + name + '"]', root);
  if (warn) {
    if (clipped === 'max') warn.textContent = t('d.maxWarn', { n: c.max });
    else if (clipped === 'min') warn.textContent = t('d.minWarn', { n: c.min });
    else warn.textContent = (c.warnAbove && v > c.warnAbove) ? (c.warnText || '') : '';
  }
  Array.prototype.forEach.call(root.querySelectorAll('[data-nf-set="' + name + '"]'), function (p) {
    p.classList.toggle('on', Number(p.getAttribute('data-nf-v')) === v);
  });
  onChange(name, v);
}
