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
  const pend = kind !== 'suspended';
  const title = pend ? t('d.pendTitle') : t('d.suspTitle');
  const note = pend ? t('d.pendNote') : t('d.suspNote');
  const view = {
    html: '<div class="page page--plain statuspage">' +
      '<div class="state-t">' + esc(title) + '</div>' +
      '<div class="state-note">' + esc(note) + '</div>' +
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
