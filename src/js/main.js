/**
 * نقطة التشغيل: الراوتر وحالة الدخول. مفيش كويري هنا (كله في js/data عبر ui/context).
 * التنقل مابيمسحش الشاشة: بيحط شريط تقدم ويبدّل المحتوى لما يجهز.
 */
import { isConfigured } from './lib/config.js';
import { setMode as setTheme } from './lib/theme.js';
import { applyUi } from './lib/store.js';
import { t } from './ui/i18n.js';
import { esc } from './ui/dom.js';
import { errorBox } from './ui/components.js';
import { withTimeout } from './lib/async.js';
import { currentSession, onAuthChange, signOut, hasStoredSession, clearStoredSession } from './data/auth.js';
import { getMe, updateProfile, restoreAccount } from './data/profiles.js';
import { closeSession, pendingClose, clearPendingClose } from './data/sessions.js';
import { listTree, listDepartments } from './data/catalog.js';
import { buildCtx, warmHome } from './ui/context.js';
import { statusView } from './ui/screens/pending.js';
import { missingView } from './ui/screens/gone.js';
import * as cache from './data/cache.js';
import { getMeFast, resetMe, prefetchScreens, revalidate, isVerified } from './lib/profile-cache.js';
import { hardRefresh } from './lib/reset.js';
import { authHtml, loading, netError, setup } from './lib/boot-screens.js';
import { tabbar, railNav } from './ui/tabbar.js';
import { watchVersion } from './lib/version-check.js';
import { loadLines } from './lib/lines-load.js';
import { watchErrors, reportError } from './lib/errors.js';
import { watchOffline } from './lib/offline.js';
import { go, currentRouteString, shimOldHash, installLinks, cleanLinks, healPath } from './lib/nav.js';

const app = document.getElementById('app');
const NET_MS = 10000; // أقصى وقت للطلبات الصغيرة
// سؤال «فيه جلسة؟» ما يعلّقش الشاشة — لكن لو التوكن منتهي، النداء ده بيجدده على الشبكة،
// و4 ثواني كانت بتخليه يقع في «السيرفر مش بيرد» وانت جوّه الروم. التوكن المحفوظ والصالح
// بيرجع من غير أي شبكة، فالرقم الكبير مابيبطّاش الفتحة العادية.
const SESSION_MS = 12000;
// أول فتحة بتحمّل البروفايل والشجرة مع بعض، ووقت الحمل المتزامن بيطول:
// سقفها أعلى، ومعاها محاولتين تلقائيتين قبل شاشة «النت قطع».
const NET_FIRST_MS = 12000; // سقف كل نداء في أول فتحة (7 كانت قصيرة على 3G: الطالب بيشوف «السيرفر مش بيرد» وهو لسه بيحمّل)
const ROUTE_BUDGET_MS = 16000; // ميزانية الراوتر كلها: بعدها شاشة خطأ، مش استنى أكتر
const FIRST_TRIES = 1;      // محاولة تانية واحدة، وبعدها شاشة خطأ بزر «جرّب تاني»      // كام محاولة زيادة قبل الشاشة
const FIRST_GAP_MS = 1000;  // الفاصل بينهم
let firstTriesLeft = FIRST_TRIES;
let cleanup = [];
let treeCache = null;
let lastUid = null;      // آخر مستخدم اترسمت شاشته
let rendering = false;   // في رسم شغال دلوقتي
let renderAgain = false; // اتطلب رسم وهو شغال
let painted = false;     // هل في شاشة مرسومة بالفعل؟

/** الشريط الجانبي (لاب): اسم المنصة + نفس تبويبات التنقّل */
function paintRail(active) {
  const rail = document.getElementById('rail');
  if (!rail) return;
  rail.innerHTML = '<div class="rail-brand">Sesh</div>' +
    '<div class="rail-sub">' + (t('nav.sessions') + ' · ' + t('nav.library')) + '</div>' + railNav(active) +
    '<div class="rail-foot">SESH</div>';
  // مفتاح مخفي لصاحب التطبيق بس: ٥ دوسات سريعة على اسم Sesh تبدّل بين التصميم الجديد والقديم
  const brand = rail.querySelector('.rail-brand');
  if (brand) {
    let taps = 0; let last = 0;
    brand.style.cursor = 'pointer';
    brand.addEventListener('click', function () {
      const now = Date.now();
      taps = (now - last < 1500) ? taps + 1 : 1;
      last = now;
      if (taps >= 5) { taps = 0; toggleSkin(); }
    });
  }
}

