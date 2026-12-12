/**
 * عدّاد "بيدرسوا دلوقتي": جلسات شغالة + عدد المشاركين فيها، بيتحدّث لايف.
 * الحساب من جدول sessions و session_members، والتحديث بـRealtime من غير refresh.
 */
import { requireDb, humanError } from '../lib/supabase.js';
import { liveCounts } from './bundle.js';

/** نهاية الجلسة بنفس حساب الواجهة */
function endsAt(s) {
  const total = s.periods * s.period_minutes + Math.max(s.periods - 1, 0) * s.break_minutes;
  return new Date(s.starts_at).getTime() + total * 60000;
}

/** قراءة واحدة: كام جلسة شغالة وكام واحد جوه */
export async function liveNow() {
  // الطريق الأساسي: دالة خفيفة على السيرفر (من غير كاش عشان الحدث اللحظي)
  try {
    return await liveCounts();
  } catch (e) { /* الدالة مش موجودة؟ بنحسب هنا زي الأول */ }
  const sb = requireDb();
  const { data, error } = await sb.from('sessions')
    .select('id, starts_at, periods, period_minutes, break_minutes, closed_at, session_members(user_id)')
    .is('closed_at', null).limit(50);
  if (error) throw new Error(humanError(error));
  const now = Date.now();
  const live = (data || []).filter(function (s) {
    return now >= new Date(s.starts_at).getTime() && now <= endsAt(s);
  });
  const students = live.reduce(function (n, s) {
    return n + ((s.session_members || []).length || 1);
  }, 0);
  return { sessions: live.length, students: students };
}

/** اشتراك لايف: بينده cb مع أي تغيير في الجلسات أو الأعضاء */
export function subscribeLive(cb) {
  const sb = requireDb();
  const ch = sb.channel('sesh-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'session_members' }, cb)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, cb)
    .subscribe();
  return function () { try { sb.removeChannel(ch); } catch (e) {} };
}

/**
 * اشتراك عام على الجداول اللي بتغيّر الشاشات: الجلسات، الأعضاء، طلبات الانضمام، الشات.
 * بيرجع دالة إلغاء. أي تغيير بيتبعت مرة واحدة بعد 200ms (debounce) عشان الضغط.
 * ولما القناة ترجع بعد قطع النت بنجيب البيانات من جديد، عشان الشاشة متفضلش قديمة.
 */
export function subscribeAll(onChange, tables, sessionId, onChat, debounceMs) {
  const sb = requireDb();
  const list = tables || ['sessions', 'session_members', 'session_requests'];
  let timer = null;
  let last = null;
  // بنجمع كل التغييرات اللي بتحصل في نفس اللحظة في نداء واحد، ومعاه آخر جدول اتغير
  function ping(info) {
    last = info || last;
    clearTimeout(timer);
    timer = setTimeout(function () { onChange(last); }, debounceMs || 700);
  }
  const ch = sb.channel('sesh-rt-' + list.join('-') + '-' + Math.random().toString(36).slice(2, 7));
  list.forEach(function (table) {
    // جوه الغرفة بنسمع الجلسة دي بس؛ من غير الفلتر كل رسالة شات بتروح لكل مستخدم
    const cfg = { event: '*', schema: 'public', table: table };
    if (sessionId) cfg.filter = (table === 'sessions' ? 'id=eq.' : 'session_id=eq.') + sessionId;
    ch.on('postgres_changes', cfg, function (payload) {
      // الشات بيتبعت على طول من غير تأجيل: كل رسالة بتظهر لحظتها
      if (table === 'chat_messages' && onChat) {
        // الحذف والتعديل مش رسالة جديدة: payload.new فاضي فيهم، وكان بيضيف بابل فاضي
        if (!payload || payload.eventType !== 'INSERT' || !payload.new || !payload.new.id) return;
        onChat(payload.new);
        return;
      }
      ping({ table: table, type: payload && payload.eventType });
    });
  });
  // مهم: أول اتصال مابيعملش ping — البيانات لسه جايه من تحميل الشاشة.
  // أي إعادة اتصال بعد انقطاع بس هي اللي بنجيب فيها البيانات من جديد،
  // وإلا كل رندر بيعمل اشتراك جديد → SUBSCRIBED → رندر تاني… حلقة مالهاش آخر.
  let wasDown = false;
  let tries = 0;
  let retryTimer = null;
  // القناة بتموت بعد فترة (سيرفر، شبكة، تاب في الخلفية) وكانت بتفضل ميتة:
  // مفيش أي تحديث بيوصل والغرفة بتبان ساكتة. بنعيد الاشتراك بـbackoff،
  // وأول ما ترجع بنقرا البيانات مرة واحدة عشان اللي فاتنا.
  function watch(status) {
    if (status === 'SUBSCRIBED') {
      tries = 0;
      if (wasDown) { wasDown = false; ping({ table: null, resync: true }); }
      return;
    }
    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
      wasDown = true;
      clearTimeout(retryTimer);
      const wait = Math.min(15000, 2000 * Math.pow(2, tries));
      tries += 1;
      retryTimer = setTimeout(function () { try { ch.subscribe(watch); } catch (e) {} }, wait);
    }
  }
  ch.subscribe(watch);

  // نبضة حياتنا: القناة ساعات بتسكت من غير ما تعلن CLOSED (شبكة موبايل بتقطع نص الطريق)،
  // ووقتها الرسايل بتفضل مستنية الاستدراك. كل 8 ثواني بنبص على حالة القناة محليًا
  // (مفيش أي طلب شبكة) ولو مش joined بنفصل ونوصل صريح.
  let lastForce = 0;
  function checkAlive() {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    const st = ch.state;
    if (!st || st === 'joined' || st === 'joining') return;
    const now = Date.now();
    if (now - lastForce < 8000) return;   // مش بنعمل disconnect كل ثانية
    lastForce = now;
    try { sb.realtime.disconnect(); } catch (e) {}
    try { sb.realtime.connect(); } catch (e) {}
    clearTimeout(retryTimer);
    retryTimer = setTimeout(function () { try { ch.subscribe(watch); } catch (e) {} }, 400);
  }
  const alive = setInterval(checkAlive, 8000);
  const onVis = function () { if (document.visibilityState === 'visible') checkAlive(); };
  try { document.addEventListener('visibilitychange', onVis); } catch (e) {}

  return function () {
    clearTimeout(timer);
    clearTimeout(retryTimer);
    clearInterval(alive);
    try { document.removeEventListener('visibilitychange', onVis); } catch (e) {}
    try { sb.removeChannel(ch); } catch (e) {}
  };
}
