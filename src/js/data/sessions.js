/**
 * الجلسات: إنشاء، قراءة، طلبات انضمام، قبول/رفض، إغلاق.
 * كل العمليات على الداتابيز هنا، والواجهة بتستدعي الدوال دي بس.
 */
import { requireDb, humanError, getAuthUser } from '../lib/supabase.js';
import * as cache from './cache.js';
import { getBundle } from './bundle.js';
import { currentRouteString } from '../lib/nav.js';

const ROW = 'id, title, goal, starts_at, periods, period_minutes, break_minutes, visibility, closed_at, paused_at, ' +
  'owner_id, file_id, subject_id, profiles!sessions_owner_id_fkey(full_name, avatar_path), ' +
  'subjects(name), files(title)';

/**
 * تنضيف الجلسات القديمة (أكتر من 6 ساعات) — بينده مرة مع كل فتحة للتطبيق.
 * الدالة في الداتابيز بتسجل ساعات المشاركين الأول وبعدين بتمسح.
 */
export function purgeStale() {
  const sb = requireDb();
  sb.rpc('purge_stale_sessions').then(function (r) {
    if (!r.error) cache.clear();
  }, function () {});
}

/**
 * تنضيف مخزن المتصفح: مفاتيح الغرف/آخر جلسة كانت بتتراكم في localStorage
 * (أكتر من 150 مفتاح بعد كام يوم). بنسيب اللي بتاع جلسة شغالة أو الجلسة اللي
 * المستخدم واقف فيها دلوقتي، والباقي بيتشال.
 */
function pruneRoomCache(liveIds) {
  try {
    const keep = {};
    (liveIds || []).forEach(function (x) {
      if (!x || !x.id) return;
      keep['sesh:room:' + x.id] = 1;
      keep['sesh:last-session:' + x.id] = 1;
    });
    const hash = (typeof location !== 'undefined') ? currentRouteString() : '';
    const m = String(hash).match(/\/(?:room|session)\/([0-9a-f-]{8,})/i);
    if (m) { keep['sesh:room:' + m[1]] = 1; keep['sesh:last-session:' + m[1]] = 1; }
    const drop = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !/^sesh:(room|last-session):/.test(k)) continue;
      if (!keep[k]) drop.push(k);
    }
    drop.forEach(function (k) { localStorage.removeItem(k); });
  } catch (e) { /* التخزين مقفول: منكملش عادي */ }
}

