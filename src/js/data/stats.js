/**
 * أرقامي: ساعات المذاكرة، عدد الجلسات، الملفات، والسلسلة اليومية.
 * الساعات والسلسلة بتيجي من السيرفر (sessions_bundle.my_summary) لأنها بتتحسب
 * من session_closures، يعني الوقت الفعلي اللي اتدرس فعلًا.
 * مفيش أي جمع من صفوف الجلسات هنا: الجلسة المخططة مش ساعات مذاكرة،
 * والجمع في المتصفح هو اللي كان بيضخّم الرقم (5 جلسات × 90 دقيقة = 7:30 من غير مذاكرة).
 */
import { CONFIG } from '../lib/config.js';
import * as cache from './cache.js';
import { getBundle } from './bundle.js';

/** إحصائياتي: الأرقام من الحزمة + عدد ملفاتي */
export function myStats() {
  return cache.once('stats:me', 20000, myStatsLoad);
}

/** آخر جلسة من الحزمة → نفس الشكل اللي الشاشات بتقراه */
function lastRow(s) {
  if (!s) return null;
  return {
    id: s.id,
    title: s.title || '',
    starts_at: s.starts_at,
    subjects: s.subject_name ? { name: s.subject_name } : null
  };
}

async function myStatsLoad() {
  const b = await getBundle();       // لو فشلت: الشاشة تفضل على الهيكل بدل أرقام غلط
  const sum = b.summary;             // معلّق أو موقوف: null — مش خطأ، بس مفيش أرقام
  return {
    minutes: (sum && sum.total_minutes) || 0,
    weekMinutes: (sum && sum.week_minutes) || 0,
    sessions: (sum && sum.sessions_count) || 0,
    files: (sum && sum.files_count) || 0,
    streak: (sum && sum.streak_days) || 0,
    goalHours: CONFIG.WEEK_GOAL_HOURS,
    last: lastRow(sum && sum.last_session)
  };
}
