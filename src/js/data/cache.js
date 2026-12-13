/**
 * كاش بسيط في الذاكرة بوقت صلاحية (TTL).
 * الغرض: التنقل بين الشاشات مايعملش نفس الكويري كل مرة.
 * الكاش بيتفضى مع تغيّر الجلسة أو أي كتابة بتغيّر البيانات.
 */
const store = new Map();

/** قراءة قيمة من الكاش لو لسه صالحة، وإلا undefined */
export function get(key) {
  const hit = store.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.until) { store.delete(key); return undefined; }
  return hit.value;
}

/** تخزين قيمة لمدة ttlMs */
export function set(key, value, ttlMs) {
  store.set(key, { value: value, until: Date.now() + (ttlMs || 30000) });
}

/**
 * نداء واحد بس لكل مفتاح: لو نفس البيانات مطلوبة من مكانين في نفس اللحظة
 * (زي شاشة الرئيسية والـprefetch)، بنرجّع نفس الـPromise بدل طلبين شبكة.
 */
const pending = new Map();

/**
 * رقم جيل: بيزيد مع كل clear. طلب بدأ قبل الكتابة وخلص بعدها كان بيكتب
 * نتيجته القديمة فوق الكاش، فالطالب يشوف قايمة قديمة 20 ثانية بعد ما يرفع ملف.
 */
let generation = 0;

export function once(key, ttlMs, fn) {
  const hit = get(key);
  if (hit !== undefined) return Promise.resolve(hit);
  if (pending.has(key)) return pending.get(key);
  const gen = generation;
  const p = Promise.resolve().then(fn).then(function (value) {
    if (gen === generation) set(key, value, ttlMs);
    pending.delete(key);
    return value;
  }, function (err) {
    pending.delete(key);
    throw err;
  });
  pending.set(key, p);
  return p;
}

/** حذف مفتاح أو كل المفاتيح اللي بتبدأ بـ prefix */
export function clear(prefix) {
  generation += 1;
  if (!prefix) { store.clear(); pending.clear(); return; }
  Array.from(store.keys()).forEach(function (k) {
    if (k.indexOf(prefix) === 0) store.delete(k);
  });
  Array.from(pending.keys()).forEach(function (k) {
    if (k.indexOf(prefix) === 0) pending.delete(k);
  });
}
