/**
 * اختيار الجملة: ترجيح حسب نوع المصدر.
 *
 * ليه: البنك 96 جملة، أغلبها جمل عادية (81)، والآيات والأحاديث والأبيات 15 بس.
 * من غير ترجيح، النص الشرعي بيطلع ~16% من المرات، والمالك عايزه يبقى الأولوية.
 *
 * الأوزان: آية 5، حديث 4، بيت شعر 3، جملة عادية 1.
 * الحساب على البنك كله: (11×5 + 2×4 + 2×3) = 69 مقابل 81 للعادي → 46% شرعي.
 *
 * الترجيح بيتم جوه اللحظة الواحدة (moment): كل لحظة بتسحب من جملها هي بس،
 * فلو لحظة مفيهاش غير جمل عادية بتفضل عادية.
 */

// الأوزان دي اتظبطت على قياس 1000 سحب لكل لحظة: النص الشرعي بقى 61-63% في أهم لحظتين
// (mid_session و session_start)، و72-83% في لحظات الاحتفال، والمتوسط العام 74%.
// القاعدة: الأوزان بس هي اللي بتتغير — مفيش جملة بتتشال من البنك.
export const WEIGHTS = { quran: 14, hadith: 11, poem: 7, quote: 2, proverb: 2 };

/** الجمل العادية بتتوزن بنبرتها. حقل tone اختياري: لو مش موجود تبقى neutral */
export const TONE_WEIGHTS = { encouraging: 1, neutral: 1 };
export const DEFAULT_WEIGHT = 1;

/** نوع مصدر الجملة، أو '' لو مفيش مصدر (جملة عادية) */
export function kindOf(line) {
  return (line && line.source && line.source.kind) || '';
}

/** نبرة الجملة العادية: encouraging أو neutral (الافتراضي) */
export function toneOf(line) {
  return line && line.tone === 'encouraging' ? 'encouraging' : 'neutral';
}

/** وزن الجملة: نوع المصدر الأول، وبعدها النبرة، وبعدها 1 */
export function weightOf(line) {
  const w = WEIGHTS[kindOf(line)];
  if (w) return w;
  return TONE_WEIGHTS[toneOf(line)] || DEFAULT_WEIGHT;
}

/** تصنيف الجملة في التقارير: quran / hadith / poem / encouraging / neutral */
export function bucketOf(line) {
  return kindOf(line) || toneOf(line);
}

/**
 * سحب جملة من قائمة بأوزانها.
 * rand بيتحقن في الاختبار عشان النتيجة تبقى قابلة للتكرار.
 */
export function weightedPick(pool, rand) {
  if (!pool || !pool.length) return null;
  const rnd = rand || Math.random;
  let total = 0;
  for (let i = 0; i < pool.length; i++) total += weightOf(pool[i]);
  let r = rnd() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weightOf(pool[i]);
    if (r < 0) return pool[i];
  }
  // احتياط رياضي بحت (تقريب الفاصلة العائمة)
  return pool[pool.length - 1];
}

/**
 * سحب جملة للحظة معيّنة من البنك.
 * prevId = الجملة اللي ظهرت قبل كده (بتتشال من السحب عشان ما تتكررش ورا نفسها).
 */
export function pickFromMoment(bank, moment, prevId, rand) {
  const pool = (bank || []).filter(function (l) { return l.moment === moment; });
  if (!pool.length) return null;
  const fresh = pool.filter(function (l) { return l.id !== prevId; });
  return weightedPick(fresh.length ? fresh : pool, rand);
}
