/**
 * ساعة السيرفر: تايمر الجلسة لازم يمشي على وقت السيرفر مش على ساعة الموبايل،
 * لأن ساعة الجهاز ممكن تكون غلط أو اتغيّرت في النص.
 *
 * الطريقة: بنقيس وقت السيرفر من هيدر Date بتاع ملف من نفس الدومين بـ3 طلبات،
 * بناخد أدقهم (أقل RTT)، وبعدها الوقت بيتحسب من ساعة الـmonotonic (performance.now)
 * مش من Date.now — فتغيير ساعة الجهاز بعد المزامنة مش بيأثر خالص.
 */
const BOOT_WALL = Date.now();   // احتياطي لو performance.now مش موجود

let monoAnchor = 0;      // performance.now() لحظة القياس
let serverAnchor = 0;    // وقت السيرفر في نفس اللحظة
let synced = false;

/** ساعة monotonic: بتمشي للأمام بس، ومش بتتأثر بتغيير ساعة الجهاز */
function mono() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') return performance.now();
  return Date.now() - BOOT_WALL;
}

/** الوقت الحالي بوقت السيرفر (ساعة الجهاز لو مفيش مزامنة) */
export function serverNow() {
  if (!synced) return Date.now();
  return Math.round(serverAnchor + (mono() - monoAnchor));
}
export function clockSynced() { return synced; }
export function clockOffset() { return serverNow() - Date.now(); }

/**
 * قياس واحد: طلب HEAD على ملف من نفس الدومين، وبنقرا هيدر Date بتاعه.
 * لازم نفس الدومين: هيدر Date على دومين تاني (Supabase) مش مقروء من المتصفح
 * بسبب CORS، وده اللي كان بيخلي المزامنة تفشل من غير ما حد ياخد باله.
 */
async function probe() {
  const t0 = mono();
  const res = await fetch('version.txt?t=' + Math.round(t0), {
    method: 'HEAD',
    cache: 'no-store'
  });
  const t1 = mono();
  if (!res || !res.ok) return null;
  const h = res.headers.get('date');
  if (!h) return null;
  const s = new Date(h).getTime();
  if (!Number.isFinite(s)) return null;
  // هيدر Date دقته ثانية كاملة (بيتقرّب لتحت)، فبناخد منتصف الثانية
  return { rtt: t1 - t0, mid: (t0 + t1) / 2, serverMid: s + 500 };
}

/**
 * مزامنة الساعة: 3 قياسات بالتوازي، وأدقهم (أقل RTT) هو اللي بيتحسب عليه.
 * بيتنادى أول ما الغرفة تفتح وكل دقيقة طول ما احنا جوّهها.
 * من غير المزامنة دي التايمر بيمشي على ساعة الموبايل، وده بيفرق دقايق
 * لو ساعة الجهاز غلط: العدّاد بيقول حاجة والداتابيز بتقفل بحساب تاني.
 */
export async function syncClock() {
  try {
    // أول مرة: 3 قياسات (نختار أدقهم). بعد كده قياس واحد كل دقيقة كفاية للانحراف.
    const runs = synced ? 1 : 3;
    const probes = [];
    for (let i = 0; i < runs; i++) probes.push(probe());
    const all = await Promise.all(probes);
    const good = all.filter(function (p) { return p && Number.isFinite(p.rtt); });
    if (!good.length) return clockOffset();
    good.sort(function (a, b) { return a.rtt - b.rtt; });
    const best = good[0];
    serverAnchor = best.serverMid;
    monoAnchor = best.mid;
    synced = true;
    return clockOffset();
  } catch (e) {
    return clockOffset();
  }
}

/* eslint-disable no-unused-vars */
