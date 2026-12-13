/**
 * المسارات النضيفة: /library و/sessions و/me و/room/<id> بدل #/library.
 *
 * GitHub Pages سيرفر ملفات ستاتيك، فمفيش سيرفر بيرد على /room/<id>.
 * الحل: 404.html نسخة من index.html، والمتصفح بيحمّلها لأي مسار مش موجود،
 * والراوتر هنا بيقرا المسار من العنوان ويكمّل.
 *
 * كل الروابط القديمة #/... لسه شغالة: بنحوّلها للمسار النضيف بدل ما تتكسر
 * (فيها لينكات بعتها شاميل لناس، مينفعش تبوظ).
 */

/** أسماء المسارات المعروفة — بنستخدمها عشان نعرف فين يبدأ التطبيق جوه المسار */
const KNOWN = {
  home: 1, library: 1, sessions: 1, me: 1, profile: 1, room: 1, session: 1,
  new: 1, admin: 1, auth: 1, signup: 1, reset: 1, file: 1, upload: 1, filter: 1, stats: 1,
  history: 1
};

/** المسار اللي التطبيق متسضّف عليه: /mozakra-live أو '' لو على الجذر */
export const BASE = (function () {
  try {
    const segs = String(location.pathname || '/').split('/').filter(Boolean);
    let cut = -1;
    for (let i = 0; i < segs.length; i++) {
      if (KNOWN[segs[i]]) { cut = i; break; }
    }
    // مسار مكرر من غير قصد (mozakra-live/mozakra-live/upload): بنعتبره جذر واحد
    if (cut > 1 && segs[0] === segs[1]) cut = 1;
    if (cut > 0) return '/' + segs.slice(0, cut).join('/');
    // مفيش اسم مسار معروف: لو المسار ملف (index.html) بناخد مجلده
    const p = String(location.pathname || '/');
    if (/\/[^/]*\.[a-z0-9]+$/i.test(p)) return p.replace(/\/[^/]*$/, '');
    return p.replace(/\/$/, '');
  } catch (e) { return ''; }
})();

/** مسار متكرر جذر المشروع فيه مرتين: بنصلحه في العنوان بدل ما نسيب الصفحة مكسورة */
export function healPath() {
  try {
    const segs = String(location.pathname || '/').split('/').filter(Boolean);
    if (segs.length > 1 && segs[0] === segs[1]) {
      const fixed = '/' + segs.slice(1).join('/');
      history.replaceState({}, '', fixed + (location.search || '') + (location.hash || ''));
    }
  } catch (e) {}
}

/** مسار نضيف من أي شكل: '#/room/x' أو 'room/x' أو '/room/x' */
export function toPath(target) {
  let s = String(target || '').trim();
  if (!s) s = '/home';
  s = s.replace(/^#/, '');
  // لو المسار أصلاً فيه جذر المشروع منضيفوش تاني (كان بيطلع /mozakra-live/mozakra-live/upload)
  if (BASE && (s === BASE || s.indexOf(BASE + '/') === 0)) return s;
  if (s.charAt(0) !== '/') s = '/' + s;
  return BASE + s;
}

/** العكس: من عنوان الصفحة الحالي لشكل #/... (اللي الراوتر بيفهمه) */
export function currentHashLike() {
  const p = String(location.pathname || '/');
  let rest = p;
  if (BASE && rest.indexOf(BASE) === 0) rest = rest.slice(BASE.length);
  rest = rest.replace(/\/index\.html$/i, '/');
  const search = location.search || '';
  const h = '#' + (rest || '/home') + search;
  return h;
}

/** المسار الحالي للعرض: بنقرا من العنوان النضيف، ولو مفيش بنرجع للهاش القديم */
export function currentRouteString() {
  const path = String(location.pathname || '/');
  let rest = path;
  if (BASE && rest.indexOf(BASE) === 0) rest = rest.slice(BASE.length);
  const hasRoute = rest.split('/').filter(Boolean).some(function (s) { return KNOWN[s]; });
  if (hasRoute) return (rest || '/home') + (location.search || '');
  // مسار مش معروف (زي جذر الموقع): الهاش القديم لو موجود، وإلا الرئيسية
  const hash = String(location.hash || '').replace(/^#/, '');
  if (hash) return hash;
  return '/home' + (location.search || '');
}

/** تنقّل: بيغيّر العنوان للمسار النضيف ويرسم من غير ما الصفحة تتحمّل تاني */
export function go(target, opts) {
  const url = toPath(target);
  const o = opts || {};
  try {
    if (o.replace) history.replaceState({}, '', url);
    else history.pushState({}, '', url);
  } catch (e) {
    // history مش متاح (بيئة غريبة): نرجع للهاش عشان التنقّل يفضل شغال
    location.hash = String(target).replace(/^#/, '#');
  }
  window.dispatchEvent(new Event('mozakra:render'));
}

/** تحويل أي لينك قديم #/... لمساره النضيف من غير ما نضيف خطوة في التاريخ */
export function shimOldHash() {
  const hash = String(location.hash || '');
  if (!hash || hash.indexOf('#/') !== 0) return;
  const target = hash.slice(1) + (location.search && hash.indexOf('?') === -1 ? location.search : '');
  try {
    history.replaceState({}, '', toPath(target));
  } catch (e) { /* لو فشل، الراوتر بيقرا الهاش عادي */ }
}

/**
 * أي لينك جوه التطبيق لسه مكتوب href="#/...": بنمسكه ونوديه للمسار النضيف.
 * كده الروابط القديمة اللي في الصفحة نفسها أو في رسايل قديمة بتفضل شغالة.
 */
export function cleanLinks(root) {
  const scope = root || document;
  const list = scope.querySelectorAll ? scope.querySelectorAll('a[href^="#/"]') : [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const h = a.getAttribute('href') || '';
    if (h.indexOf('#/') !== 0) continue;
    a.setAttribute('href', toPath(h.slice(1)));
  }
}

/** المسار الداخلي اللي اللينك بيشاور عليه، أو null لو لينك بره التطبيق */
function internalTarget(a) {
  const h = a.getAttribute('href') || '';
  if (!h || h.indexOf('//') === 0) return null;
  if (a.target && a.target !== '_self') return null;
  if (a.hasAttribute && a.hasAttribute('download')) return null;
  if (h.indexOf('#/') === 0) return h;
  if (h.charAt(0) !== '/') return null;
  if (BASE && h !== BASE && h.indexOf(BASE + '/') !== 0) return null;
  const first = h.slice(BASE.length).split('?')[0].split('/').filter(Boolean)[0] || '';
  if (!KNOWN[first]) return null;
  return h;
}

export function installLinks() {
  document.addEventListener('click', function (ev) {
    const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return; // تبويب جديد: سيبها للمتصفح
    const target = internalTarget(a);
    if (!target) return;
    ev.preventDefault();
    go(target);
  });
  window.addEventListener('popstate', function () {
    window.dispatchEvent(new Event('mozakra:render'));
  });
}
