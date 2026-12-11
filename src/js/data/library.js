/**
 * مكتبة الملفات: رفع، بحث بفلاتر السنة/الترم/المادة، تقييم بالنجوم، تحميل.
 * الملف نفسه في Storage، والميتاداتا في جدول files.
 */
import { requireDb, humanError, getAuthUser, logRaw } from '../lib/supabase.js';
import { CONFIG } from '../lib/config.js';
import * as cache from './cache.js';

const ROW = 'id, title, description, storage_path, mime_type, byte_size, downloads, created_at, kind, part, ' +
  'uploader_id, subject_id, profiles!files_uploader_id_fkey(full_name, avatar_path), subjects(name, term_id, department_id, terms(year_id, position))';

/** سنة الملف من الشجرة المتداخلة */
function yearOf(r) {
  return r.subjects && r.subjects.terms ? r.subjects.terms.year_id : null;
}

/** ترم الملف */
function termOf(r) {
  return r.subjects ? r.subjects.term_id : null;
}


/** البحث لكلمات: الفاصلة والمسافة فاصلين، والرموز اللي بتكسر or() بتتشال */
function wordsOf(raw) {
  return String(raw || '')
    .toLowerCase()
    .split(/[,\s]+/)
    .map(function (w) { return w.replace(/[%()*\\]/g, '').trim(); })
    .filter(function (w) { return w.length > 0; });
}

/** قائمة الملفات مع فلاتر اختيارية */
export function listFiles(filters) {
  // تطبيع الفلاتر قبل المفتاح: {search:'',subjectId:''} و{} نفس الطلب بالظبط،
  // وكانوا مفتاحين مختلفين → نفس الاستعلام بيتنفذ مرتين في نفس اللحظة.
  const f = {
    search: String((filters && filters.search) || '').trim(),
    subjectId: (filters && filters.subjectId) || '',
    yearId: (filters && filters.yearId) || '',
    termId: (filters && filters.termId) || ''
  };
  const key = 'files:' + JSON.stringify(f);
  return cache.once(key, 20000, function () { return listFilesLoad(f, key); });
}

/** القراءة الفعلية للملفات (بعد الكاش) */
async function listFilesLoad(filters, key) {
  const sb = requireDb();
  let q = sb.from('files').select(ROW).order('created_at', { ascending: false }).limit(60);
  if (filters && filters.subjectId) q = q.eq('subject_id', filters.subjectId);
  // البحث: لو الملفات كلها محمّلة في الكاش، نفلتر محلياً بدل رحلة شبكة (كان 871ms لكل بحث)
  if (filters && filters.search) {
    const baseKey = 'files:' + JSON.stringify({ search: '', subjectId: filters.subjectId || '', yearId: filters.yearId || '', termId: filters.termId || '' });
    const base = cache.get(baseKey);
    if (base) {
      const words = wordsOf(filters.search);
      const rows0 = words.length ? base.filter(function (r) {
        const hay = ((r.title || '') + ' ' + (r.part || '')).toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) >= 0; });
      }) : base;
      cache.set(key, rows0, 20000);
      return rows0;
    }
  }
  if (filters && filters.search) {
    // أي فاصلة أو قوس أو % في البحث بتكسر صيغة or() — بنشيلهم بدل ما نبعت استعلام محقون
    const words = wordsOf(filters.search);
    words.forEach(function (w) {
      q = q.or('title.ilike.%' + w + '%,part.ilike.%' + w + '%');
    });
  }
  const { data, error } = await q;
  if (error) throw new Error(humanError(error));
  let rows = data || [];
  if (filters && filters.yearId) rows = rows.filter(function (r) { return yearOf(r) === filters.yearId; });
  if (filters && filters.termId) rows = rows.filter(function (r) { return termOf(r) === filters.termId; });
  cache.set(key, rows, 20000);
  return rows;
}

/** ملف واحد */
export async function getFile(id) {
  const sb = requireDb();
  // maybeSingle مش single: ملف مش موجود بيرجع null (شاشة «الملف مش موجود»)، مش خطأ شبكة
  const { data, error } = await sb.from('files').select(ROW).eq('id', id).maybeSingle();
  if (error) throw new Error(humanError(error));
  return data || null;
}

/** أنواع الملفات المسموحة في الـbucket — لازم تطابق إعدادات Storage */
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

/** امتداد الملف بحروف صغيرة */
function extOf(name) {
  return String(name || '').split('.').pop().toLowerCase();
}

/**
 * نوع الملف الصح وقت الرفع.
 * المتصفح على أندرويد كتير بيرجع نوع فاضي (file.type = '') لأي ملف من مدير الملفات
 * أو واتساب، وساعتها كان الرفع بيتبعت application/octet-stream والسيرفر يرفضه.
 * فبنعتمد على الامتداد الأول، وبعد كده على نوع المتصفح.
 */
