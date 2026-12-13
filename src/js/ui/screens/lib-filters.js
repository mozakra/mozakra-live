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
  const seenTerm = {};
  // السنين 4 × قسمين في الداتابيز. لو الطالب له قسم بنفلتر عليه (بالـid الصح)،
  // ولو لسه مالوش قسم بنجمّع بالاسم عشان مايشوفش 8 اختيارات لنفس السنة.
  const myDept = (ctx.me && ctx.me.department_id) || '';
  const scopeDept = state.dept || myDept;
  const seenYear = {};
  tree.forEach(function (y, yi) {
    if (scopeDept && y.department_id !== scopeDept) return;
    const yName = String(y.name || '').trim();
    if (!scopeDept && yName) {
      if (seenYear[yName]) return;   // مكرر بالاسم (مفيش قسم نفلتر عليه)
      seenYear[yName] = true;
    }
    years.push({ id: scopeDept ? y.id : yName, label: String(years.length + 1), sub: yName });
    const inYear = !state.year || (scopeDept ? y.id === state.year : yName === state.year);
    (y.terms || []).forEach(function (tm) {
      const list = tm.subjects || [];
      const tid = String(tm.position || 1);
      // الترم بيتعرض لو عنده مواد فعلًا — مفيش ترم فاضي ولا أسماء ثابتة في الكود
      if (inYear && list.length && !seenTerm[tid]) {
        seenTerm[tid] = true;
        terms.push({ id: tid, label: tm.name || (t('d.term') + ' ' + tid) });
      }
      if (state.term && tid !== state.term) return;
      if (!inYear) return;
      list.forEach(function (s) { subs.push({ id: s.id, label: s.name }); });
    });
  });
  terms.sort(function (a, b) { return Number(a.id) - Number(b.id); });
  subs.sort(function (a, b) { return String(a.label).localeCompare(String(b.label), 'ar'); });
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
    // كل فلتر بيتشال لوحده: علامة × على الزرار نفسه، من غير ما تفتح الشيت
    return '<span class="fdrop-h"><button type="button" class="fdrop' + (on ? ' on' : '') +
      '" data-drop="' + k + '" aria-haspopup="dialog">' +
      '<span class="fdrop-t">' + esc(btnText(k, labels[k], opts[k], state[k])) + '</span>' +
      (on ? '<span class="fdrop-x" data-clear-one="' + k + '" role="button" tabindex="0" aria-label="' +
        esc(t('d.clearOne')) + '">&#215;</span>' : CHEV) +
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
  const list = opts || [];
  // ترم من غير مواد: مبنخترعش اختيارات، بنقول الحقيقة
  const none = (key === 'term' && !list.length)
    ? '<div class="state-note">' + esc(t('d.noTermsHere')) + '</div>' : '';
  wrap.innerHTML = '<div class="sheet-bd" data-x></div><div class="sheet">' +
    '<div class="sheet-t">' + esc(label) + '</div>' +
    row(!value, '', esc(t('d.all'))) + none +
    list.map(function (o) {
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
    b.addEventListener('click', function (ev) {
      // × بتمسح الفلتر ده لوحده، والشيت مابيفتحش
      const x = ev.target && ev.target.closest ? ev.target.closest('[data-clear-one]') : null;
      if (x) { ev.preventDefault(); ev.stopPropagation(); onPick(x.getAttribute('data-clear-one'), ''); return; }
      const k = b.getAttribute('data-drop');
      openSheet(k, labels[k], opts[k], state[k], onPick);
    });
  });
}
