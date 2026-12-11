/**
 * صورة البروفايل: بتستخدم محرك الضغط المشترك بمقاسات صغيرة (512 بكسل / 400KB).
 */
import { CONFIG } from '../lib/config.js';
import { compressImage, isImage } from './image.js';

/** هل الملف صورة مدعومة؟ */
export { isImage };

/** ضغط صورة البروفايل وإرجاع File جاهز للرفع */
export async function compressAvatar(file) {
  if (!isImage(file)) throw new Error('اختار صورة (jpg أو png)');
  return compressImage(file, {
    maxPx: CONFIG.AVATAR_MAX_PX,
    maxBytes: CONFIG.AVATAR_MAX_BYTES
  });
}
