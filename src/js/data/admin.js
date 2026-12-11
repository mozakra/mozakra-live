/**
 * طبقة داتا لوحة الأدمن: كل الكويريز بتاعة اللوحة هنا.
 * الحماية في الداتابيز: كل دالة RPC بتتحقق is_admin() وبترفض غير الأدمن.
 */
import { requireDb, humanError } from '../lib/supabase.js';

/** إحصائيات عامة: مستخدمين، جلسات، ملفات، دقايق مذاكرة، رسايل */
export async function adminStats() {
  const { data, error } = await requireDb().rpc('admin_stats');
  if (error) throw new Error(humanError(error));
  return data || {};
}

/**
 * صفحة من الأعضاء: 20 صف افتراضي، مع فلتر حالة على السيرفر.
 * admin_users بترجع total_count مع كل صف عشان نعرف في كام واحد ورا.
 */
export async function adminUsersPage(opts) {
  const o = opts || {};
  // p_q: بحث على السيرفر في الاسم/الإيميل/الواتس، والـtotal_count بيعد نتيجة البحث
  const args = { lim: o.lim || 20, off: o.off || 0, status_filter: o.status || null, p_q: o.q || null };
  const { data, error } = await requireDb().rpc('admin_users', args);
  if (error) throw new Error(humanError(error));
  const rows = data || [];
  return { rows: rows, total: rows.length ? Number(rows[0].total_count || rows.length) : 0 };
}

/** أول صفحة بس (للتوافق مع باقي الشاشات) */
export async function adminUsers() {
  const page = await adminUsersPage({ lim: 20, off: 0 });
  return page.rows;
}

/** تغيير حالة حساب: pending -> active أو suspended */
export async function setUserStatus(id, action) {
  const map = {
    approve: 'approve_user', reject: 'reject_user',
    suspend: 'suspend_user', reactivate: 'reactivate_user'
  };
  const fn = map[action];
  if (!fn) throw new Error('unknown action');
  const { error } = await requireDb().rpc(fn, { target: id });
  if (error) throw new Error(humanError(error));
}

/** كل الجلسات (آخر 100) */
export async function adminSessions() {
  const { data, error } = await requireDb().rpc('admin_sessions');
  if (error) throw new Error(humanError(error));
  return data || [];
}

/** تغيير دور مستخدم بين student و admin */
export async function setRole(userId, role) {
  const { error } = await requireDb().rpc('admin_set_role', { target: userId, new_role: role });
  if (error) throw new Error(humanError(error));
}

/** كل ملفات المكتبة (لأي مستخدم) */
export async function adminFiles() {
  const { data, error } = await requireDb().from('files')
    .select('id, title, storage_path, mime_type, byte_size, downloads, created_at, profiles!files_uploader_id_fkey(full_name)')
    .order('created_at', { ascending: false }).limit(200);
  if (error) throw new Error(humanError(error));
  return data || [];
}

/** تعديل عنوان ملف */
export async function renameFile(id, title) {
  const { error } = await requireDb().from('files').update({ title: title }).eq('id', id);
  if (error) throw new Error(humanError(error));
}

/** حذف ملف: من Storage الأول وبعدين الصف */
export async function removeFile(id, storagePath) {
  const sb = requireDb();
  if (storagePath) {
    const rm = await sb.storage.from('mozakra-files').remove([storagePath]);
    if (rm.error) throw new Error(humanError(rm.error));
  }
  const { error } = await sb.from('files').delete().eq('id', id);
  if (error) throw new Error(humanError(error));
}

/** حذف جلسة بالكامل (الأعضاء والشات بيتشالوا معاها) */
export async function removeSession(id) {
  const { error } = await requireDb().from('sessions').delete().eq('id', id);
  if (error) throw new Error(humanError(error));
}
