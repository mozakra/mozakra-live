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

/** الملف الشخصي: من الكاش 60 ثانية، وتحديث صامت في الخلفية بعد 30 ثانية */
export async function getMeFast(loader) {
  const now = Date.now();
  if (me && now - at < 60000) {
    if (now - at > 30000) {
      getMe().then(function (fresh) { if (fresh) { me = fresh; at = Date.now(); } }).catch(function () {});
    }
    return me;
  }
  const fresh = await (loader || getMe)();
  if (fresh) { me = fresh; at = Date.now(); }
  return fresh;
}

/** تحديث الكاش بعد تغيير بيانات المستخدم (زي الصورة أو القسم) */
export function setMe(value) { me = value; at = Date.now(); }

/** تصفير الكاش مع تغيّر الجلسة */
export function resetMe() { me = null; at = 0; }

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