/** حماية قيمة ILIKE: الكوت والشرطة المقلوبة بتكسر فلتر PostgREST */
function likeSafe(q) {
  return String(q).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * بحث وتصفح الجلسات على السيرفر — مش في المتصفح.
 * الفلترة (نص/شيب) والترقيم والعدّ كلهم في الداتابيز، فالجدول الكبير مابيتنزّلش للعميل.
 * بيرجع { rows, total }، و total من count: 'exact' عشان «N نتيجة».
 */
export async function searchSessions(opt) {
  const o = opt || {};
  const sb = requireDb();
  const limit = Math.min(Math.max(Number(o.limit) || 24, 1), 60);
  const from = Math.max(Number(o.offset) || 0, 0);
  let qy = sb.from('sessions').select(ROW, { count: 'exact' }).is('closed_at', null);
  // نص البحث: عنوان الجلسة أو هدفها، بأي حالة حروف (ilike)
  const q = String(o.q || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (q) {
    const like = '"%' + likeSafe(q) + '%"';
    qy = qy.or('title.ilike.' + like + ',goal.ilike.' + like);
  }
  // الشيب: «شغالة» بتضيّق على آخر 8 ساعات (أطول جلسة 480 دقيقة) والتأكيد في المتصفح،
  // و«النهاردة» مدى اليوم كامل — الاتنين على starts_at (عمود مفهرس)
  const now = Date.now();
  if (o.quick === 'live') {
    qy = qy.lte('starts_at', new Date(now).toISOString())
      .gte('starts_at', new Date(now - 8 * 3600 * 1000).toISOString());
  } else if (o.quick === 'today') {
    const d = new Date();
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
    qy = qy.gte('starts_at', dayStart.toISOString())
      .lt('starts_at', new Date(dayStart.getTime() + 86400000).toISOString());
  }
  const { data, error, count } = await qy.order('starts_at', { ascending: false })
    .range(from, from + limit - 1);
  if (error) throw new Error(humanError(error));
  return { rows: data || [], total: Number(count) || 0 };
}

/**
 * حارس على مستوى العميل: بنسيب صفوف صاحب الحساب بس.
 * الروم بترجع جلسات الكوهورت كمان، ودي كانت بتظهر على لوحة المستخدم — الخصوصية
 * هنا أهم من أي ميزة اجتماعية، والقاعدة (RLS) بتسمح للمالك بس في القراءة المباشرة.
 */
async function onlyMine(rows) {
  const { data: auth } = await getAuthUser();
  const uid = auth && auth.user ? auth.user.id : '';
  if (!uid) return [];
  const mine = (rows || []).filter(function (r) { return r && r.owner_id === uid; });
  if (!mine.length) return mine;
  // الـRPC بيرجّع شكل مسطّح من غير paused_at — بنجيبه من الجدول نفسه
  // (قراءة مباشرة وRLS بتسمح بالصفوف بتاعتنا بس) عشان حالة «موقوفة مؤقتًا» تبان.
  try {
    const sb = requireDb();
    const ids = mine.map(function (r) { return r.id; });
    const { data } = await sb.from('sessions').select('id, paused_at').in('id', ids);
    const byId = {};
    (data || []).forEach(function (r) { byId[r.id] = r.paused_at; });
    mine.forEach(function (r) { r.paused_at = byId[r.id] || null; });
  } catch (e) { /* الحالة هتظهر كـ«مستنيك» لحد ما القراءة تنجح */ }
  return mine;
}

/** الجلسات الجاية (بعد الوقت الحالي) — بكاش 20 ثانية عشان التنقل يبقى سريع */
export function listUpcoming() {
  // المصدر الوحيد: sessions_list — كل الجلسات المفتوحة مع علاقتي بكل واحدة
  // (owner / member / pending / none). قراءة الجدول مباشرة كانت بتعرّض صفوف
  // حد تاني للعميل، والدالة هي اللي بتحدد إيه اللي أنا مسموح أشوفه.
  return cache.once('sessions:upcoming', 20000, async function () {
    const sb = requireDb();
    const { data, error } = await sb.rpc('sessions_list');
    if (error) throw new Error(humanError(error));
    const rows = (Array.isArray(data) ? data : []).map(function (r) {
      return Object.assign({}, r, {
        // الشكل اللي الشاشات بتقراه: نفس أسماء الحقول القديمة
        profiles: r.owner_name ? { full_name: r.owner_name, avatar_path: r.owner_avatar } : null,
        subjects: r.subject_name ? { name: r.subject_name } : null,
        paused_at: r.paused_at || null
      });
    });
    // paused_at مش في الدالة: بنجيبه من الجدول لصفوفي بس (RLS بتمنع غيرها)
    const ids = rows.filter(function (r) { return r.owner_id; }).map(function (r) { return r.id; });
    if (ids.length) {
      try {
        const { data: extra } = await sb.from('sessions').select('id, paused_at').in('id', ids);
        const byId = {};
        (extra || []).forEach(function (r) { byId[r.id] = r.paused_at; });
        rows.forEach(function (r) { if (byId[r.id]) r.paused_at = byId[r.id]; });
      } catch (e) { /* من غير paused_at الحالة تبان «مستنيك» */ }
    }
    // كاش الروم بيتنضف على جلساتي أنا بس (مش جلسات حد تاني)
    const { data: auth } = await getAuthUser();
    const uid = auth && auth.user ? auth.user.id : '';
    pruneRoomCache(rows.filter(function (r) { return uid && r.owner_id === uid; }));
    return rows;
  });
}

/**
 * السجل: الجلسات اللي خلصت للطالب نفسه (session_closures).
 * الصفوف دي بتتكتب مرة واحدة لما الجلسة تتقفل، والقراءة مسموحة لصاحبها بس.
 */
export function listClosures() {
  return cache.once('sessions:closures', 20000, async function () {
    const sb = requireDb();
    const { data: auth } = await getAuthUser();
    if (!auth || !auth.user) return [];
    const { data, error } = await sb.from('session_closures')
      .select('session_id, title, starts_at, closed_at, planned_minutes, credited_minutes')
      .eq('owner_id', auth.user.id)
      // الصفوف المؤرشفة (اتخفت من المستخدم) مش بتظهر في «خلصت»
      .is('archived_at', null)
      .order('closed_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(humanError(error));
    return data || [];
  });
}

/**
 * صف السجل لجلسة واحدة: الدقايق المحسوبة وقت الإغلاق.
 * صفحة الهيستوري كانت بتقرا الدقايق من sessionStorage (بتتكتب لحظة الإغلاق بس)،
 * فأي فتح من السجل بعدها كان بيقول «خلصت فترة» من غير الدقايق رغم إنها في الداتابيز.
 */
export async function closureOf(sessionId) {
  const sb = requireDb();
  const { data, error } = await sb.from('session_closures')
    .select('session_id, credited_minutes, closed_at')
    .eq('session_id', sessionId)
    .maybeSingle();
  if (error) return null;
  return data || null;
}

/**
 * إخفاء صف من «خلصت»: PATCH على session_closures بـarchived_at.
 * مفيش DELETE خالص — الصف بيفضل في الداتابيز والأرشيف بيخفيه من القايمة بس.
 * لو الصف مش بتاع المستخدم، RLS بترجع 0 صفوف (مش خطأ).
 */
export async function hideClosure(sessionId) {
  const sb = requireDb();
  const { data, error } = await sb.from('session_closures')
    .update({ archived_at: new Date().toISOString() })
    .eq('session_id', sessionId)
    .select('session_id');
  if (error) throw new Error(humanError(error));
  cache.clear('sessions:closures');
  return Boolean(data && data.length);
}

/** دخول الأدمن لجلسة: صامت (مش بيظهر في الأعضاء) أو عادي */
export async function adminJoin(sessionId, silent) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const { error } = await sb.from('session_members')
    .upsert({ session_id: sessionId, user_id: auth.user.id, silent: Boolean(silent) },
      { onConflict: 'session_id,user_id' });
  if (error) throw new Error(humanError(error));
}

/**
 * جلسة واحدة. آخر نسخة ناجحة بتتحفظ محليًا، ولو النت قطع بنعرض المحفوظة
 * بدل ما نقول للمستخدم إن الجلسة مش موجودة — الجلسة المفتوحة متضيعش.
 */
export async function getSession(id) {
  const sb = requireDb();
  const key = 'sesh:last-session:' + id;
  const { data: res, error } = await sb.rpc('session_get', { sid: id });
  const data = res && res.session
    ? Object.assign({}, res.session, {
      relation: res.relation,
      can_read: res.can_read,
      member_count: res.member_count,
      my_request: res.request_status
    })
    : null;
  if (error) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* التخزين المحلي مقفول: بنكمل للخطأ العادي */ }
    throw new Error(humanError(error));
  }
  try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* مساحة ممتلئة */ }
  return data;
}

