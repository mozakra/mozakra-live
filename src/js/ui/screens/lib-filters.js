/**
 * فلتر المكتبة: أربع أزرار مضغوطة (القسم / السنة / الترم / المادة) في صف واحد.
 * الأربعة بيدخلوا في 390px من غير أي تمرير أفقي، وكل زرار بيفتح bottom sheet بالاختيارات.
 * الزرار بيعرض القيمة المختارة ("السنة: 2") وإطاره بيبقى ليموني لما يكون فيه اختيار.
 * الاختيارات كلها من الداتابيز (أقسام ← سنين ← ترمات ← مواد) مش ثوابت في الكود.
 */
import { esc } from '../dom.js';
import { t } from '../i18n.js';

const KEYS = ['dept', 'year', 'term', 'subject'];

/** الاختيارات المتاحة لكل فلتر حسب اللي قبله */
export function optionsFor(ctx, state) {
  const depts = (ctx.departments || []).map(function (d) { return { id: d.id, label: d.name }; });
  const tree = ctx.tree || [];
  const years = [];
  const terms = [];
  const subs = [];
  // الداتابيز فيها صفوف سنة مكررة (نفس الاسم بـid مختلف)، فبنجمّع بالاسم:
  // قيمة الفلتر بقت اسم السنة، والتصفية بتقارن بالاسم عشان مواد الصفوف المكررة تظهر كلها
  const seenYear = {};
  tree.forEach(function (y, yi) {
    if (state.dept && y.department_id !== state.dept) return;
    const yName = String(y.name || '').trim();
    if (yName && !seenYear[yName]) {
      seenYear[yName] = true;
      years.push({ id: yName, label: String(years.length + 1), sub: yName });
    }
    (y.terms || []).forEach(function (tm) {
      const inYear = !state.year || yName === state.year;
      // الترم بيتعرض بموضعه (الأول/التاني) مرة واحدة بس، مش صف لكل سنة
      const pos = String(tm.position || 1);
      if (inYear && !terms.some(function (x) { return x.id === pos; })) {
        terms.push({ id: pos, label: tm.name });
      }
      (tm.subjects || []).forEach(function (s) {
        if (state.term && String(tm.position || 1) !== state.term) return;
        if (state.year && yName !== state.year) return;
        subs.push({ id: s.id, label: s.name });
      });
    });
  });
  terms.sort(function (a, b) { return Number(a.id) - Number(b.id); });
  return { dept: depts, year: years, term: terms, subject: subs };
}

/** نص الزرار: اللافتة لوحدها، أو اللافتة + القيمة المختارة */
function btnText(key, label, opts, value) {
  const hit = (opts || []).filter(function (o) { return o.id === value; })[0];
  return hit ? label + ': ' + hit.label : label;
}

/** سهم صغير جوه الزرار (Lucide chevron-down) */
const CHEV = '<svg class="fdrop-c" viewBox="0 0 24 24" width="14" height="14" fill="none" ' +
  'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="m6 9 6 6 6-6"/></svg>';

/** صف الأزرار الأربعة */
export function filtersHtml(opts, state, cls) {
  const labels = { dept: t('d.department'), year: t('d.year'), term: t('d.term'), subject: t('d.subject') };
  return '<div class="fdroprow' + (cls ? ' ' + cls : '') + '">' + KEYS.map(function (k) {
    const on = Boolean(state[k]);
    return '<span class="fdrop-h"><button type="button" class="fdrop' + (on ? ' on' : '') +
      '" data-drop="' + k + '" aria-haspopup="dialog">' +
      '<span class="fdrop-t">' + esc(btnText(k, labels[k], opts[k], state[k])) + '</span>' + CHEV +
      '</button></span>';
  }).join('') + '</div>';
}

/** صف واحد في الشيت: النص + علامة صح للمختار */
function row(selected, id, textHtml) {
  return '<button type="button" class="sheet-o' + (selected ? ' on' : '') + '" data-o="' + esc(id) + '">' +
    '<span class="sheet-l">' + textHtml + '</span>' +
    (selected ? '<span class="sheet-ck" aria-hidden="true">&#10003;</span>' : '') +
    '</button>';
}

/** شيت الاختيارات: بيتقفل بالضغط على الخلفية أو على أي اختيار */
function openSheet(key, label, opts, value, onPick) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.setAttribute('role', 'dialog');
  wrap.innerHTML = '<div class="sheet-bd" data-x></div><div class="sheet">' +
    '<div class="sheet-t">' + esc(label) + '</div>' +
    row(!value, '', esc(t('d.all'))) +
    (opts || []).map(function (o) {
      return row(o.id === value, o.id, esc(o.label) + (o.sub ? ' · ' + esc(o.sub) : ''));
    }).join('') +
    '<button type="button" class="sheet-o sheet-x" data-x>' + esc(t('d.close')) + '</button>' +
    '</div>';
  document.body.appendChild(wrap);
  function close() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
  wrap.addEventListener('click', function (e) {
    if (e.target.closest('[data-x]')) { close(); return; }
    const o = e.target.closest('[data-o]');
    if (!o) return;
    const id = o.getAttribute('data-o');
    close();
    onPick(key, id);
  });
}

/** ربط فتح الشيتات */
export function mountFilters(root, opts, state, onPick) {
  const labels = { dept: t('d.department'), year: t('d.year'), term: t('d.term'), subject: t('d.subject') };
  Array.prototype.forEach.call(root.querySelectorAll('[data-drop]'), function (b) {
    b.addEventListener('click', function () {
      const k = b.getAttribute('data-drop');
      openSheet(k, labels[k], opts[k], state[k], onPick);
    });
  });
}