/** التبديل بين الشكل الجديد والكلاسيك (مش معروض للمستخدم العادي) */
function toggleSkin() {
  const isDark = document.documentElement.getAttribute('data-skin') === 'dark';
  setTheme(isDark ? 'light' : 'dark');
}

/** اسم التبويب النشط من المسار */
function activeTab() {
  const raw = currentRouteString().replace(/^\//, '').split('?')[0];
  const name = raw.split('/')[0] || 'home';
  if (name === 'new') return 'home';
  if (name === 'file' || name === 'upload') return 'library';
  if (name === 'session' || name === 'room') return 'home';
  if (name === 'admin') return 'profile';
  return name;
}

/** رسم أي شاشة: بيشيل علامة الشل الأولي عشان شبكة الأمان ماتشتغلش بالغلط */
function paint(html) {
  // قياس وقت الرسم: أول رسم بالمللي من بداية الصفحة، عشان أي بطء يبان بالرقم
  if (!window.__seshPainted) {
    window.__seshPainted = true;
    try { console.log('[boot] first-paint ' + Math.round(performance.now()) + 'ms'); } catch (e) {}
  }
  app.removeAttribute('data-shell');
  app.removeAttribute('data-busy');
  netErrorShown = false;
  loadingShown = false;
  clearTimeout(bootWatch);
  app.innerHTML = html;
  cleanLinks(app);   // أي لينك #/... بيتكتب كمسار نضيف يتنسخ ويتفتح في تاب جديد
  painted = true;
  paintRail(activeTab());
  // لو الشاشة فيها شريط أكشن ثابت: الـFAB يختفي والصفحة تاخد مساحة تحت
  document.body.classList.toggle('has-cta', Boolean(app.querySelector('.ctabar')));
  // شاشات الحساب من غير شريط جانبي
  document.body.classList.toggle('auth', Boolean(app.querySelector('.auth-wrap, .statuspage')));
}

/** شريط تقدم رفيع بدل مسح الشاشة */
function busy(on) {
  if (on) app.setAttribute('data-busy', '1');
  else app.removeAttribute('data-busy');
}

/** تفكيك اشتراكات الشاشة السابقة */
function teardown() {
  cleanup.forEach(function (fn) { try { fn(); } catch (e) {} });
  cleanup = [];
}

/** المسار الحالي */


/** المتبقي من ميزانية الراوتر: أي نداء ما يعديش الباقي (عشان المجموع ما يتعداش 16 ثانية) */
function budget(ms, started) {
  return Math.max(1500, Math.min(ms, routeBudget() - (Date.now() - started)));
}

/**
 * أول راوت بعد الدخول بياخد وقت أطول: المستخدم لسه خارج من فورم الدخول ومستني،
 * والسيرفر ساعتها بيرد بطيء (مقيس: profiles 8.4 ثانية، profile_private 9.6 ثانية).
 * بدل ما نطلّع له شاشة فشل في أول ثانية، بنديه 25 ثانية، وبعدها بس شاشة الخطأ.
 */
function routeBudget() {
  const since = window.__seshSignedInAt || 0;
  return (since && Date.now() - since < 45000) ? 25000 : ROUTE_BUDGET_MS;
}

/** معرّف UUID سليم؟ (نفس الشكل اللي الداتابيز بتقبله) */
function isUuid(v) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''));
}

