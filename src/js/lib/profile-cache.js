/**
 * كاش الملف الشخصي + تجهيز الشاشات المتوقعة.
 * الهدف: التنقل مايعملش كويري للمستخدم كل مرة، والبيانات المتوقعة تبقى جاهزة قبل ما تتطلب.
 */
import { getMe } from '../data/profiles.js';
import { listFiles, listRecordings } from '../data/library.js';
import { listDepartments } from '../data/catalog.js';
import { listUpcoming } from '../data/sessions.js';

let me = null;
let at = 0;
// هل الملف الحالي اتأكد من السيرفر في الفتحة دي؟ النسخة المحفوظة بتترسم فورًا،
// بس الصلاحيات (زي role) مينفعش تتاخد منها قبل ما نتأكد.
let verified = false;

// نسخة محفوظة في المتصفح: الفتحة الباردة (أول ما التطبيق يفتح) كانت بتستنى نداء
// البروفايل قبل أي رسم. دلوقتي بنرسم بالنسخة المحفوظة فورًا وبنحدّثها في الخلفية.
const LS = 'sesh:me:v1';
function readLs() {
  try {
    const raw = localStorage.getItem(LS);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return (o && o.id) ? o : null;
  } catch (e) { return null; }
}
function writeLs(v) {
  try { if (v && v.id) localStorage.setItem(LS, JSON.stringify(v)); } catch (e) { /* مساحة ممتلئة */ }
}

/** الملف الشخصي: من الكاش 60 ثانية، وتحديث صامت في الخلفية بعد 30 ثانية */
export async function getMeFast(loader) {
  const now = Date.now();
  if (!me) {
    const c = readLs();
    // بنعتبره عدّى 31 ثانية عشان يتحدّث في الخلفية على طول
    if (c) { me = c; at = now - 31000; }
  }
  if (me && now - at < 60000) {
    if (now - at > 30000) {
      getMe().then(function (fresh) { if (fresh) { me = fresh; at = Date.now(); } }).catch(function () {});
    }
    return me;
  }
  const fresh = await (loader || getMe)();
  if (fresh) { me = fresh; at = Date.now(); verified = true; writeLs(fresh); }
  return fresh;
}

/** تحديث الكاش بعد تغيير بيانات المستخدم (زي الصورة أو القسم) */
export function setMe(value) { me = value; at = Date.now(); verified = true; writeLs(value); }

/** هل اللي في الكاش اتأكد من السيرفر في الفتحة دي؟ */
export function isVerified() { return verified; }

/**
 * تأكيد من السيرفر: بيرجع { me, changed } — changed لو الدور أو الحالة اتغيّروا،
 * وساعتها الشاشة لازم تترسم تاني (أدمن اترجع طالب ميفضلش شايف اللوحة).
 */
export async function revalidate() {
  const before = me;
  const fresh = await getMe();
  if (!fresh) return { me: before, changed: false };
  const changed = Boolean(before && (before.role !== fresh.role || before.status !== fresh.status));
  me = fresh; at = Date.now(); verified = true; writeLs(fresh);
  return { me: fresh, changed: changed };
}

/** تصفير الكاش مع تغيّر الجلسة */
export function resetMe() { me = null; at = 0; try { localStorage.removeItem(LS); } catch (e) {} }

/** تجهيز بيانات الرئيسية والمكتبة في وقت الفراغ */
export function prefetchScreens() {
  const idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 800); };
  idle(function () {
    listUpcoming().catch(function () {});
    // نفس مفتاح شاشة المكتبة بالحرف، وإلا الـprefetch بيسخّن مفتاح محدش بيقراه
    listFiles({ search: '', subjectId: '' }).catch(function () {});
    // شاشة المكتبة بتستنى التلاتة مع بعض: نسخّنهم كلهم بدل الملفات بس
    listRecordings().catch(function () {});
    listDepartments().catch(function () {});
  });
}
