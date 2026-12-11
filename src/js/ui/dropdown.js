/**
 * dropdown مخصص بدل <select> بتاع المتصفح: خلفية سودا، حدود رفيعة، النص أبيض،
 * المختار ليمون، ظل خفيف، وبيفتح تحت الحقل. مستخدم في كل شاشة فيها اختيار.
 */
import { esc } from './dom.js';
import { t } from './i18n.js';

const CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

/** بلوك الاختيار: label + زرار + قايمة مخفية */
export function dd(name, label, options, value, placeholder) {
  const hit = (options || []).filter(function (o) { return o.id === value; })[0];
  const shown = hit ? hit.label : (placeholder || t('d.pick'));
  return '<div class="dd" data-dd="' + esc(name) + '" data-val="' + esc(value || '') + '">' +
    '<button type="button" class="dd-btn' + (hit ? ' has' : '') + '" aria-haspopup="listbox" aria-expanded="false">' +
      '<span class="dd-t">' + esc(shown) + '</span>' + CHEV +
    '</button>' +
    '<div class="dd-panel" role="listbox" hidden>' +
      (options || []).map(function (o) {
        return '<button type="button" class="dd-o' + (o.id === value ? ' on' : '') +
          '" role="option" data-o="' + esc(o.id) + '">' + esc(o.label) + '</button>';
      }).join('') +
    '</div></div>';
}

/** ربط كل الاختيارات في الشاشة: فتح/قفل، اختيار، وتحديث النص */
export function mountDropdowns(root, onChange) {
  Array.prototype.forEach.call(root.querySelectorAll('[data-dd]'), function (box) {
    const btn = box.querySelector('.dd-btn');
    const panel = box.querySelector('.dd-panel');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      const open = !panel.hidden;
      closeAll(root);
      panel.hidden = open;
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      box.classList.toggle('open', !open);
    });
    Array.prototype.forEach.call(panel.querySelectorAll('.dd-o'), function (o) {
      o.addEventListener('click', function (e) {
        e.stopPropagation();
        const val = o.getAttribute('data-o');
        box.setAttribute('data-val', val);
        box.querySelector('.dd-t').textContent = o.textContent;
        btn.classList.add('has');
        Array.prototype.forEach.call(panel.querySelectorAll('.dd-o'), function (x) { x.classList.remove('on'); });
        o.classList.add('on');
        panel.hidden = true;
        box.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        if (onChange) onChange(box.getAttribute('data-dd'), val, box);
      });
    });
  });
  document.addEventListener('click', function () { closeAll(root); });
}

/** قفل كل القوايم المفتوحة */
function closeAll(root) {
  Array.prototype.forEach.call(root.querySelectorAll('[data-dd]'), function (b) {
    const p = b.querySelector('.dd-panel');
    if (p) p.hidden = true;
    b.classList.remove('open');
    const btn = b.querySelector('.dd-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
}

/** قيمة اختيار معيّن */
export function ddValue(root, name) {
  const box = root.querySelector('[data-dd="' + name + '"]');
  return box ? box.getAttribute('data-val') || '' : '';
}
