/**
 * حسابي (تصميم 06): ساعات المذاكرة، الأرقام، موادّي، وصفوف الإعدادات.
 * التعديل بيفتح فورم في نفس الصفحة، والتحديث بيروح لطبقة الداتا (profiles).
 */
import { esc, qs, busy, safeMsg, dupKind } from '../dom.js';
import { t } from '../i18n.js';
import { mode, setMode } from '../../lib/theme.js';
import { saveTheme } from '../../data/profiles.js';
import { streakText, duration, daysRowLabel } from '../../lib/format.js';
import { toast } from '../components.js';
import { head, bigNum, row, chips, field } from '../design.js';
import { store } from '../../lib/store.js';
import { updateProfile, uploadAvatar, requestDeleteAccount } from '../../data/profiles.js';
import { setMe } from '../../lib/profile-cache.js';
import { signOut, updatePassword, clearStoredSession, normalizePhone, phoneValid } from '../../data/auth.js';
import { requireDb, humanError } from '../../lib/supabase.js';
import { go } from '../../lib/nav.js';

/** حذف الحساب: الشاشة مبنية، والتشغيل مستني دالة delete_my_account على السيرفر */
const DELETE_ACCOUNT_READY = true;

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
  const deptTxt = dept || (deptsReady ? t('d.noDeptYet') : '');
  // الرقم للقراءة: +20 10 9876 5433 — والتخزين بيفضل +201098765433
  const phoneShown = me.whatsapp
    ? String(me.whatsapp).replace(/^(\+\d{2})(\d{2})(\d{4})(\d+)$/, '$1 $2 $3 $4')
    : t('d.addPhone');

  const html = '<div class="page">' +
    // سطر السلسلة المنفصل اتشال: كان بيطلع فوق العنوان كأنه تايه، والكارت التالت بيقولها
    // العنوان فوق والرقم تحته: على 1280 كانوا على سطر واحد والمسافة بينهم بتقرب لصفر
    head('', t('profile.title')) +
    '<div class="prof-total">' + bigNum(duration(st.minutes || 0), t('d.totalHours'), 'txt') + '</div>' +
    '<div class="stats">' +
      '<div class="stat"><div class="stat-n">' + esc(String(st.files)) + '</div>' +
        '<div class="stat-l">' + esc(t('d.files')) + '</div></div>' +
      '<div class="stat"><div class="stat-n">' + esc(String(st.sessions)) + '</div>' +
        '<div class="stat-l">' + esc(t('d.sessionsDone')) + '</div></div>' +
      '<div class="stat"><div class="stat-n">' + esc(String(st.streak)) + '</div>' +
        '<div class="stat-l">' + esc(daysRowLabel(st.streak)) + '</div></div>' +
    '</div>' +
    (subs.length ? '<div class="section">' + esc(t('d.subjects')) + '</div>' +
      chips('sub', subs.slice(0, 6).map(function (s) { return { id: s.id, label: s.label }; })) : '') +
    row({ title: t('d.department'), action: '<span class="muted small" data-dept-val="1">' + esc(deptTxt) + '</span>' }) +
    // رقم الواتس: بيتعرض للقراءة، والتعديل في نفس المكان
    row({ title: t('d.whatsapp'), action:
      '<button type="button" class="link-v" data-phone="1">' +
      esc(phoneShown) + '</button>' }) +
    '<div class="phone-edit" data-phone-edit hidden>' +
      '<input class="inp" id="pf-phone" type="tel" dir="ltr" inputmode="tel" ' +
        'placeholder="+201012345678" value="' + esc(me.whatsapp || '') + '">' +
      '<button type="button" class="btn-line btn-sm" data-phone-save="1">' + esc(t('d.save')) + '</button>' +
      '<div class="form-err" id="pf-phone-msg"></div>' +
    '</div>' +
    row({ title: t('d.nameAndPhoto'), action: '<button type="button" class="link-v" data-edit="1">' +
      esc(t('d.edit')) + '</button>' }) +
    // المظهر: فاتح/داكن — بيتحفظ على الحساب لو العمود موجود، وفي المتصفح على طول
    row({ title: t('d.theme'), action: '<button type="button" class="link-v" data-theme="1">' +
      esc(mode() === 'dark' ? t('d.themeDark') : t('d.themeLight')) + '</button>' }) +
    row({ title: t('d.notifications'), action: '<button type="button" class="link-v" data-notify="1">' +
      (store.notify() ? t('d.on') : t('d.off')) + '</button>' }) +
    // كلمة السر: تغيير من غير إيميل، المستخدم داخل بالفعل
    row({ title: t('d.password'), action: '<button type="button" class="link-v" data-pass="1">' +
      esc(t('d.change')) + '</button>' }) +
    // حذف الحساب: الصف مستخبي لحد ما دالة الحذف تنزل، عشان مفيش زرار بيعمل حاجة وهمية
    '<div id="del-row" hidden>' +
      row({ title: t('d.deleteAccount'), action: '<button type="button" class="link-v link-danger" data-del="1">' +
        esc(t('d.delete')) + '</button>' }) +
    '</div>' +
    // سطر واحد للخروج: كان فيه عنوان «اطلع من الحساب» وزرار «خروج» تحت بعض بنفس المعنى
    row({ title: '', action: '<button type="button" class="link-v" data-out="1">' + esc(t('d.signOut')) + ' &#8592;</button>' }) +
    editForm(ctx) +
    '<form id="pass-form" class="hidden" style="margin:10px 0 6px">' +
      field(t('d.passwordNew'), '<input name="p1" type="password" autocomplete="new-password" maxlength="72">') +
      field(t('d.passwordAgain'), '<input name="p2" type="password" autocomplete="new-password" maxlength="72">') +
      '<button class="btn-lemon mt" type="submit">' + esc(t('profile.save')) + '</button>' +
    '</form>' +
    '<div class="confirm" id="del-confirm" hidden><div class="confirm-card">' +
      '<div class="confirm-t">' + esc(t('d.deleteTitle')) + '</div>' +
      '<div class="confirm-b">' + esc(t('d.deleteBody')) + '</div>' +
      '<div class="confirm-b">' + esc(t('d.deleteBody2')) + '</div>' +
      '<div class="confirm-btns">' +
        '<button type="button" class="btn-line" data-del-no>' + esc(t('d.cancel')) + '</button>' +
        '<button type="button" class="btn-danger" data-del-yes>' + esc(t('d.deleteYes')) + '</button>' +
      '</div></div></div>' +
    '<div class="confirm" id="out-confirm" hidden><div class="confirm-card">' +
      '<div class="confirm-t">' + esc(t('d.outConfirm')) + '</div>' +
      '<div class="confirm-btns">' +
        '<button type="button" class="btn-line" data-out-no>' + esc(t('d.cancel')) + '</button>' +
        '<button type="button" class="btn-danger" data-out-yes>' + esc(t('d.outYes')) + '</button>' +
      '</div></div></div>' +
    '</div>';

  return { html: html, mount: function (root) { mount(root, ctx); } };
}

