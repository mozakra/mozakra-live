/**
 * عميل سوبا بيز الوحيد.
 * بنستخدم SDK الرسمي (نسخة ESM) عشان Auth و Realtime و Storage يشتغلوا
 * بالطريقة المعتمدة، ومفيش كود شبكة مكتوب بإيدينا.
 */
import { CONFIG, isConfigured } from './config.js';

// SDK سوبا بيز محمّل محليًا من js/vendor/supabase.js (مفيش CDN خارجي، عشان الموبايل والشبكات الضعيفة)
// مهم: بنجيب الدالة وقت الاستخدام مش وقت تحميل الموديول — عشان لو المكتبة نفسها
// ما اتحملتش (متصفح قديم أو ملف ناقص) الشاشة تفضل شغالة وتقول للمستخدم إيه المشكلة
// بدل ما كل الموديولات تقع مع بعضها وتطلع شاشة فاضية.
let client = null;

/** الدالة الرسمية من المكتبة، أو خطأ مفهوم لو المكتبة مش موجودة */
function createClient() {
  const sdk = window.supabase;
  if (!sdk || typeof sdk.createClient !== 'function') {
    throw new Error('مكتبة سوبا بيز ما اتحملتش على المتصفح ده. جرب تحدّث الصفحة أو تستخدم متصفح أحدث.');
  }
  return sdk.createClient;
}

/** آخر نداء شبكة ونتيجته — بنعرضه في شاشة الخطأ عشان نعرف السبب الحقيقي */
export function lastNet() { return window.__seshNet || null; }

/**
 * fetch بيسجّل كل نداء: الـURL، نوع الخطأ، والوقت.
 * ولو الطلب فشل بـTypeError (شبكة/CORS) بيجرب تاني مرة بطلب بسيط من غير أي هيدر زيادة.
 */
function netFetch(url, options) {
  const started = Date.now();
  const rec = { url: String(url), at: new Date().toISOString(), ok: false, name: '', message: '', tries: 1 };
  window.__seshNet = rec;
  return window.fetch(url, options).then(function (res) {
    rec.ok = res.ok; rec.status = res.status; rec.ms = Date.now() - started;
    return res;
  }, function (err) {
    rec.name = err && err.name; rec.message = String(err && err.message || err); rec.ms = Date.now() - started;
    // إعادة المحاولة للقراءة بس: POST/PATCH/DELETE ممكن يكونوا وصلوا والسيرفر قطع الرد،
    // فتكرارهم بيعمل رسالة شات مكررة أو انضمام مكرر
    const verb = String((options && options.method) || 'GET').toUpperCase();
    if (rec.name !== 'TypeError' || (verb !== 'GET' && verb !== 'HEAD')) throw err;
    // محاولة تانية: نفس الطلب من غير هيدرز زيادة (بعض الشبكات بترفض preflight)
    // نفس الطلب بنفس الهيدرز: إسقاط Content-Type أو Prefer بيكسر أي كتابة على الداتابيز
    const plain = {
      method: (options && options.method) || 'GET',
      headers: Object.assign({}, (options && options.headers) || {}),
      body: options && options.body,
      credentials: options && options.credentials,
      mode: options && options.mode
    };
    rec.tries = 2;
    return window.fetch(url, plain).then(function (res) {
      rec.ok = res.ok; rec.retryOk = true; rec.status = res.status; rec.ms = Date.now() - started;
      return res;
    });
  });
}

/**
 * المستخدم الحالي بكاش: getUser بتضرب الشبكة كل مرة، وكانت بتتنادى 12 مرة
 * في الجلسة الواحدة. الكاش 5 دقايق وبيتمسح عند أي تغيير في الحساب.
 */
let userCache = null;
let userCacheAt = 0;
let userPromise = null;   // الطلب الجاري: أي نداء متوازي بيستناه بدل ما يعمل طلب تاني
let watching = false;
const USER_TTL = 5 * 60 * 1000;

