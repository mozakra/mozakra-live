/**
 * شاشة الدخول والتسجيل واسترجاع الباسورد.
 * كل العمليات بتروح لـ js/data/auth.js، والشاشة بتعرض النتيجة بس.
 */
import { esc, qs, busy, dupKind } from '../dom.js';
import { t } from '../i18n.js';
import { signIn, signUp, resetPassword, updatePassword, normalizePhone, phoneValid } from '../../data/auth.js';
import { go } from '../../lib/nav.js';

/** الشاشة: mode = signin | signup | reset | recover */
export function view(mode) {
  const html = '<div class="auth-wrap"><div class="auth-card card">' +
    '<div class="auth-logo">' + esc(t('app.name')) + '</div>' +
    '<div class="auth-t">' + esc(titleFor(mode)) + '</div>' +
    '<div id="auth-msg"></div>' +
    formFor(mode) +
    altFor(mode) +
  '</div></div>';

  return {
    html: html,
    mount: function (root) {
      const form = qs('#auth-form', root);
      if (!form) return;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        submit(mode, root);
      });
    }
  };
}

/** عنوان الشاشة حسب الوضع */
function titleFor(mode) {
  if (mode === 'signup') return t('auth.signUp');
  if (mode === 'reset') return t('auth.reset');
  if (mode === 'recover') return t('auth.newPassword');
  return t('auth.title');
}

/** بعد الدخول: نرجع للينك الجلسة اللي المستخدم كان فاتحه، أو الرئيسية */
function goAfterAuth() {
  let back = '';
  try { back = sessionStorage.getItem('sesh:returnTo') || ''; sessionStorage.removeItem('sesh:returnTo'); } catch (e) {}
  go(back || '#/home');
}

/** حقول الفورم حسب الوضع */
function formFor(mode) {
  let fields = '';
  if (mode === 'signup') {
    fields += field('name', t('auth.name'), 'text', 'name');
    // الواتس: الأدمن بيكلم الطالب عليه، فلازم ياخده في التسجيل
    fields += field('whatsapp', t('auth.whatsapp'), 'tel', 'tel', 'dir="ltr" inputmode="tel" placeholder="+201012345678"');
  }
  if (mode !== 'recover') {
    fields += field('email', t('auth.email'), 'email', 'email');
  }
  if (mode !== 'reset') {
    fields += field('password', t('auth.password'), 'password', mode === 'signin' ? 'current-password' : 'new-password');
  }
  const label = mode === 'signup' ? t('auth.signUp')
    : mode === 'reset' ? t('auth.reset')
    : mode === 'recover' ? t('auth.savePassword')
    : t('auth.signIn');
  return '<form id="auth-form" novalidate>' + fields +
    '<button class="btn-primary btn-block mt" type="submit">' + esc(label) + '</button></form>';
}

/** حقل واحد */
function field(name, label, type, autocomplete, extra) {
  return '<div class="field"><label class="label" for="f-' + name + '">' + esc(label) + '</label>' +
    '<input id="f-' + name + '" name="' + name + '" class="inp" type="' + type + '" ' +
    'autocomplete="' + autocomplete + '" ' + (extra || '') + ' required></div>';
}

/** روابط التنقل بين الأوضاع */
function altFor(mode) {
  if (mode === 'signin') {
    return '<div class="auth-alt"><a href="#/signup">' + esc(t('auth.noAccount')) + '</a>' +
      ' · <a href="#/reset">' + esc(t('auth.forgot')) + '</a></div>';
  }
  return '<div class="auth-alt"><a href="#/auth">' + esc(t('auth.haveAccount')) + '</a></div>';
}

/** تنفيذ العملية وعرض النتيجة */
async function submit(mode, root) {
  const btn = qs('#auth-form button', root);
  const msg = qs('#auth-msg', root);
  const val = function (n) { const f = qs('#f-' + n, root); return f ? f.value.trim() : ''; };
  msg.innerHTML = '';
  if ((mode !== 'recover' && !val('email')) || (mode !== 'reset' && !val('password')) ||
      (mode === 'signup' && !val('name'))) {
    msg.innerHTML = '<div class="form-err">' + esc(t('err.required')) + '</div>';
    return;
  }
  // الواتس: نتحقق من الصيغة هنا قبل أي نداء، والرقم المكرر قبل إنشاء الحساب
  let phone = '';
  if (mode === 'signup') {
    phone = normalizePhone(val('whatsapp'));
    if (!phoneValid(phone)) {
      msg.innerHTML = '<div class="form-err">' + esc(t('auth.phoneBad')) + '</div>';
      return;
    }
  }
  busy(btn, true);
  // مهلة: لو الشبكة علّقت من غير ما ترفض، الزرار ميفضلش "..." للأبد.
  // تسجيل الحساب أبطأ من الدخول (بينشئ الحساب وبيبعت إيميل)، فمهلته أطول:
  // 12 ثانية كانت بتخلي الشاشة تقول «الاتصال بطيء» والحساب اتعمل فعلًا،
  // فالطالب يعيد المحاولة ويلاقي «مستخدم بالفعل» وهو مش فاهم.
  const slow = new Promise(function (_, rej) {
    setTimeout(function () { rej(new Error(t('auth.slowNet'))); }, mode === 'signup' ? 30000 : 12000);
  });
  try {
    if (mode === 'signup') {
      // الفحص المسبق للرقم اتشال: whatsapp_taken بقت مرفوضة للزوار،
      // والقيد في الداتا هو الحارس الوحيد. بنطابق على رفض الإنشاء ونقول السبب.
      const res = await Promise.race([signUp(val('email'), val('password'), val('name'), phone), slow]);
      // لو تأكيد الإيميل مقفول، الحساب بيدخل على طول: نروح للرئيسية بدل ما الفورم يفضل زي ما هو
      if (res && res.session) { goAfterAuth(); return; }
      msg.innerHTML = '<div class="form-ok">' + esc(t('auth.checkEmail')) + '</div>';
    } else if (mode === 'signin') {
      await Promise.race([signIn(val('email'), val('password')), slow]);
      goAfterAuth();
      return;
    } else if (mode === 'reset') {
      await Promise.race([resetPassword(val('email')), slow]);
      msg.innerHTML = '<div class="form-ok">' + esc(t('auth.resetSent')) + '</div>';
    } else {
      await Promise.race([updatePassword(val('password')), slow]);
      goAfterAuth();
      return;
    }
  } catch (err) {
    // مهلة تسجيل الحساب: الحساب ممكن يكون اتعمل فعلًا والإيميل بس اللي اتأخر.
    // بنجرب ندخل بنفس البيانات قبل ما نقول للطالب إن فيه مشكلة.
    if (mode === 'signup' && String((err && err.message) || '') === t('auth.slowNet')) {
      try {
        const res = await signIn(val('email'), val('password'));
        if (res && res.session) { goAfterAuth(); return; }
      } catch (e2) { /* الدخول فشل كمان: بنقول للطالب يحاول تاني */ }
    }
    // تكرار رقم أو إيميل: رسالة عربية محددة، مفيش 500 ولا نص قيد خام قدام الطالب
    const dup = dupKind(err);
    const line = dup === 'phone' ? t('auth.phoneTaken')
      : dup === 'email' ? t('auth.emailTaken')
        : dup === 'phoneFormat' ? t('auth.phoneBad')
          : (mode === 'signup' ? t('auth.signupFailed') : err.message);
    msg.innerHTML = '<div class="form-err">' + esc(line) + '</div>';
    busy(btn, false);
    return;
  }
  busy(btn, false);
}
