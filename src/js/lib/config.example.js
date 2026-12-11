/**
 * إعدادات المنصة في مكان واحد.
 * الملف ده هو المكان الوحيد اللي بيتغير لما نربط سوبا بيز:
 * حط SUPABASE_URL و SUPABASE_ANON_KEY (المفتاح العام anon فقط، مش service_role).
 * لو الاتنين فاضيين، التطبيق بيعرض شاشة «الإعدادات ناقصة» بدل ما ينهار.
 */
export const CONFIG = {
  SUPABASE_URL: 'https://YOUR-PROJECT.supabase.co',
  // المفتاح العام anon (آمن إنه يبان في المتصفح، كل الأمان في RLS)
  SUPABASE_ANON_KEY: 'YOUR-ANON-KEY',
  // اسم bucket ملفات المكتبة
  FILES_BUCKET: 'mozakra-files',
  AVATARS_BUCKET: 'avatars',
  DEFAULT_LANG: 'ar',
  AVATAR_MAX_PX: 512,               // أقصى بعد للصورة الشخصية بعد الضغط
  AVATAR_MAX_BYTES: 400 * 1024,     // أقصى حجم للصورة الشخصية بعد الضغط
  AVATAR_QUALITY: 0.82,             // جودة webp
  FILE_MAX_BYTES: 15 * 1024 * 1024, // أقصى حجم لملف المكتبة (15 ميجا)
  IMAGE_MAX_PX: 1600,               // أقصى بعد لصور المكتبة قبل الرفع
  IMAGE_MAX_BYTES: 900 * 1024,      // أقصى حجم لصورة المكتبة بعد الضغط
  CHAT_MAX_LEN: 1000,               // أقصى طول للرسالة (يطابق قيد الجدول)
  CHAT_MAX_ROWS: 200,               // أقصى عدد رسايل محفوظة لكل جلسة
  SESSION_MIN_MINUTES: 10,
  SESSION_MAX_PERIODS: 6,
  WEEK_GOAL_HOURS: 20              // هدف الأسبوع اللي بيظهر في الشريط العلوي
};

/** هل الإعدادات مكتملة؟ (يعني نقدر نكلم سوبا بيز) */
export function isConfigured() {
  return Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
}
