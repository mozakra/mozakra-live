/**
 * حماية من النسخة القديمة.
 * جيت هب بيقدّم index.html بـcache-control 10 دقايق، فلو عملنا reload عادي بيرجع نفس
 * الـHTML القديم من الكاش ويفضل المستخدم على نسخة قديمة. الحل: نفتح لينك جديد فيه ?v=<وقت>
 * بيكسر الكاش فورًا. وبنفحص كمان أول ما الصفحة تفتح، ولما المستخدم يرجع للتاب، ولما يعمل focus.
 */
const KEY = 'sesh-ver-try';        // النسخة اللي جربنا نحدّث لها + وقت المحاولة
const MIN_GAP = 30000;             // مش بنحاول تاني قبل 30 ثانية، عشان مفيش لوب

/** نسخة السيرفر الحالية (نص زي v-1a2b3c4d) أو '' لو ماعرفناش */
async function serverVersion() {
  try {
    const r = await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return '';
    return (await r.text()).trim();
  } catch (e) { return ''; }
}

/** هل جربنا نفس النسخة قريب؟ */
function triedRecently(v) {
  try {
    const raw = sessionStorage.getItem(KEY) || '';
    const [ver, at] = raw.split('|');
    if (ver !== v) return false;
    return (Date.now() - Number(at || 0)) < MIN_GAP;
  } catch (e) { return false; }
}

/** الطالب جوّه جلسة شغالة؟ التحديث في نص الجلسة بيمسح العدّاد */
function inRoom() {
  return document.body && document.body.classList.contains('in-room');
}

/**
 * الطالب بيكتب رسالة في الشات؟ (الحقل في التركيز وفيه نص)
 * التحديث في اللحظة دي بيضيع اللي كتبه، فبنستنى لحد ما يبعت أو يخرج من الحقل.
 */
function typingInChat() {
  const el = document.activeElement;
  if (!el) return false;
  if (el.id !== 'chat-input') return false;
  return String(el.value || '').trim().length > 0;
}

/** شريط «فيه نسخة جديدة» — بقى fallback لو التحديث التلقائي فشل */
function showBar() {
  if (inRoom()) return;
  if (document.getElementById('sesh-newver')) return;
  const d = document.createElement('div');
  d.id = 'sesh-newver';
  d.className = 'newver';
  d.setAttribute('role', 'status');
  d.innerHTML = '<span class="newver-t">فيه نسخة جديدة جاهزة</span>' +
    '<button id="sesh-newver-go" type="button" class="newver-go">حدّث</button>';
  document.body.appendChild(d);
  document.body.classList.add('has-newver');
  // ارتفاع الشريط الحقيقي بيتقاس مرة واحدة، والمحتوى بينزل تحته بالظبط
  const h = Math.ceil(d.getBoundingClientRect().height) || 40;
  document.documentElement.style.setProperty('--newver-h', h + 'px');
  d.querySelector('#sesh-newver-go').addEventListener('click', function () { hardReload(); });
}

/** اتحجز تحديث مستني الطالب يخرج من الروم */
let pendingRoom = false;

// سقف صريح للتحديث التلقائي في نفس التاب: Pages ممكن يقدّم version.txt جديد
// وindex.html قديم، فكل reload بيرجع نفس النسخة القديمة. بعد محاولتين بنعرض
// شريط «فيه نسخة جديدة» بدل ما الصفحة تفضل بتعمل reload في حلقة.
const MAX_RELOADS = 2;
function reloadsDone() {
  try { return Number(sessionStorage.getItem('sesh-ver-reloads') || '0') || 0; }
  catch (e) { return MAX_RELOADS; }   // التخزين مقفول: مفيش تحديث تلقائي
}
function noteReload() {
  try { sessionStorage.setItem('sesh-ver-reloads', String(reloadsDone() + 1)); } catch (e) {}
}

/** نفس المسار بنفس الاستعلام (تاب الجلسات، بحث المكتبة) + v بيكسر الكاش */
function withCacheBust() {
  const params = new URLSearchParams(location.search || '');
  params.delete('v');
  params.set('v', String(Date.now()));
  return location.pathname + '?' + params.toString() + (location.hash || '');
}

/** يفتح نفس الصفحة بلينك جديد بيكسر الكاش، مع الحفاظ على الاستعلام والهاش */
function hardReload() {
  // ممنوع أي reload وانت جوّه الروم: الجلسة بتتقفل/العدّاد بيتمسح.
  // بنحجزه لحد ما يخرج من الروم أو يعمل تنقل عادي.
  if (inRoom()) { pendingRoom = true; return; }
  noteReload();
  location.replace(withCacheBust());
}

/** مقارنة واحدة */
async function check() {
  const v = await serverVersion();
  if (!v) return;
  if (v === __BUILD__) {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    return;
  }
  // جوّه الروم: مفيش تحديث ولا شريط — بنستنى خروجه
  if (inRoom()) { pendingRoom = true; return; }
  // جربنا نحدّث لنفس النسخة وماوصلتش (Pages لسه بيبني) → الشريط كـfallback
  if (triedRecently(v)) { showBar(); return; }
  try { sessionStorage.setItem(KEY, v + '|' + Date.now()); } catch (e) {}
  // تحديث تلقائي من غير أي تدخل — إلا لو الطالب بيكتب في الشات
  if (typingInChat()) { pendingReload = true; return; }
  // خلصنا سقف المحاولات؟ الشريط بدل اللوب
  if (reloadsDone() >= MAX_RELOADS) { showBar(); return; }
  hardReload();
}

/** اتحجز تحديث مستني الطالب يخلص كتابة */
let pendingReload = false;

/** التشغيل: أول تحميل + رجوع للتاب + focus + فحص دوري */
export function watchVersion() {
  check();
  // لو التحديث كان مستني الكتابة: أول ما يبعت الرسالة أو يخرج من الحقل ننفّذه
  document.addEventListener('focusout', function (e) {
    if (!pendingReload) return;
    if (e.target && e.target.id === 'chat-input') {
      pendingReload = false;
      setTimeout(check, 0);
    }
  }, true);
  document.addEventListener('submit', function (e) {
    if (!pendingReload) return;
    if (e.target && e.target.id === 'chat-form') {
      pendingReload = false;
      setTimeout(check, 0);
    }
  }, true);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) check();
  });
  window.addEventListener('focus', function () { check(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });
  // خرج من الروم (الكلاس بيتشال مع التنقل)؟ نفّذ التحديث المحجوز
  try {
    new MutationObserver(function () {
      if (pendingRoom && !inRoom()) { pendingRoom = false; setTimeout(check, 0); }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
  // فحص كل دقيقة: التحديث التلقائي مايستناش 10 دقايق (الطلب صغير: version.txt)
  setInterval(check, 60000);
}
