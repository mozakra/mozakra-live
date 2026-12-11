/**
 * كل عمليات الحساب: تسجيل، دخول، خروج، استرجاع باسورد.
 * Supabase Auth هو المسؤول، ومفيش أي باسورد بيعدي على كودنا أو بيتخزن عنده.
 */
import { requireDb, humanError } from '../lib/supabase.js';
import { CONFIG } from '../lib/config.js';

/** رابط الرجوع بعد تأكيد الإيميل أو استرجاع الباسورد (نفس الصفحة) */
function backUrl() {
  return window.location.origin + window.location.pathname;
}

/**
 * توحيد رقم الواتس لصيغة E.164 (الداتابيز بترفض أي صيغة تانية).
 * الافتراضي مصر (+20): 01012345678 -> +201012345678، و002010... -> +2010...
 */
export function normalizePhone(raw) {
  let s = String(raw || '').replace(/[^0-9+]/g, '');
  if (s.indexOf('00') === 0) s = '+' + s.slice(2);
  if (s.charAt(0) === '0') s = '+20' + s.slice(1);
  else if (s.charAt(0) !== '+') s = (s.indexOf('20') === 0 ? '+' : '+20') + s;
  return s;
}

/** الرقم بصيغة سليمة؟ (نفس شرط الداتابيز) */
export function phoneValid(phone) {
  return /^\+[1-9][0-9]{7,14}$/.test(phone);
}

/** الرقم متسجل عند حد تاني؟ (دالة على السيرفر، شغالة للزائر) */
export async function whatsappTaken(phone) {
  const sb = requireDb();
  const { data, error } = await sb.rpc('whatsapp_taken', { p_whatsapp: phone });
  if (error) throw new Error(humanError(error));
  return data === true;
}

/** إنشاء حساب جديد: إيميل وباسورد واسم وواتس (الاسم والواتس هما اللي الـtrigger بيقراهم) */
export async function signUp(email, password, fullName, whatsapp) {
  const sb = requireDb();
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, whatsapp: whatsapp }, emailRedirectTo: backUrl() }
  });
  if (error) throw new Error(humanError(error));
  return data; // لو تأكيد الإيميل مفعّل، مفيش session هنا
}

/** تسجيل دخول */
export async function signIn(email, password) {
  const sb = requireDb();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(humanError(error));
  return data;
}


/**
 * تجهيز جلسة العميل قبل أي راوت: أول نداء بعد الدخول كان بيتبني قبل ما العميل
 * يقرا التوكن من التخزين، فبيستنى ريفريش على الشبكة ويفشل بالـtimeout أول مرة.
 * النداء ده محلي (من غير شبكة) إلا لو التوكن منتهي فعلًا.
 */
export async function warmSession() {
  try {
    const sb = requireDb();
    if (!sb || !sb.auth || !sb.auth.getSession) return;
    await sb.auth.getSession();
  } catch (e) { /* الراوتر هيكمل ويلاقي التوكن من التخزين */ }
}

/** خروج */
export async function signOut() {
  const sb = requireDb();
  const { error } = await sb.auth.signOut();
  if (error) throw new Error(humanError(error));
}

/** إرسال لينك استرجاع الباسورد */
export async function resetPassword(email) {
  const sb = requireDb();
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: backUrl() });
  if (error) throw new Error(humanError(error));
}

/** تعيين باسورد جديد (بعد ما المستخدم يفتح لينك الاسترجاع) */
export async function updatePassword(newPassword) {
  const sb = requireDb();
  const { error } = await sb.auth.updateUser({ password: newPassword });
  if (error) throw new Error(humanError(error));
}

/** هل في جلسة محفوظة على الجهاز؟ قراءة محلية بس، من غير أي نت — عشان الواجهة ترسم فورًا */
export function hasStoredSession() {
  try {
    const ref = (CONFIG.SUPABASE_URL || '').split('//')[1].split('.')[0];
    return !!window.localStorage.getItem('sb-' + ref + '-auth-token');
  } catch (e) { return false; }
}

/** مسح أي توكن جلسة قديم/بايب من التخزين المحلي */
export function clearStoredSession() {
  try {
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf('sb-') === 0 && k.indexOf('auth-token') >= 0) localStorage.removeItem(k);
    });
  } catch (e) {}
}

/** التوكن المحفوظ زي ما هو (من غير أي نداء شبكة) */
function storedToken() {
  try {
    const ref = (CONFIG.SUPABASE_URL || '').split('//')[1].split('.')[0];
    const raw = localStorage.getItem('sb-' + ref + '-auth-token');
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

/** فك الـJWT من غير مكتبة: بنقرا exp وsub بس */
function jwtClaims(token) {
  try {
    const body = String(token || '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(window.atob(body))));
  } catch (e) { return {}; }
}

/**
 * الجلسة الحالية — من غير ما نستنى الشبكة:
 * بنقرا التوكن من localStorage، نفك الـJWT، ولو لسه صالح بنستخدمه على طول.
 * تحديث التوكن (refresh) بيحصل في الخلفية، ومش بيعطّل فتح التطبيق.
 */
export async function currentSession() {
  const t = storedToken();
  const token = t && (t.access_token || (t.currentSession && t.currentSession.access_token));
  if (!token) { return null; }
  const claims = jwtClaims(token);
  const expMs = (claims.exp || 0) * 1000;
  if (expMs && expMs < Date.now()) {
    // بنستنى نتيجة الريفريش: تاب راجع من نوم طويل التوكن بتاعه منتهي بس الريفريش بينجح،
    // فمسح التوكنز قبل ما نشوف النتيجة كان بيطرد المستخدم من غير داعي.
    try {
      const sb = requireDb();
      const r = await sb.auth.refreshSession();
      const s = r && r.data && r.data.session;
      if (s && s.access_token) {
        const c2 = jwtClaims(s.access_token);
        return {
          access_token: s.access_token,
          refresh_token: s.refresh_token,
          expires_at: c2.exp || s.expires_at || 0,
          user: { id: (s.user && s.user.id) || c2.sub, email: (s.user && s.user.email) || c2.email }
        };
      }
    } catch (e) { /* الريفريش نفسه فشل */ }
    clearStoredSession();
    return null;
  }
  return {
    access_token: token,
    refresh_token: t.refresh_token || (t.currentSession && t.currentSession.refresh_token),
    expires_at: claims.exp || 0,
    user: { id: claims.sub, email: claims.email }
  };
}

/** متابعة تغيّر حالة الدخول */
export function onAuthChange(cb) {
  const sb = requireDb();
  // بنمرر نوع الحدث كمان: البداية بتطلق أكتر من حدث (INITIAL_SESSION / SIGNED_IN / TOKEN_REFRESHED)
  const { data } = sb.auth.onAuthStateChange(function (event, session) { cb(session, event); });
  return function () { data.subscription.unsubscribe(); };
}