/** إنشاء جلسة جديدة */
export async function createSession(input) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const { data, error } = await sb.from('sessions').insert({
    owner_id: auth.user.id,
    subject_id: input.subjectId || null,
    file_id: input.fileId || null,
    title: input.title.trim(),
    goal: input.goal ? input.goal.trim() : null,
    starts_at: new Date(input.startsAt).toISOString(),
    periods: input.periods,
    period_minutes: input.periodMinutes,
    break_minutes: input.breakMinutes,
    visibility: input.visibility || 'cohort'
  }).select('id').single();
  if (error) throw new Error(humanError(error));
  cache.clear();   // الجلسة الجديدة تظهر في القايمة على طول، من غير ما نستنى الكاش
  return data;
}

/**
 * قفل معلّق: لو الإقفال فشل (النت قطع) بنحفظه هنا ونعيد المحاولة لما النت يرجع.
 * من غير كده الإقفال كان بيضيع بصمت والجلسة تفضل مفتوحة والساعات مش بتتسجل.
 */
const PENDING_CLOSE = 'sesh:pendingClose';

export function queueClose(id, mins) {
  try {
    localStorage.setItem(PENDING_CLOSE, JSON.stringify({ id: id, mins: Number(mins) || 0, at: Date.now() }));
  } catch (e) { /* التخزين مقفول */ }
}

