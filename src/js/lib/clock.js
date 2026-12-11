/**
 * ساعة السيرفر: تايمر الجلسة لازم يمشي على وقت السيرفر مش على ساعة الموبايل،
 * لأن ساعة الجهاز ممكن تكون غلط أو اتغيّرت في النص.
 *
 * الطريقة: بنقيس وقت السيرفر من هيدر Date بتاع Supabase بـ3 طلبات،
 * بناخد أدقهم (أقل RTT)، وبعدها الوقت بيتحسب من ساعة الـmonotonic (performance.now)
 * مش من Date.now — فتغيير ساعة الجهاز بعد المزامنة مش بيأثر خالص.
 */
import { CONFIG } from './config.js';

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

/** قياس واحد: بيرجع RTT ولحظة منتصف الطلب ووقت السيرفر عندها */
async function probe() {
  const t0 = mono();
  const res = await fetch(CONFIG.SUPABASE_URL + '/rest/v1/', { method: 'HEAD', cache: 'no-store' });
  const t1 = mono();
  const h = res.headers.get('date');
  if (!h) return null;
  const s = new Date(h).getTime();
  if (!Number.isFinite(s)) return null;
  // هيدر Date دقته ثانية كاملة (بيتقرّب لتحت)، فبناخد منتصف الثانية
  return { rtt: t1 - t0, mid: (t0 + t1) / 2, t1: t1, serverMid: s + 500 };
}

/**
 * مزامنة الساعة: 3 قياسات، وأدقهم (أقل RTT) هو اللي بيتحسب عليه.
 * بيتنادى أول ما الغرفة تفتح وكل دقيقة طول ما احنا جوّهها.
 */
export async function syncClock() {
  if (!CONFIG.SUPABASE_URL || typeof fetch !== 'function') return clockOffset();
  const got = [];
  for (let i = 0; i < 3; i++) {
    try {
      const p = await probe();
      if (p) got.push(p);
    } catch (e) { /* قياس فشل: بنكمل بالباقي */ }
  }
  if (!got.length) return clockOffset();
  got.sort(function (a, b) { return a.rtt - b.rtt; });
  const best = got[0];
  monoAnchor = best.t1;
  serverAnchor = best.serverMid + (best.t1 - best.mid);
  synced = true;
  return clockOffset();
}
