/**
 * ثلاثة أشكال بنفس التخطيط: «قهوة» (غامق دافي، الافتراضي)، «شاي» (فاتح دافي)،
 * و«كلاسيك» (الأسود + الليموني + البنفسجي الأصلي). التبديل فوري وبيروح للـlocalStorage.
 * الاختيار بيتحفظ في localStorage، وبيتطبق على <html> قبل أول رسم.
 */
const KEY = 'sesh:theme';
// الوضعان اللي المستخدم بيشوفهم: فاتح وداكن. أسماء السكينات القديمة بتتحوّل
// (قهوة/شاي/كلاسيك) عشان أي اختيار محفوظ من زمان مايكسرش الشكل.
const MODES = ['light', 'dark'];
const LEGACY = { 'light-a': 'light', 'light-b': 'light', 'light-c': 'light', classic: 'light', tea: 'light', coffee: 'dark' };

/** الاختيار المحفوظ: auto / tea / coffee */
export function mode() {
  try {
    const v = localStorage.getItem(KEY) || '';
    if (MODES.indexOf(v) >= 0) return v;
    return LEGACY[v] || 'light';
  } catch (e) { return 'light'; }
}

/** الثيم الفعلي اللي بيتطبق دلوقتي */
export function effective(m) {
  const pick = m || mode();
  if (MODES.indexOf(pick) >= 0) return pick;
  return LEGACY[pick] || 'light';
}

/** لون شريط المتصفح على الموبايل = لون خلفية الصفحة */
function paintMeta(skin) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', skin === 'light-a' ? '#FAF9F4' : '#0A0A0A');
}

/** تطبيق الثيم على الصفحة كلها */
export function apply(m) {
  const th = effective(m);
  // السكين الفاتح اسمه light-a في CSS، والداكن اسمه dark
  const skin = th === 'dark' ? 'dark' : 'light-a';
  document.documentElement.setAttribute('data-skin', skin);
  // شريط المتصفح لازم ياخد لون الصفحة نفسها، وإلا بيبان أسود فوق شاشة كريمي
  paintMeta(skin);
  return th;
}

/** حفظ الاختيار وتطبيقه فورًا */
export function setMode(m) {
  const pick = MODES.indexOf(m) >= 0 ? m : 'light';
  try { localStorage.setItem(KEY, pick); } catch (e) { /* التخزين مقفول */ }
  return apply(pick);
}