/**
 * الـid الحقيقي للحساب الحالي من الجلسة المحفوظة (من غير شبكة).
 * الكاش بتاع 5 دقايق كان بيرجّع حساب قديم لو المستخدم بدّل حسابه في نفس المتصفح،
 * والكتابة كانت بتروح بـowner_id غلط → 403 من الـRLS.
 */
async function liveUserId(sb) {
  try {
    const s = await sb.auth.getSession();
    const u = s && s.data && s.data.session && s.data.session.user;
    return u && u.id ? u.id : '';
  } catch (e) { return ''; }
}

export async function getAuthUser() {
  const sb = db();
  if (!sb) return { data: { user: null }, error: new Error('مفيش اتصال بقاعدة البيانات') };
  const live = await liveUserId(sb);
  // الكاش مسموح بس لو هو نفس الحساب اللي في الجلسة دلوقتي
  if (userCache && Date.now() - userCacheAt < USER_TTL && (!live || live === userCache.id)) {
    return { data: { user: userCache }, error: null };
  }
  if (userCache && live && live !== userCache.id) { userCache = null; userCacheAt = 0; }
  if (userPromise) return userPromise;
  userPromise = (async function () {
  // النداء اللي بدأ من الـHTML: لو موجود، بنستخدم نتيجته بدل رحلة شبكة تانية.
  const early = (typeof window !== 'undefined') ? window.__seshEarlyUser : null;
  if (early) {
    window.__seshEarlyUser = null;
    const u = await early;
    if (u && u.id && (!live || u.id === live)) {
      userCache = u; userCacheAt = Date.now();
      return { data: { user: u }, error: null };
    }
  }
  const res = await sb.auth.getUser();
  const user = res && res.data && res.data.user;
  if (user) {
    userCache = user; userCacheAt = Date.now();
    if (!watching && sb.auth.onAuthStateChange) {
      watching = true;
      sb.auth.onAuthStateChange(function (ev) {
        if (ev === 'SIGNED_OUT' || ev === 'SIGNED_IN' || ev === 'USER_UPDATED') { userCache = null; userCacheAt = 0; }
      });
    }
  }
  // نداء getUser ممكن يرجع data من غير مستخدم (شبكة اتقطعت أو التوكن اتجدد في نص الطلب).
  // كل الكود بينادي auth.user.id على طول، فلازم نرجّع مستخدم من الجلسة المحفوظة
  // بدل null — وإلا الرفع بيفشل بخطأ غامض من غير أي طلب شبكة.
  let picked = res && res.data && res.data.user;
  if (!picked) {
    try {
      const s = await sb.auth.getSession();
      const u = s && s.data && s.data.session && s.data.session.user;
      if (u && u.id && (!live || u.id === live)) {
        picked = u; userCache = u; userCacheAt = Date.now();
      }
    } catch (e) { /* مفيش جلسة محفوظة: بنرجع اللي عندنا */ }
  }
  return { data: { user: picked || null }, error: (res && res.error) || null };
  })();
  try { return await userPromise; } finally { userPromise = null; }
}

/** مسح الكاش يدويًا (بعد تسجيل خروج أو تغيير الاسم) */
export function clearAuthUser() { userCache = null; userCacheAt = 0; userPromise = null; }

/** بيرجع العميل، أو null لو الإعدادات لسه ناقصة */
export function db() {
  if (!isConfigured()) return null;
  if (!client) {
    client = createClient()(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        // قفل وهمي: supabase-js بيستخدم navigator.locks، وده بيعمل deadlock على الموبايل
        // لو الصفحة اتعملها reload وهو ماسك القفل. هنا بننفّذ الدالة على طول من غير أي قفل.
        lock: function (_name, _timeout, fn) { return fn(); }
      },
      global: { fetch: netFetch },
      // heartbeat أسرع من الافتراضي (30 ثانية): سوكيت ميت بيتكشف في نص الوقت
      realtime: { params: { heartbeatIntervalMs: 15000 } }
    });
  }
  return client;
}

/** بيرمي خطأ مفهوم بالعربي لو الإعدادات ناقصة */
export function requireDb() {
  const c = db();
  if (!c) throw new Error('المنصة مش متوصلة بالسيرفر دلوقتي. جرّب تحديث الصفحة.');
  return c;
}

