/**
 * bottom sheet بسيط: طبقة معتمة + لوحة بتطلع من تحت.
 * بيتقفل بالضغط على الطبقة أو زرار الإغلاق أو Escape.
 */
import { qs } from './dom.js';

/** HTML اللوحة (بيتحط جوه الصفحة) */
export function sheetHtml(id, title, body, footer) {
  return '<div class="sheet" id="' + id + '" hidden>' +
    '<div class="sheet-veil" data-sheet-close></div>' +
    '<div class="sheet-panel" role="dialog" aria-modal="true">' +
      '<div class="sheet-grab"></div>' +
      '<div class="sheet-head"><span class="sheet-t">' + title + '</span>' +
        '<button type="button" class="sheet-x" data-sheet-close aria-label="close">&#215;</button></div>' +
      '<div class="sheet-body">' + body + '</div>' +
      (footer ? '<div class="sheet-foot">' + footer + '</div>' : '') +
    '</div></div>';
}

/** فتح اللوحة */
export function open(root, id) {
  const el = qs('#' + id, root || document);
  if (!el) return;
  el.hidden = false;
  document.body.classList.add('sheet-open');
  requestAnimationFrame(function () { el.classList.add('on'); });
}

/** قفل اللوحة */
export function close(root, id) {
  const el = qs('#' + id, root || document);
  if (!el) return;
  el.classList.remove('on');
  document.body.classList.remove('sheet-open');
  setTimeout(function () { el.hidden = true; }, 180);
}

/** ربط أزرار الإغلاق + Escape */
export function wire(root, id) {
  const el = qs('#' + id, root || document);
  if (!el) return function () {};
  function onClick(e) {
    if (e.target.closest('[data-sheet-close]')) close(root, id);
  }
  function onKey(e) { if (e.key === 'Escape') close(root, id); }
  el.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  return function () {
    el.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
  };
}
