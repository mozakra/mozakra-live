/**
 * حسابي (تصميم 06): ساعات المذاكرة، الأرقام، موادّي، وصفوف الإعدادات.
 * التعديل بيفتح فورم في نفس الصفحة، والتحديث بيروح لطبقة الداتا (profiles).
 */
import { esc, qs, busy, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { mode, setMode } from '../../lib/theme.js';
import { saveTheme } from '../../data/profiles.js';
import { streakText, duration } from '../../lib/format.js';
import { toast } from '../components.js';
import { head, bigNum, row, chips, field } from '../design.js';
import { store } from '../../lib/store.js';
import { updateProfile, uploadAvatar } from '../../data/profiles.js';
import { setMe } from '../../lib/profile-cache.js';
import { signOut } from '../../data/auth.js';

/** رقم 01/02 */
/** مواد السنة الدراسية بتاعتي */
function mySubjects(ctx) {
  const year = (ctx.tree || []).filter(function (y) { return y.id === ctx.me.year_id; })[0];
  if (!year) return [];
  const out = [];
  (year.terms || []).forEach(function (term) {
    (term.subjects || []).forEach(function (s) { out.push({ id: s.id, label: s.name }); });
  });
  return out;
}

/** فورم التعديل (بيظهر لما تدوس تعديل): القسم الأول، وبعده سنين القسم بس */
function editForm(ctx) {
  const me = ctx.me;
  const depts = ctx.departments || [];
  const byDept = {};
  (ctx.tree || []).forEach(function (y) {
    const k = y.department_id || '';
    (byDept[k] = byDept[k] || []).push({ id: y.id, name: y.name });
  });
  // مفيش قسم افتراضي: لو المستخدم مختارش قسم قبل كده يفضل فاضي
  const deptId = me.department_id || '';
  // سنين القسم من غير تكرار: نفس الاسم بيتعرض مرة واحدة
  const yearsOf = function (id) {
    const seen = {};
    return (byDept[id] || []).filter(function (y) {
      const k = String(y.name || '').trim();
      if (!k || seen[k]) return false;
      seen[k] = true;
      return true;
    });
  };
  const yearOpts = function (id) {
    // مفيش قسم = مفيش سنين
    if (!id) return '<option value="">—</option>';
    return '<option value="">—</option>' + yearsOf(id).map(function (y, i) {
      return '<option value="' + esc(y.id) + '"' + (me.year_id === y.id ? ' selected' : '') + '>' +
        esc(String(i + 1) + ' · ' + y.name) + '</option>';
    }).join('');
  };
  return '<form id="profile-form" class="hidden" style="margin:10px 0 6px">' +
    field(t('profile.name'), '<input name="name" maxlength="60" value="' + esc(me.full_name) + '">') +
    field(t('d.department'), '<select name="dept">' +
      '<option value=""' + (deptId ? '' : ' selected') + '>—</option>' + depts.map(function (d) {
      return '<option value="' + esc(d.id) + '"' + (deptId === d.id ? ' selected' : '') + '>' +
        esc(d.name) + '</option>';
    }).join('') + '</select>') +
    field(t('profile.year'), '<select name="year">' + yearOpts(deptId) + '</select>') +
    field(t('profile.gender'), '<select name="gender">' +
      '<option value=""' + (me.gender ? '' : ' selected') + '>—</option>' +
      '<option value="m"' + (me.gender === 'm' ? ' selected' : '') + '>' + esc(t('profile.genderMale')) + '</option>' +
      '<option value="f"' + (me.gender === 'f' ? ' selected' : '') + '>' + esc(t('profile.genderFemale')) + '</option>' +
    '</select>') +
    '<label class="btn-line mt" for="avatar-inp">' + esc(t('profile.avatar')) + '</label>' +
    '<input id="avatar-inp" type="file" accept="image/*" class="hidden">' +
    '<button class="btn-lemon mt" type="submit" data-save disabled>' + esc(t('profile.save')) + '</button>' +
    '</form>';
}

/** الشاشة */
export function view(ctx) {
  const me = ctx.me;
  const st = ctx.stats || { files: 0, sessions: 0, streak: 0, minutes: 0, weekMinutes: 0, goalHours: 20 };
  const subs = mySubjects(ctx);
  const year = (ctx.tree || []).filter(function (y) { return y.id === me.year_id; })[0];
  const deptId = me.department_id || (year ? year.department_id : '');
  let dept = ((ctx.departments || []).filter(function (d) { return d.id === deptId; })[0] || {}).name || '';
  // لو القسم مش في قايمة الأقسام، بندوّر عليه في الشجرة قبل ما نكتب «—»
  if (!dept && deptId) {
    dept = ((ctx.tree || []).filter(function (n) { return n.id === deptId; })[0] || {}).name || '';
  }
  if (!dept && year && year.department_id) {
    dept = ((ctx.tree || []).filter(function (n) { return n.id === year.department_id; })[0] || {}).name || '';
  }
  // الأقسام لسه ما وصلتش؟ منكتبش «—» (الطالب يفتكر إن الحفظ ضاع) — بنسيبها فاضية لحد ما توصل
  const deptsReady = Array.isArray(ctx.departments) && ctx.departments.length > 0;
  const deptTxt = dept || (deptsReady ? '—' : '');

  const html = '<div class="page">' +
    // صندوق «هدف الأسبوع 20 ساعة» اتشال بقرار شامل، والسلسلة بقت عنصر مستقل
    '<div class="streakrow">' + esc(t('d.streak', { n: streakText(st.streak) })) + '</div>' +
    // العنوان فوق والرقم تحته: على 1280 كانوا على سطر واحد والمسافة بينهم بتقرب لصفر
    head('', t('profile.title')) +
    '<div class="prof-total">' + bigNum(duration(st.minutes || 0), t('d.totalHours'), 'txt') + '</div>' +
    '<div class="stats">' +
      '<div class="stat"><div class="stat-n">' + esc(String(st.files)) + '</div>' +
        '<div class="stat-l">' + esc(t('d.files')) + '</div></div>' +
      '<div class="stat"><div class="stat-n">' + esc(String(st.sessions)) + '</div>' +
        '<div class="stat-l">' + esc(t('d.sessionsDone')) + '</div></div>' +
      '<div class="stat"><div class="stat-n">' + esc(String(st.streak)) + '</div>' +
        '<div class="stat-l">' + esc(t('d.days')) + '</div></div>' +
    '</div>' +
    (subs.length ? '<div class="section">' + esc(t('d.subjects')) + '</div>' +
      chips('sub', subs.slice(0, 6).map(function (s) { return { id: s.id, label: s.label }; })) : '') +
    row({ title: t('d.department'), action: '<span class="muted small" data-dept-val="1">' + esc(deptTxt) + '</span>' }) +
    row({ title: t('d.nameAndPhoto'), action: '<button type="button" class="link-v" data-edit="1">' +
      esc(t('d.edit')) + '</button>' }) +
    // المظهر: فاتح/داكن — بيتحفظ على الحساب لو العمود موجود، وفي المتصفح على طول
    row({ title: t('d.theme'), action: '<button type="button" class="link-v" data-theme="1">' +
      esc(mode() === 'dark' ? t('d.themeDark') : t('d.themeLight')) + '</button>' }) +
    row({ title: t('d.notifications'), action: '<button type="button" class="link-v" data-notify="1">' +
      (store.notify() ? t('d.on') : t('d.off')) + '</button>' }) +
    // سطر واحد للخروج: كان فيه عنوان «اطلع من الحساب» وزرار «خروج» تحت بعض بنفس المعنى
    row({ title: '', action: '<button type="button" class="link-v" data-out="1">' + esc(t('d.signOut')) + ' &#8592;</button>' }) +
    editForm(ctx) +
    '<div class="confirm" id="out-confirm" hidden><div class="confirm-card">' +
      '<div class="confirm-t">' + esc(t('d.outConfirm')) + '</div>' +
      '<div class="confirm-btns">' +
        '<button type="button" class="btn-line" data-out-no>' + esc(t('d.cancel')) + '</button>' +
        '<button type="button" class="btn-danger" data-out-yes>' + esc(t('d.outYes')) + '</button>' +
      '</div></div></div>' +
    '</div>';

  return { html: html, mount: function (root) { mount(root, ctx); } };
}

/** ربط الأحداث */
function mount(root, ctx) {
  const form = qs('#profile-form', root);
  // زرار الحفظ مقفول لحد ما الاسم يتكتب
  const saveBtn = qs('[data-save]', form);
  const nameInp = qs('input[name="name"]', form);
  const syncSave = function () {
    if (saveBtn) saveBtn.disabled = !(nameInp && nameInp.value.trim());
  };
  if (nameInp) nameInp.addEventListener('input', syncSave);
  syncSave();
  const deptSel = qs('select[name="dept"]', form);
  const yearSel = qs('select[name="year"]', form);
  deptSel.addEventListener('change', function () {
    // byDept لازم يتبني جوه المستمع: yearsOf معرّفة جوه editForm ومش في نطاق mount
    const byDept = {};
    (ctx.tree || []).forEach(function (y) {
      const k = y.department_id || '';
      (byDept[k] = byDept[k] || []).push({ id: y.id, name: y.name });
    });
    const seen = {};
    const list = (byDept[deptSel.value] || []).filter(function (y) {
      const k = String(y.name || '').trim();
      if (!k || seen[k]) return false;
      seen[k] = true;
      return true;
    });
    yearSel.innerHTML = '<option value="">—</option>' + list.map(function (y, i) {
      return '<option value="' + esc(y.id) + '">' + esc(String(i + 1) + ' · ' + y.name) + '</option>';
    }).join('');
  });
  qs('[data-edit]', root).addEventListener('click', function () {
    form.classList.toggle('hidden');
  });
  // جاي من كارت «ناقص نعرف قسمك وسنتك»؟ الفورم يتفتح لوحده
  try {
    if (sessionStorage.getItem('sesh.openEdit') === '1') {
      sessionStorage.removeItem('sesh.openEdit');
      form.classList.remove('hidden');
      setTimeout(function () { form.scrollIntoView({ block: 'center' }); }, 60);
    }
  } catch (e) {}
  // تبديل المظهر: بيتطبّق فورًا، وبيتحفظ على الحساب لو العمود موجود
  const themeBtn = qs('[data-theme]', root);
  if (themeBtn) themeBtn.addEventListener('click', function () {
    const next = mode() === 'dark' ? 'light' : 'dark';
    setMode(next);
    themeBtn.textContent = next === 'dark' ? t('d.themeDark') : t('d.themeLight');
    saveTheme(next).catch(function () { /* فشل الحفظ: الشكل اتغيّر على الشاشة، والقراءة الجاية من الحساب هي الحكم */ });
  });
  qs('[data-notify]', root).addEventListener('click', function () {
    store.setNotify(!store.notify());
    ctx.reload();
  });
  // تسجيل الخروج: مفيش خروج على طول، لازم تأكيد (والإلغاء هو الافتراضي)
  const dialog = qs('#out-confirm', root);
  qs('[data-out]', root).addEventListener('click', function () {
    dialog.hidden = false;
    qs('[data-out-no]', dialog).focus();
  });
  qs('[data-out-no]', dialog).addEventListener('click', function () { dialog.hidden = true; });
  qs('[data-out-yes]', dialog).addEventListener('click', async function () {
    try { await signOut(); location.hash = '#/auth'; } catch (err) { toast(safeMsg(err)); }
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn = qs('button[type="submit"]', form);
    busy(btn, true);
    let saved = null;
    // الحفظ لوحده: أي خطأ هنا هو خطأ حفظ فعلاً
    try {
      saved = await updateProfile({
        full_name: form.name.value.trim(),
        department_id: form.dept.value || null,
        year_id: form.year.value || null,
        gender: form.gender.value || null
      });
    } catch (err) { toast(safeMsg(err)); busy(btn, false); return; }
    // النجاح: نحدّث الكاش فورًا (كان بيفضل «—» لحد reload كامل)،
    // وإعادة الرسم بتحصل برة try الحفظ عشان مايتعرضش «حصل خطأ غير متوقع» بعد نجاح
    try { if (saved) setMe(saved); } catch (err2) { /* الكاش مش حرج */ }
    toast(t('profile.saved'));
    busy(btn, false);
    // الشاشة تتحدث في مكانها على طول: الفورم يقفل وصف «القسم» ياخد القيمة الجديدة،
    // من غير ما نستنى إعادة رسم كاملة (كانت بتترمي لو حصلت أسرع من فاصل الرندر)
    try {
      if (saved) {
        form.classList.add('hidden');
        const cell = qs('[data-dept-val]', root);
        const d = ((ctx.departments || []).filter(function (x) { return x.id === saved.department_id; })[0] || {}).name;
        if (cell && d) cell.textContent = d;
        const note = root.querySelector('.state-note');
        const yr = (saved.years && saved.years.name) || '';
        if (note) note.textContent = [saved.full_name, d || '', yr].filter(Boolean).join(' · ');
      }
    } catch (err4) { /* تحديث الشاشة مش حرج */ }
    try { ctx.reload(); } catch (err3) { /* إعادة الرسم مش خطأ حفظ */ }
  });

  const inp = qs('#avatar-inp', root);
  inp.addEventListener('change', async function () {
    if (!inp.files[0]) return;
    toast(t('common.loading'));
    try {
      const saved = await uploadAvatar(inp.files[0]);
      try { if (saved) setMe(saved); } catch (e2) {}
      toast(t('profile.saved'));
    } catch (err) { toast(safeMsg(err)); return; }
    try { ctx.reload(); } catch (e3) {}
  });
}