/**
 * تسجيل الخطأ الأصلي في الكونسول للتشخيص بس — مش بيوصل للطالب.
 * الغرض: لو الرسالة الظاهرة عامة، نلاقي السبب الحقيقي من غير ما نرجّع المتصفح.
 */
export function logRaw(tag, err) {
  try {
    if (typeof console === 'undefined') return;
    // نص واحد مقروء: الأوبجكت بيتطبع [object Object] في سجل الكونسول
    console.warn('[sesh:error][' + tag + '] ' + JSON.stringify({
      message: String((err && (err.message || err.error_description || err.error)) || ''),
      code: (err && err.code) || '',
      status: (err && (err.status || err.statusCode)) || '',
      details: (err && err.details) || '',
      hint: (err && err.hint) || ''
    }));
  } catch (e) { /* التشخيص مايكسرش العملية */ }
}

/** ترجمة أخطاء سوبا بيز الشائعة لرسائل تظهر للمستخدم */
export function humanError(err) {
  const m = String((err && (err.message || err.error_description || err.error)) || '');
  if (/Invalid login credentials/i.test(m)) return 'الإيميل أو الباسورد غلط';
  if (/Email not confirmed/i.test(m)) return 'لازم تأكد إيميلك الأول من اللينك اللي اتبعتلك';
  if (/User already registered/i.test(m)) return 'الإيميل ده مسجل قبل كده، جرّب تسجيل الدخول';
  if (/Password should be at least/i.test(m)) return 'الباسورد لازم 8 حروف على الأقل';
  if (/rate limit|Too many requests/i.test(m)) return 'محاولات كتير، استنى دقيقة وجرب تاني';
  if (/Signups? not allowed|signup.*disabled/i.test(m)) return 'التسجيل مقفول مؤقتاً';
  if (/row-level security|permission denied/i.test(m)) return 'مش مسموح لك تعمل العملية دي';
  if (/invalid_mime_type|mime type .* is not supported/i.test(m)) {
    return 'نوع الملف ده مش مدعوم على السيرفر. المسموح: PDF أو صورة JPG/PNG/WEBP.';
  }
  if (/exceeded the maximum allowed size|payload too large/i.test(m)) {
    return 'الملف أكبر من الحد المسموح على السيرفر.';
  }
  if (/cannot move a session earlier/i.test(m)) return 'مش مسموح نبدأ الجلسة بدري دلوقتي. استنى ميعادها أو ابدأ جلسة جديدة.';
  if (/duplicate key/i.test(m)) return 'الحاجة دي موجودة بالفعل';
  if (/Failed to fetch|NetworkError|network|timeout/i.test(m)) return 'مشكلة في الاتصال، جرب تاني';
  // رسايل الداتابيز المكتوبة عربي جاهزة للمستخدم (raise exception ... 'كلام عربي'):
  // بنعرضها زي ما هي بدل «حصل خطأ غير متوقع». الكود P0001 هو اللي بتبعته الدالة.
  // شرط: عربي فعلاً، ومفيهاش لينك — عشان مايبقاش باب لتسريب تفاصيل تقنية.
  const pgCode = String((err && (err.code || err.error_code)) || '');
  if (pgCode === 'P0001' && /[\u0600-\u06FF]/.test(m) && !/https?:\/\//i.test(m)) return m;
  // أي رسالة فيها URL أو UUID أو كود قاعدة بيانات متعرضة للمستخدم: بنستبدلها بكلام مفهوم
  if (/https?:\/\/|PGRST|JWT|uuid|row-level|column .* does not exist|relation .* does not exist/i.test(m)) {
    logRaw('masked', err);
    return 'حصل خطأ غير متوقع، جرب تاني';
  }
  // أي رسالة تانية (إنجليزي خام من السيرفر) مبتوصلش للمستخدم
  logRaw('masked', err);
  return 'حصل خطأ غير متوقع، جرب تاني';
}
