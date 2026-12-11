/**
 * أيقونة نوع الملف: ورقة بزاوية مطوية، ولون حسب النوع.
 * كل الألوان من متغيرات الشكل، فبتتغيّر مع الثيم لوحدها (مفيش لون مكتوب هنا).
 */
import { esc } from './dom.js';

const IMG = /image|jpe?g|png|webp|gif|heic/i;

/** اسم النوع اللي بيتقرا في aria-label */
export function typeLabel(mime) {
  if (!mime) return '';
  if (mime.indexOf('pdf') >= 0) return 'PDF';
  return IMG.test(mime) ? 'IMG' : '';
}

/** الأيقونة كـSVG: لون مختلف للـPDF وللصور */
export function fileIcon(mime, cls) {
  const pdf = Boolean(mime) && mime.indexOf('pdf') >= 0;
  const tint = pdf ? 'var(--err)' : (mime && IMG.test(mime) ? 'var(--ok)' : 'var(--muted2)');
  const inner = pdf
    ? '<path d="M9 12.6h1.9a1.4 1.4 0 0 1 0 2.8H9z"/><path d="M9 12.6V18"/>'
    : '<circle cx="9.6" cy="12.6" r="1.2"/><path d="m8.4 18 3.1-3.6 2.4 2.7 1.3-1.5 1.2 1.4"/>';
  return '<svg class="' + esc(cls || 'fic') + '" viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
    'stroke="' + tint + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ' +
    'role="img" aria-label="' + esc(typeLabel(mime)) + '">' +
    '<path d="M14 3.2H7.2A2.2 2.2 0 0 0 5 5.4v13.2a2.2 2.2 0 0 0 2.2 2.2h9.6a2.2 2.2 0 0 0 2.2-2.2V8z"/>' +
    '<path d="M14 3.2V8h4.8"/>' + inner + '</svg>';
}

/** سهم تحميل (مش مربع فاضي): تاني في صينية */
export function downloadIcon() {
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 4v9"/><path d="m8.2 10.2 3.8 3.8 3.8-3.8"/>' +
    '<path d="M5 17.5v1.2A1.8 1.8 0 0 0 6.8 20.5h10.4A1.8 1.8 0 0 0 19 18.7v-1.2"/></svg>';
}