function route() {
  const raw = currentRouteString().replace(/^\//, '');
  const clean = raw.split('?')[0];
  const parts = clean.split('/').filter(Boolean);
  const name = parts[0] || 'home';
  // #/stats كان بيوصل لصفحة الرئيسية في صمت: بنحوّله لتاب الأرقام في الحساب
  if (name === 'stats') {
    return { name: 'profile', id: null, query: new URLSearchParams('tab=stats') };
  }
  // /me مسار نضيف لحسابي: الشاشة اسمها profile جوه التطبيق
  if (name === 'me') {
    return { name: 'profile', id: null, query: new URLSearchParams(raw.split('?')[1] || '') };
  }
  return {
    name: name === 'room' ? 'session' : name,
    id: parts[1] || null,
    query: new URLSearchParams(raw.split('?')[1] || '')
  };
}

/** شجرة المواد (كاش في الذاكرة + في sessionStorage لمدة 10 دقايق) */
async function getTree() {
  if (treeCache) return treeCache;
  try {
    const raw = sessionStorage.getItem('sesh:tree');
    if (raw) {
      const o = JSON.parse(raw);
      // الكاش القديم كان بيتخزن من غير department_id، فدروب السنة كان بيعرض سنين كل الأقسام.
      // أي كاش شكله ناقص بيتشال وبنقرا من السيرفر.
      const okShape = o && Array.isArray(o.v) && o.v.length &&
        o.v.every(function (y) { return Object.prototype.hasOwnProperty.call(y, 'department_id'); });
      if (o && o.t && Date.now() - o.t < 600000 && okShape) { treeCache = o.v; return treeCache; }
      try { sessionStorage.removeItem('sesh:tree'); } catch (e2) {}
    }
  } catch (e) {}
  treeCache = await listTree();
  try { sessionStorage.setItem('sesh:tree', JSON.stringify({ t: Date.now(), v: treeCache })); } catch (e) {}
  return treeCache;
}

/** شاشة الدخول */
function showAuth(mode) {
  teardown();
  const v = authHtml(mode);
  paint(v.html);
  const extra = v.mount ? v.mount(app) : null;
  if (typeof extra === 'function') cleanup.push(extra);
}

/** وضع شاشة الحساب حسب المسار */
function authMode(r) {
  if (r.name === 'signup') return 'signup';
  if (r.name === 'reset') return 'reset';
  return 'signin';
}

/** شاشة تحميل */
// حارس البداية: لو شاشة «بيفتح» فضلت مكانها (نداء علّق أو حلقة)، بنطلّع شاشة خطأ بزر
// بدل ما الشاشة تفضل معلّقة للأبد. أي رسم تاني بيلغي الحارس.
let loadingShown = false;
let bootWatch = null;
const BOOT_WATCH_MS = 20000;

function armBootWatch() {
  clearTimeout(bootWatch);
  bootWatch = setTimeout(function () {
    if (!loadingShown) return;
    console.error('[sesh] boot watchdog: loading screen stuck for ' + BOOT_WATCH_MS + 'ms');
    showNetError();
  }, BOOT_WATCH_MS);
}

function showLoading() {
  teardown();
  paint(loading());
  loadingShown = true;
  armBootWatch();
}

// شاشة الخطأ معروضة دلوقتي؟ بنستخدمها عشان أي حدث مصادقة ناجح (تجديد توكن مثلًا)
// يرسم تاني بدل ما المستخدم يفضل واقف على «السيرفر مش بيرد» وهو داخل أصلًا.
let netErrorShown = false;

/** شاشة انقطاع: «جرب تاني» + محاولة تلقائية أول ما النت يرجع */
let netFailCount = 0;
let netFailAt = 0;

function showNetError() {
  netErrorShown = true;
  teardown();
  // كام مرة على نفس الحالة في وقت قصير؟ لو أكتر من مرة، الزرار بيبقى «رجوع»
  // بدل «جرّب تاني» — الضيف كان بيلف على نفس الشاشة من غير أي تغيير.
  const now = Date.now();
  netFailCount = (now - netFailAt < 30000) ? netFailCount + 1 : 1;
  netFailAt = now;
  // «مفيش نت» غير «النت موجود والسيرفر مردش»
  paint(netError(navigator.onLine === false ? 'offline' : 'slow', netFailCount > 1));
  const retry = app.querySelector('[data-retry]');
  if (retry) retry.addEventListener('click', function () { render(); });
  if (!window.__seshNetAuto) {
    window.__seshNetAuto = true;
    window.addEventListener('online', function () { render(); });
  }
}

/** الملف الشخصي مع محاولة تانية */
async function loadMe() {
  let me = await getMe();
  if (!me) {
    await new Promise(function (res) { setTimeout(res, 800); });
    me = await getMe();
  }
  // المظهر المحفوظ على الحساب بيكسب على المحفوظ في المتصفح (يفضل على أي جهاز).
  // لو العمود لسه مش موجود، بنكمل بالمحفوظ محليًا من غير أي كسر.
  // اختيار المستخدم على الجهاز بيكسب: قبل كده البروفايل كان بيقلب الشكل لداكن
  // كل مرة الشاشة تعيد تحميل الحساب (كان بيبان كأن الروم بتفرض الداكن).
  let hasLocal = false;
  try { hasLocal = Boolean(localStorage.getItem('sesh:theme')); } catch (e) { hasLocal = false; }
  if (!hasLocal && me && me.theme) setTheme(me.theme);
  return me;
}

/**
 * رسم واحد في المرة: عند البداية بيوصل أكتر من حدث مصادقة ورا بعض،
 * وكل واحد كان بيرسم ويعيد نفس الاستعلامات. لو في رسم شغال، بنعلّم إن
 * في واحد مطلوب بعده وبيتنفذ لما يخلص — مفيش رسم بيضيع.
 */
async function render() {
  if (rendering) { renderAgain = true; return; }
  rendering = true;
  try { await renderOnce(); }
  finally {
    rendering = false;
    if (renderAgain) { renderAgain = false; render(); }
  }
}

/** رسم الشاشة الحالية (مرة واحدة) */
async function renderOnce() {
  if (!isConfigured()) { paint(setup()); return; }
  // بانر «النت قطع» + إعادة اتصال تلقائية لما يرجع
  watchOffline(function () { cache.clear(); render(); });
  // شاشة الباسورد الجديد بس للينك استرجاع حقيقي: لازم access_token في اللينك نفسه
  // (Supabase بتحطه لما تبعت لينك الاسترجاع). أي حد يكتب #/auth?type=recovery بإيده
  // أو مستخدم عادي فاتح اللينك بعد ما استخدمه = «اللينك غلط أو منتهي».
  const hashNow = currentRouteString();
  if (hashNow.indexOf('type=recovery') >= 0) {
    if (hashNow.indexOf('access_token=') >= 0) { showAuth('recover'); return; }
    teardown();
    paint(missingView('d.badLink', 'd.badLinkNote', '#/auth', t('d.signIn')).html);
    return;
  }

  const r = route();
  // لينك فيه معرّف مش UUID (زي #/file/not-a-uuid) عمره ما هيرجع نتيجة:
  // منستناش السيرفر، بنقول للمستخدم على طول إن الحاجة مش موجودة.
  if ((r.name === 'file' || r.name === 'session') && r.id && !isUuid(r.id)) {
    const v = r.name === 'file'
      ? missingView('d.fileMissing', 'd.fileMissingNote', '#/library', t('nav.library'))
      : missingView('d.sessionMissing', 'd.sessionMissingNote', '#/sessions', t('nav.sessions'));
    teardown();
    paint(v.html);
    return;
  }
  // مفيش جلسة محفوظة على الجهاز؟ يبقى شاشة الدخول تظهر فورًا من غير أي نداء شبكة
  if (!hasStoredSession()) {
    // لينك جلسة وانت مش مسجل؟ بنفتكر اللينك ونرجعله بعد الدخول
    if (r.name === 'session' && r.id) {
      try { sessionStorage.setItem('sesh:returnTo', currentRouteString()); } catch (e) {}
    }
    showAuth(authMode(r));
    return;
  }
  if (r.name === 'auth' || r.name === 'signup' || r.name === 'reset') {
    showAuth(r.name === 'auth' ? 'signin' : r.name);
    return;
  }

  // لو في شاشة مرسومة، منمسحهاش: بنعرض شريط تقدم رفيع ونبدّلها لما البيانات تجهز
  const routeStarted = Date.now();
  if (painted) busy(true); else showLoading();
  try {
    // البروفايل والشجرة مش محتاجين نتيجة «فيه جلسة؟» — بنبدأهم مع بعض في نفس الموجة
    // بدل رحلة ورا رحلة (كانت بتضيف RTT كاملة على فتح أي صفحة).
    const meP = withTimeout(getMeFast(loadMe), budget(NET_FIRST_MS, routeStarted), t('net.timeout'));
    // لو المسار ده اتلغى قبل ما meP تخلص، الرفض مايتحسبش «promise من غير معالج»
    meP.catch(function () {});
    // شجرة الأقسام مش مستخدمة في الغرفة ولا السجل — مش بنجيبها هناك
    const needTree = r.name !== 'session' && r.name !== 'history';
    const treeP = needTree
      ? withTimeout(getTree(), budget(NET_FIRST_MS, routeStarted), t('net.timeout'))
      : Promise.resolve(treeCache || null);
    const session = await withTimeout(currentSession(), budget(SESSION_MS, routeStarted), t('net.timeout'));
    lastUid = session && session.user ? session.user.id : null;
    // جلسة فاضية ومعندناش نت؟ دي مش "مش مسجل"، دي شبكة: نرميها لمسار إعادة المحاولة
    if (!session) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('offline');
      showAuth('signin');
      return;
    }
    // بيانات الرئيسية مستقلة عن الملف الشخصي والشجرة: بنبدأها هنا بدل ما تستنى الموجة الأولى
    if (r.name === 'home') warmHome();
    // الملف الشخصي والشجرة مستقلين: بنجيبهم مع بعض بدل رحلة ورا رحلة
    const both = await Promise.all([meP, treeP]);
    let me = both[0];
    // البروفايل المحفوظ في المتصفح ممكن يكون لحساب تاني (دخول بحساب جديد على نفس الجهاز)
    if (me && session.user && me.id !== session.user.id) {
      resetMe();
      me = await getMeFast(loadMe);
    }
    if (!me) { await signOut(); showAuth('signin'); return; }
    // الصلاحيات مبنية على نسخة محفوظة في المتصفح لحد ما تتأكد من السيرفر:
    // أدمن اتشال منه الدور كان بيفضل شايف اللوحة. أي دخول للوحة بيأكد الأول.
    if (r.name === 'admin' && !isVerified()) {
      // بمهلة: لو نداء الملف الشخصي اتعلّق، الشاشة متفضلش واقفة على «بيحدّث»
      const rv = await withTimeout(revalidate(), 2500, 'timeout').catch(function () { return null; });
      if (rv && rv.me) me = rv.me;
    }
    firstTriesLeft = FIRST_TRIES;   // الشبكة رجعت: المحاولات الزيادة بتترجع كاملة
    const tree = both[1];
    // حساب مطلوب حذفه: أول دخول بيرجّعه (30 يوم سماح). من غير النداء ده الحساب بيفضل مقفول للأبد
    if (me.status === 'deleted_pending') {
      let back = '';
      try { back = await restoreAccount(); } catch (e) { back = ''; }
      if (back === 'restored' || back === 'active') {
        resetMe();
        me = await getMe();
      } else if (back === 'purge_pending') {
        await signOut();
        showAuth('signin');
        toast(t('d.purgeEnded'));
        return;
      }
    }
    // حساب مستني موافقة أو موقوف: شاشة توضيحية بدل قوايم فاضية
    if (me.status && me.status !== 'active') {
      // شاشة الحالة: مفيش تنقّل ولا شريط جانبي، بس اختيار القسم والسنة للمعلّق
      // ثلاث حالات ليها ثلاث شاشات مختلفة: موقوف، مرفوض، ومستني موافقة
      const kind = me.status === 'suspended' ? 'suspended'
        : (me.status === 'rejected' ? 'rejected' : 'pending');
      const sv = statusView(kind,
        // لو كتالوج الأقسام مش متاح للمعلّق (RLS) منعرضش اختيار فاضي
        { me: me, tree: tree,
          // الإيميل المسجّل بييجي من الجلسة نفسها، مش من صف البروفايل
          email: (session && session.user && session.user.email) || '',
          departments: await listDepartments().catch(function () { return []; }) },
        {
          onSignOut: function () { signOut().then(function () { go('#/auth'); }); },
          // «اتأكد دلوقتي»: بنسأل السيرفر من جديد، مش بنقرا النسخة المحفوظة
          onCheck: function () {
            return revalidate().then(function (rv) { return (rv && rv.me) || null; });
          },
          // اتوافق عليه وهو قاعد: إعادة تحميل واحدة بتدخله على الرئيسية بشجرته ومواده
          onApproved: function () { setTimeout(function () { location.reload(); }, 1400); },
          onSave: function (patch) {
            return updateProfile(patch).then(function (row) {
              me.department_id = row.department_id; me.year_id = row.year_id;
            });
          }
        });
      teardown();
      paint(sv.html);
      sv.mount(app);
      return;
    }
    const ctx = await withTimeout(buildCtx(r, me, tree), budget(NET_FIRST_MS, routeStarted), t('net.timeout'));
    teardown();
    cleanup = ctx._cleanup;
    paint(ctx.view.html + tabbar(activeTab()));
    // الـmount ممكن يرجّع دالة تنظيف: لازم تتحفظ وتتنفذ عند الخروج من الشاشة
    const extra = ctx.view.mount ? ctx.view.mount(app) : null;
    if (typeof extra === 'function') cleanup.push(extra);
    // الغرفة المفتوحة من كاش: بنحدّث في الخلفية ونعيد الرسم بس لو البيانات اتغيرت
    if (ctx.refresh) {
      ctx.refresh().then(function (state) {
        if (state === 'changed') render();
      }).catch(function () {});
    }
    prefetchScreens();
  } catch (err) {
    console.error('[sesh] render failed:', (err && err.message) || err);
    const msg = String((err && err.message) || '');
    // «مش مسموح» بس (توكن غلط/منتهي/جلسة مش موجودة على السيرفر) بيرجّع لشاشة الدخول.
    // «مش عارف أوصل» (timeout/شبكة) عمره ما يطرد مستخدم مسجّل: شاشة خطأ وزرار جرّب تاني.
    const isAuthProblem = !/timeout|network|failed to fetch/i.test(msg) &&
      /401|403|invalid.*token|token.*invalid|jwt|refresh_token|session.*missing|auth session/i.test(msg);
    if (isAuthProblem) {
      // التوكن ممكن يكون منتهي بس لسه بيتجدد: بنجرب تجديد واحد قبل ما نطرد المستخدم
      // من نص الجلسة. الطرد لشاشة الدخول بيحصل بس لو التجديد نفسه فشل.
      try {
        const renewed = await currentSession();
        if (renewed && renewed.user) { render(); return; }
      } catch (e2) { /* التجديد فشل: بنكمل للطرد */ }
      clearStoredSession();
      showAuth('signin');
      return;
    }
    // إعادة محاولة تلقائية: أول فتحة تحت حمل متزامن بتطول، مش معنى إنها وقعت
    // شرط الـ6 ثواني اتشال: على شبكة بطيئة الخطأ بييجي بعد 7+ ثواني،
    // فالمحاولة التانية كانت بتتلغي والطالب بيشوف «السيرفر مش بيرد» من غير أي إعادة محاولة.
    if (firstTriesLeft > 0) {
      firstTriesLeft -= 1;
      showLoading();   // «بيحمّل» وهو بيحاول تاني، مش رسالة خطأ
      setTimeout(render, FIRST_GAP_MS);
      return;
    }
    firstTriesLeft = FIRST_TRIES;
    showNetError();
  }
}

