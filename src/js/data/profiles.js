/**
 * الملف الشخصي: قراءة وكتابة بيانات المستخدم وصورته.
 * الصورة بتتضغط في المتصفح قبل الرفع (js/ui/avatar.js) وبترفع على Storage.
 */
import { requireDb, humanError, getAuthUser } from '../lib/supabase.js';
import { currentSession } from './auth.js';
import { compressAvatar } from '../ui/avatar.js';
import { CONFIG } from '../lib/config.js';

// status: pending / active / suspended
const COLUMNS = 'id, full_name, avatar_path, year_id, department_id, role, status, theme, years(name)';
// البيانات الحساسة (الواتس/المخاطبة/الظهور في اللوحة) مكانها profile_private مش profiles
const PRIVATE_COLS = 'user_id, whatsapp, gender, show_on_board';
const PRIVATE_KEYS = ['whatsapp', 'gender', 'show_on_board'];


/**
 * معرّف المستخدم من التوكن المحلي (من غير شبكة). الـJWT فيه sub، فهو نفس الـid
 * اللي getUser بيرجعه، بس من غير ثانية كاملة من مصر. الشبكة بتبقى احتياطي بس.
 */
async function meIdFast() {
  try {
    const s = await currentSession();
    if (s && s.user && s.user.id) return s.user.id;
  } catch (e) { /* نكمل بالشبكة */ }
  const { data: auth } = await getAuthUser();
  return auth && auth.user ? auth.user.id : null;
}

/**
 * رجوع الحساب بعد طلب حذفه: 30 يوم سماح.
 * 'restored' أو 'active' يعني الحساب رجع، و'purge_pending' يعني المدة خلصت.
 */
export async function restoreAccount() {
  const sb = requireDb();
  const { data, error } = await sb.rpc('restore_my_account');
  if (error) throw new Error(humanError(error));
  return String(data || '');
}

/** طلب حذف الحساب: بيقفل الحساب على طول، والسماح 30 يوم (مفيش arguments) */
export async function requestDeleteAccount() {
  const sb = requireDb();
  const { data, error } = await sb.rpc('delete_my_account');
  if (error) throw new Error(humanError(error));
  return data || null;
}

/** الملف الشخصي للمستخدم الحالي */
export async function getMe() {
  const sb = requireDb();
  const uid = await meIdFast();
  if (!uid) return null;
  // الصف العام والصف الخاص مستقلين تمامًا: بنطلبهم مع بعض بدل رحلة ورا رحلة (~400ms أوفر)
  const [pub, priv] = await Promise.all([
    sb.from('profiles').select(COLUMNS).eq('id', uid).single(),
    sb.from('profile_private').select(PRIVATE_COLS).eq('user_id', uid).maybeSingle()
  ]);
  // id قديم في التوكن المحلي (حساب تاني في نفس المتصفح)؟ نجيب الـid المؤكد من السيرفر ونجرب تاني
  if (pub.error && pub.error.code === 'PGRST116') {
    const { data: auth } = await getAuthUser();
    const fresh = auth && auth.user ? auth.user.id : null;
    if (fresh && fresh !== uid) {
      const [pub2, priv2] = await Promise.all([
        sb.from('profiles').select(COLUMNS).eq('id', fresh).single(),
        sb.from('profile_private').select(PRIVATE_COLS).eq('user_id', fresh).maybeSingle()
      ]);
      if (!pub2.error) return withAvatarUrl(sb, await mergePrivate(sb, fresh, pub2.data));
      throw new Error(humanError(pub2.error));
    }
  }
  if (pub.error) throw new Error(humanError(pub.error));
  return withAvatarUrl(sb, mergePrivateRow(pub.data, priv.data));
}

/** ضم صف profile_private (اللي اتجاب بالفعل) على صف الملف الشخصي */
function mergePrivateRow(row, data) {
  if (!row) return row;
  // مفيش صف خاص لسه: بنسيب الحقول فاضية بدل ما نكسر الشاشة
  if (!data) return Object.assign({}, row, { whatsapp: null, gender: null, show_on_board: true });
  return Object.assign({}, row, { whatsapp: data.whatsapp, gender: data.gender, show_on_board: data.show_on_board });
}

