/**
 * ضغط الصور قبل الرفع في المتصفح (صور بس — الـ PDF مش بيتضغط).
 * بنصغّر لأقصى بعد مسموح، ونحوّل لـ webp، ونقلل الجودة لحد ما تحت الحد.
 */
import { CONFIG } from '../lib/config.js';

/** هل الملف صورة؟ */
export function isImage(file) {
  return Boolean(file && /^image\//.test(file.type));
}

/** هل الملف PDF؟ */
export function isPdf(file) {
  return Boolean(file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '')));
}

/** تحميل الصورة كعنصر جاهز للرسم */
function loadImage(file) {
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('الصورة مش مقروءة')); };
    img.src = url;
  });
}

/** رسم الصورة بمقاس مصغّر على canvas */
function draw(img, maxPx) {
  const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** canvas → blob webp بجودة معينة */
function toBlob(canvas, quality) {
  return new Promise(function (resolve) {
    canvas.toBlob(function (b) { resolve(b); }, 'image/webp', quality);
  });
}

/**
 * الضغط الكامل. بيرجع File جديد باسم .webp، أو يرمي خطأ مفهوم.
 * maxPx و maxBytes اختياريين (للبروفايل قيم أصغر).
 */
export async function compressImage(file, options) {
  if (!isImage(file)) throw new Error('الملف مش صورة');
  const maxPx = (options && options.maxPx) || CONFIG.IMAGE_MAX_PX;
  const maxBytes = (options && options.maxBytes) || CONFIG.IMAGE_MAX_BYTES;
  const img = await loadImage(file);
  const canvas = draw(img, maxPx);
  let quality = CONFIG.AVATAR_QUALITY;
  let blob = await toBlob(canvas, quality);
  while (blob && blob.size > maxBytes && quality > 0.4) {
    quality -= 0.1;
    blob = await toBlob(canvas, quality);
  }
  if (!blob) throw new Error('مقدرناش نضغط الصورة، جرب صورة تانية');
  if (blob.size > maxBytes) throw new Error('الصورة كبيرة حتى بعد الضغط');
  const name = (file.name || 'image').replace(/\.[^.]+$/, '') + '.webp';
  return new File([blob], name, { type: 'image/webp' });
}
