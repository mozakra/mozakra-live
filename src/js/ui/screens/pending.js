/**
 * شاشات حالة الحساب: مستني موافقة (pending) وموقوف (suspended) ومرفوض (rejected).
 *
 * شاشة الانتظار بترتيب الديزاينر من فوق لتحت:
 *   اسم التطبيق → سطر التوجيه → القسم والسنة → الزرار الأساسي «اتأكد دلوقتي»
 *   → الحفظ كإجراء نصّي اختياري → سطر الحالة → الإيميل المسجّل → وقت المراجعة → خروج.
 * وفي فحص هادي كل 30 ثانية: لو الأدمن وافق وهو قاعد، الشاشة بتتغير لوحدها.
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

/** سطر الإيميل: الإيميل ملفوف في bdi عشان مايتقلبش جوه العربي */
function emailLine(email) {
  const parts = String(t('st.emailLine')).split('{email}');
  return esc(parts[0] || '') + '<bdi dir="ltr">' + esc(email) + '</bdi>' + esc(parts[1] || '');
}

/**
 * شاشة الحالة.
 * kind: 'pending' | 'suspended' | 'rejected'
 * data: { me, tree, departments, email }
 * handlers: { onSignOut, onSave(patch), onCheck() -> me, onApproved() }
 */
export function statusView(kind, data, handlers) {
  const pend = kind === 'pending';
  const rej = kind === 'rejected';
  const me = (data && data.me) || {};
  const email = (data && data.email) || '';
  const tree = (data && data.tree) || [];
  const depts = (data && data.departments) || [];
  const h = handlers || {};

  // موقوف ومرفوض: شاشة توضيحية بسيطة، مفيش فورم
  if (!pend) {
    const title = rej ? t('d.rejTitle') : t('d.suspTitle');
    const note = rej ? t('d.rejNote') : t('d.suspNote');
    const v = {
      html: '<div class="page page--plain statuspage">' +
        '<div class="state-t">' + esc(title) + '</div>' +
        '<div class="state-note">' + esc(note) + '</div>' +
        '<button type="button" class="btn-line mt" data-out-now>' + esc(t('d.signOut')) + '</button>' +
        '</div>'
    };
    v.mount = function (root) {
      const out = root.querySelector('[data-out-now]');
      if (out && h.onSignOut) out.addEventListener('click', h.onSignOut);
    };
    return v;
  }

  // لو كتالوج الأقسام مش متاح (RLS) منعرضش اختيار فاضي
  const hasForm = depts.length > 0;

  const view = {
    html: '<div class="page page--plain statuspage">' +
      '<div class="status-brand">' + esc(t('app.name')) + '</div>' +
      '<div class="status-line">' + esc(t('st.waitLine')) + '</div>' +
      (hasForm ? '<div class="statusform">' +
        '<div class="label">' + esc(t('d.department')) + '</div>' +
        '<select class="inp" id="st-dept">' + options(depts, me.department_id, t('st.pickDept')) + '</select>' +
        '<div class="label mt">' + esc(t('profile.year')) + '</div>' +
        '<select class="inp" id="st-year">' + options(yearsOf(tree, me.department_id), me.year_id, t('st.pickYear')) + '</select>' +
        '</div>' : '') +
      '<button type="button" class="btn-primary btn-block mt" id="st-check">' + esc(t('st.checkNow')) + '</button>' +
      (hasForm ? '<button type="button" class="st-save-link" id="st-save" hidden>' +
        esc(t('common.save')) + '</button>' : '') +
      '<div class="state-note" id="st-msg"></div>' +
      (email ? '<div class="status-email">' + emailLine(email) + '</div>' : '') +
      '<div class="status-time">' + esc(t('st.reviewTime')) + '</div>' +
      '<button type="button" class="st-out" data-out-now>' + esc(t('d.signOut')) + '</button>' +
      '</div>'
  };

  view.mount = function (root) {
    const out = root.querySelector('[data-out-now]');
    if (out && h.onSignOut) out.addEventListener('click', h.onSignOut);

    const dept = root.querySelector('#st-dept');
    const year = root.querySelector('#st-year');
    const check = root.querySelector('#st-check');
    const saveLink = root.querySelector('#st-save');
    const msg = root.querySelector('#st-msg');
    let dirty = false;
    let running = false;

    function labels() {
      if (check) check.textContent = dirty ? t('st.saveAndCheck') : t('st.checkNow');
      if (saveLink) saveLink.hidden = !dirty;
    }
    function setDirty(v) { dirty = v; labels(); }
    labels();

    // تغيير القسم بيعرض سنينه بس
    if (dept && year) {
      dept.addEventListener('change', function () {
        year.innerHTML = options(yearsOf(tree, dept.value), '', t('st.pickYear'));
        setDirty(true);
      });
      year.addEventListener('change', function () { setDirty(true); });
    }

    function save() {
      if (!dept || !year) return Promise.resolve(true);
      if (!dept.value || !year.value) {
        if (msg) msg.textContent = t('st.pickBoth');
        return Promise.resolve(false);
      }
      return h.onSave({ department_id: dept.value, year_id: year.value })
        .then(function () { setDirty(false); return true; })
        .catch(function () { if (msg) msg.textContent = t('st.fail'); return false; });
    }

    function approved() {
      if (msg) msg.textContent = t('st.approved');
      if (check) check.textContent = t('st.approved');
      if (h.onApproved) h.onApproved();
    }

    // «اتأكد دلوقتي»: لو فيه تغيير مش محفوظ، بيحفظه الأول وبيتأكد بعده في ضغطة واحدة
    function checkNow() {
      if (running) return;
      running = true;
      if (check) { check.disabled = true; check.textContent = t('st.checking'); }
      if (msg) msg.textContent = '';
      const first = dirty ? save() : Promise.resolve(true);
      first.then(function (ok) {
        if (!ok) { running = false; if (check) check.disabled = false; labels(); return null; }
        return h.onCheck ? h.onCheck() : null;
      }).then(function (fresh) {
        running = false;
        if (check) check.disabled = false;
        const st = fresh && fresh.status;
        if (st === 'active') { approved(); return; }
        if (st && st !== 'pending') { if (h.onApproved) h.onApproved(); return; }
        labels();
        if (msg) msg.textContent = t('st.stillPending');
      }).catch(function () {
        running = false;
        if (check) check.disabled = false;
        labels();
        if (msg) msg.textContent = t('st.fail');
      });
    }

    if (check) check.addEventListener('click', checkNow);
    if (saveLink) saveLink.addEventListener('click', function () {
      if (msg) msg.textContent = '';
      save();
    });

    // فحص هادي كل 30 ثانية. بيمشي بس والشاشة لسه في الصفحة، فمفيش مؤقت بيفضل شغال.
    function scheduleQuiet() {
      setTimeout(function () {
        if (!document.body.contains(root)) return;
        if (!running && !document.hidden && h.onCheck) {
          h.onCheck().then(function (fresh) {
            const st = fresh && fresh.status;
            if (st && st !== 'pending') approved();
          }).catch(function () { /* فحص صامت: مفيش رسائل */ });
        }
        scheduleQuiet();
      }, 30000);
    }
    scheduleQuiet();
  };

  return view;
}