export function pendingClose() {
  try {
    const raw = localStorage.getItem(PENDING_CLOSE);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o && o.id ? o : null;
  } catch (e) { return null; }
}

export function clearPendingClose() {
  try { localStorage.removeItem(PENDING_CLOSE); } catch (e) { /* التخزين مقفول */ }
}

/**
 * إغلاق الجلسة = حذفها من الداتابيز.
 * الدالة في الداتابيز بتسجل دقايق كل مشارك في حسابه (total_minutes + streak_days)
 * وبعدين بتمسح الجلسة ومعاها الأعضاء والطلبات والشات. بترجع عدد الدقايق المتسجلة.
 */
export async function closeSession(id) {
  const sb = requireDb();
  const { data, error } = await sb.rpc('close_session', { sid: id });
  if (error) throw new Error(humanError(error));
  cache.clear();
  return Number(data) || 0;
}

/**
 * بدء الجلسة بدري: بنخلي وقت البداية = دلوقتي، فالتايمر يبدأ من اللحظة دي.
 * مسموح لصاحب الجلسة بس (نفس سياسة التحديث في الداتابيز).
 */
export async function startNow(id) {
  const sb = requireDb();
  // البدء بدري = تقديم starts_at، وترigger الحماية بيرفض التقديم على حساب عادي.
  // الدالة start_session_now (security definer، للصاحب بس) هي الطريق الصح؛
  // لو لسه ما نزلتش على الداتابيز بنرجع للتحديث المباشر.
  const viaRpc = await sb.rpc('start_session_now', { sid: id });
  if (!viaRpc.error) { cache.clear(); return; }
  const missing = /PGRST202|does not exist|Could not find the function/i.test(String(viaRpc.error.message || ''));
  if (!missing) throw new Error(humanError(viaRpc.error));
  const { error } = await sb.from('sessions').update({ starts_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(humanError(error));
  cache.clear();
}

/**
 * تخطي الراحة: بنقدّم وقت بداية الجلسة بمقدار اللي فاضل من الراحة،
 * فالراحة تخلص دلوقتي والفترة الجاية تبدأ على طول.
 */
export async function skipBreak(id, remainMs) {
  const s = await getSession(id);
  const next = new Date(new Date(s.starts_at).getTime() - Math.max(0, Math.round(remainMs)));
  const { error } = await requireDb().from('sessions')
    .update({ starts_at: next.toISOString() }).eq('id', id);
  if (error) throw new Error(humanError(error));
  cache.clear();
}

/**
 * دخول جلسة "باللينك" من غير طلب: الدالة في الداتابيز بتتحقق إن الجلسة مفتوحة
 * ومتاحة باللينك، وبعدها بتضيف العضو. الجلسات المحدودة بدفعتها لسه بتحتاج موافقة.
 */
export async function joinByLink(id) {
  const { error } = await requireDb().rpc('join_by_link', { sid: id });
  if (error) throw new Error(humanError(error));
  cache.clear();
}

/** أعضاء الجلسة */
export async function listMembers(sessionId) {
  const sb = requireDb();
  const { data, error } = await sb.from('session_members')
    // اللي خرج (left_at) مش عضو تاني: مش بيظهر في القايمة ومش بياخد شات ولا زرار خروج
    .select('user_id, joined_at, silent, left_at, profiles!session_members_user_id_fkey(full_name, avatar_path)')
    .eq('session_id', sessionId).is('left_at', null);
  if (error) throw new Error(humanError(error));
  return data || [];
}

/**
 * قايمة الأعضاء من الدالة: بترجّع نفس الشكل للمالك والأدمن والعضو الحالي،
 * وفيها is_owner عشان زرار الشيل يظهر للمالك على كل صف ما عدا صف صاحب الجلسة.
 */
export async function sessionMembersList(sid) {
  const sb = requireDb();
  const { data, error } = await sb.rpc('session_members_list', { sid: sid });
  if (error) throw new Error(humanError(error));
  return (Array.isArray(data) ? data : []).map(function (m) {
    return Object.assign({}, m, {
      profiles: { full_name: m.full_name, avatar_path: m.avatar_path }
    });
  });
}

/**
 * شيل عضو: للمالك بس (السيرفر بيرفض غيره برسالة عربية مفهومة).
 * بيشيل كمان طلب الانضمام، فلو رجع لازم يطلب تاني — والرسايل القديمة بتفضل زي ما هي.
 */
export async function removeMember(sid, target) {
  const sb = requireDb();
  const { data, error } = await sb.rpc('remove_member', { sid: sid, target: target });
  if (error) throw new Error(humanError(error));
  cache.clear('sessions:');
  return data || null;
}

/**
 * عدد الحاضرين من السيرفر: بيرجع رقم بس (مفيش أسماء ولا صفوف)، وبيشتغل لغير العضو كمان.
 * لو الدالة مش موجودة أو رجّعت خطأ، بنرجع null والواجهة بتكمل بالعدّ المحلي.
 */
export async function memberCount(sessionId) {
  try {
    const { data, error } = await requireDb().rpc('session_member_count', { sid: sessionId });
    if (error) return null;
    const n = Number(data);
    return Number.isFinite(n) ? n : null;
  } catch (e) { return null; }
}

/** طلبات الانضمام المعلّقة (تظهر لصاحب الجلسة) */
/**
 * خريطة أسماء الأعضاء من صفوف الطلبات: السيرفر بيرجع الاسم في session_request_names
 * حتى لو بروفايل العضو مش مقروء (البروفايل مقروء لصاحبه بس)، والصف بيفضل موجود بعد القبول.
 */
const nameMap = {};

/** أسماء الأعضاء المتاحة للمالك/الأدمن من آخر نداء طلبات */
export function nameMapOf(sessionId) {
  return nameMap[sessionId] || null;
}

/**
 * أسماء اللي طلبوا الانضمام من دالة السيرفر (0051).
 * بترجع null لو الدالة لسه مش موجودة، فالواجهة ترجع للاستعلام القديم.
 */
export async function requestNames(sessionId) {
  const sb = requireDb();
  const { data, error } = await sb.rpc('session_request_names', { sid: sessionId });
  if (error) return null;
  const map = {};
  (data || []).forEach(function (r) {
    if (r.user_id && r.full_name) map[r.user_id] = r.full_name;
  });
  nameMap[sessionId] = map;
  return (data || []).map(function (r) {
    return {
      id: r.request_id,
      user_id: r.user_id,
      note: r.note,
      status: r.status,
      created_at: r.created_at,
      // نفس شكل الصف القديم عشان شريط الطلبات مايتغيرش
      profiles: { full_name: r.full_name || null }
    };
  });
}

/**
 * معاينة جلسة لغير الأعضاء (0051): العنوان والصاحب وحالته وبس.
 * الغريب مالوش صف مقروء في sessions، فدي الطريقة الوحيدة يعرف عنوان الجلسة.
 */
export async function peekSession(sessionId) {
  const sb = requireDb();
  const { data, error } = await sb.rpc('peek_session', { sid: sessionId });
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return row || null;
}

/**
 * عدّ الطلبات المعلّقة: عدّ على السيرفر من غير ما ننزّل الصفوف.
 * بيرجع null لو القراءة فشلت، والواجهة ساعتها مش بتعرض شارة خالص (مش صفر كاذب).
 */
export async function pendingRequestCount(sid) {
  const sb = requireDb();
  const { count, error } = await sb.from('session_requests')
    .select('id', { count: 'exact', head: true })
    .eq('session_id', sid).eq('status', 'pending');
  if (error) return null;
  return typeof count === 'number' ? count : null;
}

export async function listRequests(sessionId) {
  // 0051: دالة السيرفر بترجع اسم اللي طلب حتى لو بروفايله مش مقروء بالـRLS
  // (حساب لسه pending بيرجع null من الـembed، وده اللي كان بيخلي الشريط يقول «؟»)
  const viaRpc = await requestNames(sessionId);
  if (viaRpc) return viaRpc.filter(function (r) { return r.status === 'pending'; });
  const sb = requireDb();
  // استعلام واحد: الطلب + بروفايل الطالب (قسمه وسنته) + عدد الجلسات اللي حضرها
  const rich = 'id, user_id, note, status, created_at, ' +
    'profiles!session_requests_user_id_fkey(full_name, avatar_path, years(name, departments(name)), session_members(count))';
  const plain = 'id, user_id, note, status, created_at, ' +
    'profiles!session_requests_user_id_fkey(full_name, avatar_path)';
  const res = await sb.from('session_requests')
    .select(rich).eq('session_id', sessionId).eq('status', 'pending').order('created_at');
  if (!res.error) return res.data || [];
  // لو العدّاد المتداخل مش مدعوم، بنرجع للاستعلام البسيط بدل ما الشاشة تقع
  const simple = await sb.from('session_requests')
    .select(plain).eq('session_id', sessionId).eq('status', 'pending').order('created_at');
  if (simple.error) throw new Error(humanError(simple.error));
  return simple.data || [];
}

/** طلب انضمام بجملة واحدة */
/**
 * طلب انضمام. رسالة الـ400 الجاية من الداتابيز عربي واضح
 * («انت عضو في الجلسة بالفعل» / «انت صاحب الجلسة» / «الجلسة اتقفلت») —
 * بنعرضها زي ما هي بدل ما نلخبطها في «حصل خطأ غير متوقع».
 */
export async function requestJoin(sessionId, note) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const { error } = await sb.from('session_requests').insert({
    session_id: sessionId, user_id: auth.user.id, note: note ? note.trim().slice(0, 140) : null
  });
  if (error) {
    const raw = String((error && error.message) || '');
    // نص عربي من السيرفر ومفيهوش أي تفاصيل تقنية → يوصله زي ما هو
    if (/[\u0600-\u06FF]/.test(raw) && !/https?:\/\/|PGRST|uuid|row-level/i.test(raw)) {
      throw new Error(raw);
    }
    throw new Error(humanError(error));
  }
}

/** حالة طلبي أنا في الجلسة: pending / accepted / rejected / none */
export async function myRequest(sessionId) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const { data, error } = await sb.from('session_requests')
    .select('status').eq('session_id', sessionId).eq('user_id', auth.user.id).maybeSingle();
  if (error) throw new Error(humanError(error));
  return data ? data.status : 'none';
}

