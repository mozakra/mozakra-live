/**
 * شاشات حالة الحساب: مستني موافقة (pending) وموقوف (suspended).
 * شاشة الانتظار فيها اختيار القسم والسنة، لأن الطالب المعلّق مسموح له يعدّل صفه
 * فبنخلص بياناته بدل ما يستنى الموافقة على الفاضي.
 */
import { esc } from '../dom.js';
import { t } from '../i18n.js';

/** خيارات قائمة من [{id,name}] */
function options(list, selected, emptyLabel) {
  let out = '<option value="">' + esc(emptyLabel) + '</option>';
  list.forEach(function (it) {
    out += '<option value="' + esc(it.id) + '"' + (it.id === selected ? ' selected' : '') + '>' +
      esc(it.name) + '</option>';
  });
  return out;
}

/** سنين قسم واحد من الشجرة */
function yearsOf(tree, deptId) {
  return (tree || []).filter(function (y) { return !deptId || y.department_id === deptId; })
    .map(function (y) { return { id: y.id, name: y.name }; });
}

/** فورم القسم/السنة (للمعلّق بس) */
function picker(data) {
  const me = data.me || {};
  const depts = data.departments || [];
  return '<div class="statusform">' +
    '<div class="label">' + esc(t('d.department')) + '</div>' +
    '<select class="inp" id="st-dept">' + options(depts, me.department_id, t('st.pickDept')) + '</select>' +
    '<div class="label mt">' + esc(t('profile.year')) + '</div>' +
    '<select class="inp" id="st-year">' + options(yearsOf(data.tree, me.department_id), me.year_id, t('st.pickYear')) + '</select>' +
    '<button type="button" class="btn-primary btn-block mt" id="st-save">' + esc(t('common.save')) + '</button>' +
    '<div class="state-note" id="st-msg"></div>' +
    '</div>';
}

/**
 * شاشة الحالة.
 * kind: 'pending' أو 'suspended'، data: { me, tree, departments } (اختياري)
 * handlers: { onSignOut, onSave(patch) }
 */
export function statusView(kind, data, handlers) {
  const pend = kind === 'pending';
  const rej = kind === 'rejected';
  const title = pend ? t('d.pendTitle') : (rej ? t('d.rejTitle') : t('d.suspTitle'));
  const note = pend ? t('d.pendNote') : (rej ? t('d.rejNote') : t('d.suspNote'));
  // شكل «غرفة انتظار»: أيقونة ساعة رملية، عنوان، سطر طمأنة، وبعدين باقي البيانات
  const icon = pend ? '<div class="wait-ico" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" ' +
    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M7 3h10M7 21h10"/><path d="M8 3v3.5c0 1.7 4 4 4 4s4-2.3 4-4V3"/>' +
    '<path d="M8 21v-3.5c0-1.7 4-4 4-4s4 2.3 4 4V21"/></svg></div>' : '';
  const view = {
    html: '<div class="page page--plain statuspage">' +
      icon +
      '<div class="state-t">' + esc(title) + '</div>' +
      '<div class="state-note">' + esc(note) + '</div>' +
      (pend ? '<div class="state-note wait-hint">' + esc(t('d.pendHint')) + '</div>' : '') +
      (pend && data && (data.departments || []).length ? picker(data) : '') +
      '<button type="button" class="btn-line mt" data-out-now>' + esc(t('d.signOut')) + '</button>' +
      '</div>'
  };
  view.mount = function (root) {
    const out = root.querySelector('[data-out-now]');
    if (out && handlers && handlers.onSignOut) out.addEventListener('click', handlers.onSignOut);
    const dept = root.querySelector('#st-dept');
    const year = root.querySelector('#st-year');
    const save = root.querySelector('#st-save');
    // تغيير القسم بيعرض سنينه بس
    if (dept && year) {
      dept.addEventListener('change', function () {
        year.innerHTML = options(yearsOf(data.tree, dept.value), '', t('st.pickYear'));
      });
    }
    if (save && handlers && handlers.onSave) {
      save.addEventListener('click', function () {
        const msg = root.querySelector('#st-msg');
        if (!dept.value || !year.value) {
          msg.textContent = t('st.pickBoth');
          return;
        }
        save.disabled = true;
        handlers.onSave({ department_id: dept.value, year_id: year.value }).then(function () {
          msg.textContent = t('st.saved');
          save.disabled = false;
        }).catch(function () {
          msg.textContent = t('st.fail');
          save.disabled = false;
        });
      });
    }
  };
  return view;
}
