/**
 * إضافة مادة من لوحة الأدمن بالتسلسل: القسم → السنة → الترم → اسم المادة.
 * كل اختيار بيفلتر اللي بعده، ومفيش اختيارات فاضية، والاختيار الجديد بيظهر
 * في المكتبة وفي شاشة إنشاء الجلسة فورًا بعد الحفظ (ctx.reloadTree).
 */
import { esc, qs, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { addSubject } from '../../data/catalog.js';

/** سنوات القسم */
function yearsOf(ctx, deptId) {
  return (ctx.tree || []).filter(function (y) { return y.department_id === deptId; });
}

/** ترمات السنة */
function termsOf(ctx, yearId) {
  const y = (ctx.tree || []).filter(function (x) { return x.id === yearId; })[0];
  return y ? (y.terms || []) : [];
}

/** سيلكت واحد */
function sel(name, label, items, value) {
  // أول اختيار فاضي بـ placeholder — مفيش اختيار تلقائي
  return '<div class="frow"><span class="frow-l">' + esc(label) + '</span>' +
    '<span class="frow-v"><select data-as="' + name + '">' +
    '<option value=""' + (value ? '' : ' selected') + '>' + esc(t('d.pick')) + '</option>' +
    items.map(function (it) {
      return '<option value="' + esc(it.id) + '"' + (it.id === value ? ' selected' : '') + '>' +
        esc(it.label) + '</option>';
    }).join('') + '</select><span class="chev">&#8250;</span></span></div>';
}

/** اختيارات قسم/سنة/ترم حسب الحالة */
function slots(ctx, st) {
  const depts = (ctx.departments || []).map(function (d) { return { id: d.id, label: d.name }; });
  const years = yearsOf(ctx, st.dept).map(function (y, i) { return { id: y.id, label: String(i + 1) + ' · ' + y.name }; });
  const terms = termsOf(ctx, st.year).map(function (tm, i) { return { id: tm.id, label: String(i + 1) + ' · ' + tm.name }; });
  return {
    dept: sel('dept', t('d.department'), depts, st.dept),
    // السنة مش بتظهر غير لما يختار قسم، والترم مش بيظهر غير لما يختار سنة
    year: !st.dept ? '' : (years.length ? sel('year', t('d.year'), years, st.year)
      : '<div class="form-err">' + esc(t('d.noYears')) + '</div>'),
    term: !st.year ? '' : (terms.length ? sel('term', t('d.term'), terms, st.term)
      : '<div class="form-err">' + esc(t('d.noTerms')) + '</div>')
  };
}

/** الحالة الابتدائية */
function initState(ctx) {
  // كل حاجة فاضية: المستخدم يختار القسم بعدين السنة بعدين الترم
  return { dept: '', year: '', term: '' };
}

/** الفورم */
export function panelHtml(ctx) {
  const st = initState(ctx);
  const s = slots(ctx, st);
  return '<div class="card mt" id="add-subj">' +
    '<div class="section">' + esc(t('admin.quickSubject')) + '</div>' +
    '<div id="as-slots">' + s.dept + s.year + s.term + '</div>' +
    '<div class="frow"><span class="frow-l">' + esc(t('d.subjectName')) + '</span>' +
      '<span class="frow-v"><input id="as-name" maxlength="80" placeholder="' +
      esc(t('d.subjectName')) + '"></span></div>' +
    '<div id="as-msg"></div>' +
    '<button type="button" class="btn-lemon mt" data-as-save disabled>' +
      esc(t('d.addSubjectBtn')) + '</button>' +
    '</div>';
}

/** ربط الفورم: كاسكيد + حفظ */
export function mountPanel(root, ctx, after) {
  const st = initState(ctx);
  /** الزرار مقفول لحد ما القسم والسنة والترم والاسم يتحددوا يدويًا */
  function syncSave() {
    const btn = qs('[data-as-save]', root);
    if (!btn) return;
    const name = qs('#as-name', root);
    const ready = Boolean(st.dept && st.year && st.term && name && name.value.trim());
    btn.disabled = !ready;
    btn.setAttribute('aria-disabled', ready ? 'false' : 'true');
  }

  function repaint() {
    const s = slots(ctx, st);
    qs('#as-slots', root).innerHTML = s.dept + s.year + s.term;
    syncSave();
  }
  root.addEventListener('change', function (e) {
    const s = e.target.closest('[data-as]');
    if (!s) return;
    const k = s.getAttribute('data-as');
    st[k] = s.value;
    // أي تغيير في الأب بيفضّي اللي تحته
    if (k === 'dept') { st.year = ''; st.term = ''; }
    if (k === 'year') { st.term = ''; }
    repaint();
  });
  const nm = qs('#as-name', root);
  if (nm) nm.addEventListener('input', syncSave);
  syncSave();

  qs('[data-as-save]', root).addEventListener('click', async function (e) {
    const name = qs('#as-name', root).value.trim();
    const msg = qs('#as-msg', root);
    msg.innerHTML = '';
    if (!name) { msg.innerHTML = '<div class="form-err">' + esc(t('d.subjectName')) + '</div>'; return; }
    if (!st.term) { msg.innerHTML = '<div class="form-err">' + esc(t('d.noTerms')) + '</div>'; return; }
    e.currentTarget.disabled = true;
    try {
      await addSubject(st.term, name);
      toast(t('d.subjectAdded'));
      after();
    } catch (err) {
      msg.innerHTML = '<div class="form-err">' + esc(safeMsg(err)) + '</div>';
      e.currentTarget.disabled = false;
    }
  });
}
