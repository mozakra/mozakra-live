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

/** شريط «فيه نسخة جديدة» بدل reload بالإجبار */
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

/** يفتح نفس الصفحة بلينك جديد بيكسر الكاش، مع الحفاظ على الهاش */
function hardReload() {
  if (inRoom()) return;   // مفيش reload والطالب في جلسة
  const hash = location.hash || '';
  const url = location.pathname + '?v=' + Date.now() + hash;
  location.replace(url);
}

/** مقارنة واحدة */
async function check() {
  const v = await serverVersion();
  if (!v) return;
  if (v === __BUILD__) {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    return;
  }
  if (triedRecently(v)) { showBar(); return; }
  try { sessionStorage.setItem(KEY, v + '|' + Date.now()); } catch (e) {}
  // مفيش reload تلقائي: الشريط بس، والمستخدم هو اللي يقرر
  showBar();
}

/** التشغيل: أول تحميل + رجوع للتاب + focus + فحص دوري */
export function watchVersion() {
  check();
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) check();
  });
  window.addEventListener('focus', function () { check(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });
  setInterval(check, 600000);
}
