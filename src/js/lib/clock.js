/**
 * ساعة السيرفر: تايمر الجلسة لازم يمشي على وقت السيرفر مش على ساعة الموبايل،
 * لأن ساعة الجهاز ممكن تكون غلط أو اتغيّرت.
 */
import { CONFIG } from './config.js';

let offset = 0;
let synced = false;

/** الوقت الحالي بوقت السيرفر (بيرجع لساعة الجهاز لو السيرفر مالوش رد) */
export function serverNow() { return Date.now() + offset; }
export function clockSynced() { return synced; }
export function clockOffset() { return offset; }

/** بيقيس الفرق بين ساعة الجهاز والسيرفر مرة واحدة من هيدر Date */
export async function syncClock() {
  if (!CONFIG.SUPABASE_URL || typeof fetch !== 'function') return offset;
  const t0 = Date.now();
  try {
    const res = await fetch(CONFIG.SUPABASE_URL + '/rest/v1/', { method: 'HEAD', cache: 'no-store' });
    const h = res.headers.get('date');
    if (h) {
      const server = new Date(h).getTime();
      if (Number.isFinite(server)) {
        offset = server - Math.round((t0 + Date.now()) / 2);
        synced = true;
      }
    }
  } catch (e) { /* مفيش اتصال: نكمل بساعة الجهاز */ }
  return offset;
}