/** قبول طلب: دالة واحدة في الداتابيز بتحوله لمقبول وتضيف العضو (صاحب الجلسة بس) */
export async function acceptRequest(requestId) {
  const { error } = await requireDb().rpc('accept_request', { rid: requestId });
  if (error) throw new Error(humanError(error));
}

/**
 * رفض طلب: بيتسجل «مرفوض» مع وقت القرار بدل ما الصف يتمسح.
 * المسح كان بيرجّع الطالب لفورم الطلب كأنه ما سألش، فماكانش يعرف إنه اترفض.
 */
export async function rejectRequest(request) {
  const id = (request && typeof request === 'object') ? request.id : request;
  const { error } = await requireDb().rpc('reject_request', { rid: id });
  if (error) throw new Error(humanError(error));
  cache.clear('sessions:');
}

/**
 * خروجي من جلسة (كعضو) عبر leave_session.
 * بترجع 1 = خرج، 0 = كان خارج أصلًا (مش خطأ)، وأي خطأ بيرجع برسالة عربي من الداتابيز.
 */
export async function leaveSession(sessionId) {
  const { data, error } = await requireDb().rpc('leave_session', { sid: sessionId });
  if (error) throw new Error(humanError(error));
  cache.clear();
  return Number(data) || 0;
}

