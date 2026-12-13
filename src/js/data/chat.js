/**
 * شات الجلسة.
 * القراءة والكتابة لأعضاء الجلسة المقبولين بس (والأمان في RLS).
 * التحديث بيجي push من Supabase Realtime — مفيش أي polling.
 */
import { requireDb, humanError, getAuthUser } from '../lib/supabase.js';
import { CONFIG } from '../lib/config.js';

const ROW = 'id, seq, body, created_at, user_id, profiles!chat_messages_user_id_fkey(full_name, avatar_path)';

/** آخر رسايل الجلسة بالترتيب الزمني */
export async function listMessages(sessionId) {
  const sb = requireDb();
  const { data, error } = await sb.from('chat_messages').select(ROW)
    .eq('session_id', sessionId)
    // الترتيب لازم يكون حاسم: created_at وبعده id (لو اتنين ليهم نفس اللحظة)
    // الترتيب الرسمي بقى seq (bigint identity، اتعبّى للصفوف القديمة بالـbackfill)
    // وقت الإرسال الأول (بيجي من العميل)، وseq بيفصل في التعادل
    .order('created_at', { ascending: false })
    .order('seq', { ascending: false })
    .limit(CONFIG.CHAT_MAX_ROWS);
  if (error) throw new Error(humanError(error));
  return (data || []).reverse();
}

/**
 * الرسايل اللي جات بعد وقت معروف: ده اللي بيغطي أي رسالة ضاعت وقت ما القناة
 * كانت ميتة (تاب في الخلفية، شبكة قطعت). الترتيب تصاعدي عشان تتحط في مكانها.
 */
export async function listMessagesSince(sessionId, sinceSeq) {
  if (!sinceSeq) return [];
  const sb = requireDb();
  const { data, error } = await sb.from('chat_messages').select(ROW)
    .eq('session_id', sessionId)
    .gt('seq', sinceSeq)
    .order('created_at', { ascending: true })
    .order('seq', { ascending: true })
    .limit(100);
  if (error) throw new Error(humanError(error));
  return data || [];
}

/** إرسال رسالة (بعد التحقق من الطول ومنع الفاضي) — بترجع الصف اللي اتسجل */
export async function sendMessage(sessionId, body, tsIso) {
  const text = String(body || '').trim();
  if (!text) throw new Error('الرسالة فاضية');
  if (text.length > CONFIG.CHAT_MAX_LEN) throw new Error('الرسالة طويلة أوي');
  const sb = requireDb();
  const { data: auth } = await getAuthUser();
  const row = { session_id: sessionId, user_id: auth.user.id, body: text };
  // وقت الإرسال من عندنا: الطلبات المتزامنة بتوصل للسيرفر بترتيب عشوائي،
  // فوقت الإرسال هو اللي بيحفظ ترتيب اللي المستخدم كتبه فعلًا.
  // بس الترتيب والـtrim في الداتابيز بيعتمدوا على العمود ده، فساعة جهاز غلط
  // أو رسالة من طابور قديم بتحط الرسالة في مكان غلط أو تزقّ غيرها بره آخر 200.
  // بنقبل الوقت لو قريب من دلوقتي بس، وغير كده السيرفر هو اللي يحطه.
  if (tsIso) {
    const t = Date.parse(String(tsIso));
    if (Number.isFinite(t) && Math.abs(Date.now() - t) <= 5 * 60 * 1000) {
      row.created_at = new Date(t).toISOString();
    }
  }
  const { data, error } = await sb.from('chat_messages').insert(row).select(ROW).single();
  if (error) throw new Error(humanError(error));
  return data;
}

/**
 * الاشتراك في رسايل الجلسة عبر Realtime — مستمع واحد لكل غرفة.
 * بيرجع دالة إلغاء الاشتراك، والواجهة بتناديها لما تسيب الشاشة.
 */
export function subscribeMessages(sessionId, onInsert) {
  const sb = requireDb();
  // لو في قناة قديمة بنفس الموضوع (إعادة دخول سريعة) بنشيلها الأول عشان مايبقاش فيه مستمعين متراكبين
  try {
    sb.getChannels().forEach(function (c) {
      if (c.topic === 'realtime:chat:' + sessionId) sb.removeChannel(c);
    });
  } catch (e) { /* النسخة القديمة من المكتبة مش فيها getChannels */ }
  const channel = sb.channel('chat:' + sessionId)
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'chat_messages',
      filter: 'session_id=eq.' + sessionId
    }, function (payload) { onInsert(payload.new); })
    .subscribe();
  return function unsubscribe() { sb.removeChannel(channel); };
}
