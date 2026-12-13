/**
 * حزمة الرئيسية: جلسة واحدة بترجع الجلسات الجاية والعدّاد وملخص أرقامي.
 * الـRPC بيرجع صفوف مسطّحة، والواجهة بتقرأ الشكل المتداخل القديم —
 * فبنحوّل هنا في طبقة الداتا، والشاشات مش بتعرف إن الشكل اتغير.
 */
import { requireDb, humanError, logRaw } from '../lib/supabase.js';
import * as cache from './cache.js';

/** صف مسطّح من الـRPC → الشكل اللي الشاشات بتقراه */
function shape(s) {
  return {
    id: s.id,
    title: s.title,
    goal: s.goal,
    starts_at: s.starts_at,
    periods: s.periods,
    period_minutes: s.period_minutes,
    break_minutes: s.break_minutes,
    visibility: s.visibility,
    closed_at: s.closed_at,
    paused_at: s.paused_at || null,
    owner_id: s.owner_id,
    file_id: s.file_id,
    subject_id: s.subject_id,
    profiles: { full_name: s.owner_name || '', avatar_path: s.owner_avatar || null },
    subjects: s.subject_name ? { name: s.subject_name } : null,
    files: s.file_title ? { title: s.file_title } : null
  };
}

/** الحزمة كاملة (كاش 20 ثانية عشان التنقل مايدفعش RTT) */
export function getBundle() {
  return cache.once('bundle:home', 20000, async function () {
    const sb = requireDb();
    const { data, error } = await sb.rpc('sessions_bundle');
    if (error) {
      logRaw('bundle', error);
      throw new Error(humanError(error));
    }
    const b = data || {};
    return {
      upcoming: (b.upcoming || []).map(shape),
      live: b.live_counts || { sessions: 0, students: 0 },
      // معلّق أو موقوف: الـRPC بيرجع null — مش خطأ، مجرد مفيش أرقام
      summary: b.my_summary || null
    };
  });
}

/**
 * العدّاد اللحظي: من غير كاش خالص.
 * بيتنادى مع كل حدث Realtime (دخول/خروج عضو، فتح/قفل جلسة) فلازم يبقى فوري.
 */
export async function liveCounts() {
  const sb = requireDb();
  const { data, error } = await sb.rpc('live_counts');
  if (error) {
    logRaw('live_counts', error);
    throw new Error(humanError(error));
  }
  return { sessions: (data && data.sessions) || 0, students: (data && data.students) || 0 };
}