/**
 * صف عضويتي في الجلسة (أي left_at) — بتُستخدم لصلاحية صفحة القراءة:
 * اللي خرج لسه من حقه يقرا جلسته المقفولة من سجله.
 */
export async function myMembership(sessionId) {
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  if (!auth || !auth.user) return null;
  const { data } = await sb.from('session_members')
    .select('user_id, left_at').eq('session_id', sessionId).eq('user_id', auth.user.id).maybeSingle();
  return data || null;
}

/** آخر نسخة محفوظة من الغرفة (جلسة + أعضاء + طلبات) عشان تفتح فوراً */
export function cachedRoom(id) {
  try {
    const raw = localStorage.getItem('sesh:room:' + id);
    if (!raw) return null;
    const box = JSON.parse(raw);
    if (!box || !box.session) return null;
    // اللقطات القديمة كانت مخزنة الأعضاء والطلبات — بنرميهم ومش بنستخدمهم
    if (box.members || box.requests) {
      delete box.members;
      delete box.requests;
      saveRoom(id, { session: box.session });
    }
    return box;
  } catch (e) { return null; }
}

/** حفظ لقطة الغرفة بعد أي تحميل ناجح */
export function saveRoom(id, box) {
  try { localStorage.setItem('sesh:room:' + id, JSON.stringify(box)); } catch (e) { /* مساحة ممتلئة */ }
}