export function mimeOf(file) {
  const byExt = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const guessed = byExt[extOf(file && file.name)];
  if (guessed) return guessed;
  const type = (file && file.type) || '';
  if (ALLOWED_TYPES.indexOf(type) >= 0) return type;
  throw new Error('نوع الملف ده مش مدعوم. المسموح: PDF أو صورة JPG/PNG.');
}

/** رفع ملف جديد: Storage الأول وبعدين الصف في الجدول */
export async function createFile(input) {
  const sb = requireDb();
  if (input.file.size > CONFIG.FILE_MAX_BYTES) throw new Error('الملف أكبر من الحد المسموح');
  const contentType = mimeOf(input.file);
  const { data: auth } = await getAuthUser();
  const safe = input.file.name.replace(/[^\w.\-]+/g, '_');
  const path = auth.user.id + '/' + Date.now() + '-' + safe;
  const up = await sb.storage.from(CONFIG.FILES_BUCKET).upload(path, input.file, {
    contentType: contentType, upsert: false
  });
  if (up.error) {
    // مسار تشخيصي: الرسالة الأصلية في الكونسول بس، والطالب بيشوف رسالة مفهومة
    logRaw('upload:storage', up.error);
    throw new Error(humanError(up.error));
  }
  let data = null;
  let error = null;
  try {
    const res = await sb.from('files').insert({
      uploader_id: auth.user.id,
      subject_id: input.subjectId || null,
      title: input.title.trim(),
      description: input.description ? input.description.trim() : null,
      storage_path: path,
      mime_type: contentType,
      byte_size: input.file.size,
      kind: input.kind || null,
      part: input.part || null
    }).select('id').single();
    data = res.data;
    error = res.error;
  } catch (e) {
    error = e;
  }
  if (error) {
    logRaw('upload:insert', error);
    // الصف مااتعملش: الملف اللي اترفع في الـStorage يبقى يتيم — بنمسحه
    // عشان مايفضلش ياخد مساحة ومحدش شايفه في المكتبة
    try { await sb.storage.from(CONFIG.FILES_BUCKET).remove([path]); } catch (e) { /* المسح الفاشل مايمنعش الرسالة */ }
    throw new Error(humanError(error));
  }
  return data;
}

/**
 * حذف ملف: الملف من الـStorage الأول وبعدها الصف.
 * مسموح لصاحب الملف بس، والقاعدة (RLS) هي اللي بتمنع غيره.
 */
export async function deleteFile(id, storagePath) {
  const sb = requireDb();
  if (storagePath) {
    const { error: se } = await sb.storage.from(CONFIG.FILES_BUCKET).remove([storagePath]);
    if (se) throw new Error(humanError(se));
  }
  const { error } = await sb.from('files').delete().eq('id', id);
  if (error) throw new Error(humanError(error));
  cache.clear('files:');
  cache.clear('file:');
  return true;
}

/** رابط تحميل مؤقت للملف */
export async function downloadUrl(storagePath) {
  const sb = requireDb();
  const { data, error } = await sb.storage.from(CONFIG.FILES_BUCKET).createSignedUrl(storagePath, 60);
  if (error) throw new Error(humanError(error));
  return data.signedUrl;
}

/** تسجيل تحميل (الدالة بتزود العدّاد في الداتابيز) */
export async function registerDownload(fileId) {
  const sb = requireDb();
  const { error } = await sb.rpc('register_download', { fid: fileId });
  if (error) throw new Error(humanError(error));
}

/** تقييم الملف بالنجوم (نجمة واحدة لكل مستخدم) */
export async function rateFile(fileId, stars) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const { error } = await sb.from('file_ratings')
    .upsert({ file_id: fileId, user_id: auth.user.id, stars }, { onConflict: 'file_id,user_id' });
  if (error) throw new Error(humanError(error));
}

/** كل تقييمات ملف: المتوسط وتقييمي أنا */
export async function ratingOf(fileId) {
  const sb = requireDb();
  const { data, error } = await sb.from('file_ratings').select('stars, user_id').eq('file_id', fileId);
  if (error) throw new Error(humanError(error));
  const { data: auth } = await getAuthUser();
  const rows = data || [];
  const mine = rows.filter(function (r) { return r.user_id === auth.user.id; })[0];
  const avg = rows.length ? rows.reduce(function (s, r) { return s + r.stars; }, 0) / rows.length : 0;
  return { avg: avg, count: rows.length, mine: mine ? mine.stars : 0 };
}

/** تسجيلات الجلسات اللي خلصت (المكتبة) — مع اسم المادة وصاحب الجلسة */
export function listRecordings() {
  // نفس كاش الملفات: التنقل بين الشاشات مايدفعش RTT كل مرة
  return cache.once('recordings', 20000, async function () {
    const sb = requireDb();
    const { data, error } = await sb.from('session_recordings')
      .select('id, session_id, title, storage_path, minutes, created_at, sessions(title, starts_at, subjects(name))')
      .order('created_at', { ascending: false }).limit(50);
    if (error) throw new Error(humanError(error));
    return data || [];
  });
}