/**
 * ضم صف profile_private اللي بيتقرأ من السيرفر (بعد الحفظ).
 * الدالة دي كانت مطلوبة في مكانين ومش معرّفة خالص، فكان أي حفظ للملف
 * بيرمي ReferenceError ويعرض «حصل خطأ غير متوقع» رغم إن الحفظ نفسه نجح.
 */
async function mergePrivate(sb, uid, row) {
  if (!row) return row;
  const { data } = await sb.from('profile_private').select(PRIVATE_COLS).eq('user_id', uid).maybeSingle();
  return mergePrivateRow(row, data || null);
}

/** إضافة رابط الصورة العامة للصف */
function withAvatarUrl(sb, row) {
  if (!row) return row;
  const url = row.avatar_path
    ? sb.storage.from(CONFIG.AVATARS_BUCKET).getPublicUrl(row.avatar_path).data.publicUrl
    : null;
  return Object.assign({}, row, { avatar_url: url });
}

/** رابط الصورة العامة من مسارها في التخزين (أو null) */
export function avatarUrl(path) {
  if (!path) return null;
  const sb = requireDb();
  return sb.storage.from(CONFIG.AVATARS_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** تحديث بيانات الملف (الاسم/السنة/المخاطبة/الظهور في اللوحة) */
export async function updateProfile(patch) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const priv = {}; const pub = {};
  Object.keys(patch || {}).forEach(function (k) {
    if (PRIVATE_KEYS.indexOf(k) >= 0) priv[k] = patch[k]; else pub[k] = patch[k];
  });
  if (Object.keys(priv).length) {
    priv.user_id = auth.user.id;
    const up = await sb.from('profile_private').upsert(priv, { onConflict: 'user_id' });
    if (up.error) throw new Error(humanError(up.error));
  }
  let row = null;
  if (Object.keys(pub).length) {
    // مفيش RETURNING هنا: الصلاحيات على مستوى الأعمدة، فبنكتب وبعدها بنقرا بالاسم
    const up = await sb.from('profiles').update(pub).eq('id', auth.user.id);
    if (up.error) throw new Error(humanError(up.error));
    const back = await sb.from('profiles').select(COLUMNS).eq('id', auth.user.id).single();
    row = back.data || null;
  }
  // نرجّع الصف كامل بعد الحفظ عشان الشاشة تتحدث صح
  if (!row) {
    const again = await sb.from('profiles').select(COLUMNS).eq('id', auth.user.id).single();
    row = again.data || null;
  }
  // الحفظ نجح والقراءة اللي بعده فشلت: مفيش خطأ حفظ.
  // زمان كان بيرجع null ويكمّل في الدمج فبيرمي TypeError،
  // والشاشة كانت تعرض «حصل خطأ غير متوقع» بعد حفظ ناجح فعلاً.
  if (!row) return null;
  return withAvatarUrl(sb, await mergePrivate(sb, auth.user.id, row));
}

/**
 * حفظ المظهر على الحساب.
 * الصلاحيات على profiles على مستوى الأعمدة، فأي RETURNING بيرجع 403:
 * بنكتب من غير .select() ونكتفي بالخطأ من عدمه.
 */
export async function saveTheme(theme) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  if (!auth || !auth.user) return;
  const { error } = await sb.from('profiles').update({ theme: theme }).eq('id', auth.user.id);
  if (error) throw new Error(humanError(error));
}

/** رفع صورة شخصية: ضغط في المتصفح ثم رفع ثم تحديث المسار */
export async function uploadAvatar(file) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const blob = await compressAvatar(file);
  const path = auth.user.id + '/avatar-' + Date.now() + '.webp';
  const up = await sb.storage.from(CONFIG.AVATARS_BUCKET).upload(path, blob, {
    contentType: 'image/webp', upsert: true, cacheControl: '3600'
  });
  if (up.error) throw new Error(humanError(up.error));
  return updateProfile({ avatar_path: path });
}

/** قائمة الطلبة (للأسماء في الجلسات واللوحة) */
export async function listProfiles() {
  const sb = requireDb();
  const { data, error } = await sb.from('profiles').select(COLUMNS).order('full_name').limit(200);
  if (error) throw new Error(humanError(error));
  return (data || []).map(function (row) { return withAvatarUrl(sb, row); });
}