/**
 * التحكم في الجلسة من جوه الروم. الدوال دي في الداتابيز وبتتحقق من الصلاحية بنفسها،
 * وأي رسالة عربي بترجع منها بتوصل للواجهة زي ما هي.
 * pause_session سقفه 30 دقيقة: بعد كده الوقت الزيادة بيتحسب مذاكرة.
 */
export async function pauseSession(id) {
  const { error } = await requireDb().rpc('pause_session', { sid: id });
  if (error) throw new Error(humanError(error));
  cache.clear();
}

/** كمّل: بترجع ثواني رجعت للعدّاد */
export async function resumeSession(id) {
  const { data, error } = await requireDb().rpc('resume_session', { sid: id });
  if (error) throw new Error(humanError(error));
  cache.clear();
  return Number(data) || 0;
}

/** زوّد فترة: بترجع عدد الفترات بعد الزيادة */
export async function addPeriod(id) {
  const { data, error } = await requireDb().rpc('add_period', { sid: id });
  if (error) throw new Error(humanError(error));
  cache.clear();
  return Number(data) || 0;
}

/** عدّي الفترة الحالية: بترجع الثواني اللي اتخطّت (بترفض لو الجلسة موقوفة) */
export async function skipPeriod(id) {
  const { data, error } = await requireDb().rpc('skip_period', { sid: id });
  if (error) throw new Error(humanError(error));
  cache.clear();
  return Number(data) || 0;
}

/** الفترة من الأول: بترجع الثواني اللي اتحركت (بترفض في وقت الراحة) */
export async function restartPeriod(id) {
  const { data, error } = await requireDb().rpc('restart_period', { sid: id });
  if (error) throw new Error(humanError(error));
  cache.clear();
  return Number(data) || 0;
}