/** التشغيل */
async function boot() {
  try { console.log('[boot] start ' + Math.round(performance.now()) + 'ms'); } catch (e) {}
  watchErrors();    // أي خطأ أو promise مرفوض بيتسجل بدل ما يختفي
  applyUi();
  watchVersion();   // لو في نسخة أحدث على السيرفر، بنحدّث مرة واحدة
  loadLines();      // البنك الكامل بعد أول رسم — مش blocking، ولو مجاش بنكمل بالمصغّر
  healPath();        // مسار فيه جذر المشروع مرتين (من نسخة قديمة) بيتصلح قبل أول رسم
  shimOldHash();     // لينك قديم #/room/x بيتحوّل لمساره النضيف قبل أول رسم
  installLinks();    // أي لينك جوه الصفحة لسه href="#/..."
  window.addEventListener('hashchange', render);
  window.addEventListener('mozakra:render', render);
  // أي تغيير في المنهج: بنفضى كاش الشجرة والملفات والجلسات وبعدين نرسم
  window.addEventListener('mozakra:hard-refresh', function () {
    treeCache = null; resetMe(); cache.clear(); hardRefresh();
  });

  window.addEventListener('mozakra:refresh-tree', function () {
    treeCache = null;
    cache.clear();
    render();
  });
  if (!isConfigured()) { paint(setup()); return; }
  // بانر «النت قطع» + إعادة اتصال تلقائية لما يرجع
  watchOffline(function () { cache.clear(); render(); });
  showLoading(); // أول حاجة المستخدم يشوفها: واجهة، مش شاشة فاضية
  onAuthChange(function (session, event) {
    const uid = session && session.user ? session.user.id : null;
    // لو الشاشة واقفة على «السيرفر مش بيرد» والتوكن اتجدد في الخلفية، دي فرصة نرسم تاني
    if (netErrorShown && uid) { netErrorShown = false; render(); return; }
    // تحديث التوكن مش بيغيّر حاجة على الشاشة
    if (event === 'TOKEN_REFRESHED') return;
    // نفس المستخدم: الشاشة اللي مرسومة صح بالفعل
    if (event !== 'USER_UPDATED' && uid && uid === lastUid) return;
    // أول حدث وانت داخل أصلًا: التشغيل رسم بالفعل (أو بيرسم دلوقتي)
    if (event === 'INITIAL_SESSION' && hasStoredSession() && (rendering || painted)) return;
    treeCache = null; resetMe(); painted = false; cache.clear(); render();
  });
  // الكيبورد على الموبايل: بنعلّم الـbody إن المستخدم بيكتب عشان شريط التنقّل
  // يستخبى ويسيب مكانه للنتايج (شوف css/tabbar.css)
  (function () {
    const SKIP = { checkbox: 1, radio: 1, button: 1, submit: 1, range: 1, file: 1, color: 1 };
    function typing(el) {
      if (!el || !el.tagName) return false;
      if (el.isContentEditable) return true;
      const tag = el.tagName.toLowerCase();
      if (tag === 'textarea') return true;
      if (tag !== 'input') return false;
      return !SKIP[String(el.type || 'text').toLowerCase()];
    }
    let last = null;
    document.addEventListener('focusin', function (e) {
      if (!typing(e.target)) return;
      last = e.target;
      document.body.classList.add('kb-open');
    });
    document.addEventListener('focusout', function (e) {
      if (e.target !== last) return;
      setTimeout(function () {
        if (typing(document.activeElement)) return;
        document.body.classList.remove('kb-open');
        last = null;
      }, 120);
    });
  })();
  // ===== قفل الجلسة وانت مش على النت =====
  // القفل كان بيضيع بصمت: الطلب بيفشل، مفيش رسالة، والجلسة تفضل مفتوحة للأبد.
  // بقى بيتخزن في localStorage، وبيتعاد أول ما النت يرجع أو أول ما التطبيق يفتح،
  // وشريط ثابت بيقول إن الجلسة لسه مفتوحة لحد ما يتقفل فعلًا.
  function pendBar(show, mins) {
    let el = document.getElementById('pend-close');
    if (!show) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'pend-close';
      el.className = 'pend-close';
      document.body.appendChild(el);
    }
    el.textContent = t('d.closeRetrying', { n: mins || 0 });
  }
  async function flushClose() {
    const p = pendingClose();
    if (!p) { pendBar(false); return true; }
    pendBar(true, p.mins);
    try {
      await closeSession(p.id);
      clearPendingClose();
      pendBar(false);
      toast(t('d.closeSaved', { n: p.mins || 0 }));
      return true;
    } catch (e) { pendBar(true, p.mins); return false; }
  }
  window.addEventListener('online', function () { flushClose(); });
  setTimeout(flushClose, 1200);
  setInterval(function () { if (pendingClose() && navigator.onLine) flushClose(); }, 20000);

  render();
  // التنضيف التلقائي للجلسات اتوقف نهائيًا: كان بيقفل جلسات شغالة بتاعة الناس
  // لما الصفحة تعمل reload، والجلسة تختفي من عندهم. مفيش حذف أو قفل غير بقرار يدوي.
}

boot();