/**
 * تنزيل بيانات الحساب كملف JSON: الحساب والإحصائيات والجلسات وسجلها والملفات.
 * كل النداءات بصلاحية المستخدم نفسه، فمفيش حاجة بتتقري من غير إذنه.
 * الصف بتاعه اتشال من «حسابي» بقرار من شاميل — الدالة موجودة زي ما هي،
 * وترجيعها سطر واحد: صف «بياناتي» في الشاشة + المستمع بتاعه في mount.
 */
async function exportData(ctx) {
  const sb = requireDb();
  const me = ctx.me;
  // أي جزء فشل = الملف مش كامل: بنرمي بدل ما ننزّل JSON شكله سليم وفيه قوايم فاضية
  const grab = async function (table, col) {
    const { data, error } = await sb.from(table).select('*').eq(col, me.id).limit(5000);
    if (error) throw new Error(humanError(error));
    return data || [];
  };
  let email = '';
  try {
    const u = await sb.auth.getUser();
    email = (u && u.data && u.data.user && u.data.user.email) || '';
  } catch (e) { /* الإيميل مش حرج */ }
  // التلاتة مع بعض مش ورا بعض: كل نداء لوحده بياخد ~3.5 ثانية على شبكة بطيئة
  let rows;
  try {
    rows = await Promise.all([
      grab('sessions', 'owner_id'),
      grab('session_closures', 'owner_id'),
      grab('files', 'uploader_id')
    ]);
  } catch (e) {
    toast(safeMsg(e));
    return;
  }
  const out = {
    exported_at: new Date().toISOString(),
    account: { id: me.id, full_name: me.full_name, email: email },
    stats: ctx.stats || null,
    sessions: rows[0],
    history: rows[1],
    files: rows[2]
  };
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sesh-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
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
  // رقم الواتس: زرار يفتح الحقل، والحفظ بيخزّن الصيغة الدولية زي التسجيل بالحرف
  const phoneBtn = qs('[data-phone]', root);
  const phoneBox = qs('[data-phone-edit]', root);
  const phoneSave = qs('[data-phone-save]', root);
  if (phoneBtn && phoneBox && phoneSave) {
    phoneBtn.addEventListener('click', function () {
      phoneBox.hidden = !phoneBox.hidden;
      if (!phoneBox.hidden) {
        const i = qs('#pf-phone', root);
        if (i) i.focus();
      }
    });
    phoneSave.addEventListener('click', function () {
      const inp = qs('#pf-phone', root);
      const msg = qs('#pf-phone-msg', root);
      if (msg) msg.textContent = '';
      const val = normalizePhone(inp ? inp.value : '');
      // نفس شرط السيرفر: لو الصيغة غلط بنقولها هنا بدل ما نبعت طلب هيرفض
      if (!phoneValid(val)) {
        if (msg) msg.textContent = t('auth.phoneBad');
        return;
      }
      phoneSave.disabled = true;
      updateProfile({ whatsapp: val }).then(function (row) {
        if (row) setMe(row);
        toast(t('profile.saved'));
        go('#/profile');
      }, function (e) {
        phoneSave.disabled = false;
        // نفس قيد السيرفر على الرقم: الرسالة نفسها اللي في التسجيل
        if (msg) {
          const k = dupKind(e);
          msg.textContent = k === 'phone' ? t('auth.phoneTaken')
            : k === 'phoneFormat' ? t('auth.phoneBad') : safeMsg(e);
        }
      });
    });
  }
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
  // كلمة السر: فورم جوه الصفحة، والتحقق هنا قبل أي نداء
  const passForm = qs('#pass-form', root);
  qs('[data-pass]', root).addEventListener('click', function () {
    passForm.classList.toggle('hidden');
    if (!passForm.classList.contains('hidden')) {
      const f = qs('input[name="p1"]', passForm);
      if (f) setTimeout(function () { f.focus(); }, 40);
    }
  });
  passForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const p1 = qs('input[name="p1"]', passForm).value;
    const p2 = qs('input[name="p2"]', passForm).value;
    if (p1.length < 8) { toast(t('d.passwordShort')); return; }
    if (p1 !== p2) { toast(t('d.passwordMismatch')); return; }
    const pbtn = qs('button[type="submit"]', passForm);
    busy(pbtn, true);
    try {
      await updatePassword(p1);
      passForm.reset();
      passForm.classList.add('hidden');
      toast(t('d.passwordChanged'));
    } catch (err) { toast(safeMsg(err)); }
    busy(pbtn, false);
  });
  // حذف الحساب: الصف بيظهر بس لما الدالة تبقى موجودة على السيرفر
  const delRow = qs('#del-row', root);
  if (delRow && DELETE_ACCOUNT_READY) delRow.hidden = false;
  const delDialog = qs('#del-confirm', root);
  const delBtn = qs('[data-del]', root);
  if (delBtn) delBtn.addEventListener('click', function () {
    delDialog.hidden = false;
    qs('[data-del-no]', delDialog).focus();
  });
  qs('[data-del-no]', delDialog).addEventListener('click', function () { delDialog.hidden = true; });
  qs('[data-del-yes]', delDialog).addEventListener('click', async function () {
    const b = qs('[data-del-yes]', delDialog);
    busy(b, true);
    try {
      await requestDeleteAccount();
      // الحذف بيلغي كل جلسات الحساب على السيرفر، فنداء الخروج بالشبكة بعد كده بيفضل معلّق.
      // بنمسح الجلسة من الجهاز ونعيد التحميل، فالمستخدم يلاقي شاشة الدخول على طول.
      clearStoredSession();
      go('#/auth');
      location.reload();
    } catch (err) { toast(safeMsg(err)); busy(b, false); }
  });
  // تسجيل الخروج: مفيش خروج على طول، لازم تأكيد (والإلغاء هو الافتراضي)
  const dialog = qs('#out-confirm', root);
  qs('[data-out]', root).addEventListener('click', function () {
    dialog.hidden = false;
    qs('[data-out-no]', dialog).focus();
  });
  qs('[data-out-no]', dialog).addEventListener('click', function () { dialog.hidden = true; });
  qs('[data-out-yes]', dialog).addEventListener('click', async function () {
    try { await signOut(); go('#/auth'); } catch (err) { toast(safeMsg(err)); }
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
