/**
 * غرفة الجلسة: تايمر الفترة الحالية، الأعضاء، الملف المثبت، الشات، وطلبات الانضمام.
 * الشكل من تصميم المصمم (02 للجلسة الشغالة و11 للجلسة المقفولة).
 */
import { esc, qs, busy, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { subscribeAll } from '../../data/live.js';
import { toast, thumbUrl, confirmDialog } from '../components.js';
import { head, row, rowBtn, lockIcon, num } from '../design.js';
import { countOf, t12 } from '../../lib/format.js';
import { lineHtml, lineById, startQuoteRotation } from '../../lib/lines.js';
import { showSessionEnd } from '../celebration.js';
import { myStats } from '../../data/stats.js';
import { acceptRequest, rejectRequest, requestJoin, closeSession, queueClose, adminJoin, startNow, joinByLink, skipBreak,
  listMembers, listRequests, pauseSession, resumeSession, addPeriod, skipPeriod, restartPeriod,
  memberCount, leaveSession, myRequest, myMembership, nameMapOf, pendingRequestCount } from '../../data/sessions.js';
import { isLive, endsAt } from './home.js';
import { chatBlock, mountChat } from './chat.js';
import { mountShare, shareIcon } from '../share.js';
import { avatarUrl } from '../../data/profiles.js';
import { serverNow, syncClock } from '../../lib/clock.js';
import { go, currentRouteString } from '../../lib/nav.js';

/** جلسات اتجرب الانضمام بيها باللينك */
const joinedOnce = new Set();

/** حالة الفترة الحالية: رقمها، الباقي فيها، وهل احنا في راحة */
function periodState(s) {
  const pLen = (s.period_minutes || 0) * 60000;
  const bLen = (s.break_minutes || 0) * 60000;
  const total = s.periods || 1;
  const cycle = pLen + bLen;
  // الجلسة موقوفة؟ العدّاد بيتجمّد عند لحظة الإيقاف (paused_at)، مش عند دلوقتي.
  // starts_at بيتحرك في الداتابيز لما نكمّل، فمفيش أي حساب زيادة هنا.
  const nowMs = s.paused_at ? new Date(s.paused_at).getTime() : serverNow();
  const elapsed = Math.max(0, nowMs - new Date(s.starts_at).getTime());
  const index = Math.min(total, Math.floor(elapsed / cycle) + 1);
  const within = elapsed - (index - 1) * cycle;
  const inBreak = within > pLen;
  // done = عدد الفترات اللي خلصت فعلًا (بما فيها اللي خلصت ودخلنا راحتها)
  const done = Math.min(total, Math.floor(elapsed / cycle) + (inBreak ? 1 : 0));
  return { index: index, total: total, done: done, remain: inBreak ? cycle - within : pLen - within, inBreak: inBreak };
}

/** العدّاد: MM:SS دايمًا — التقريب لأقرب دقيقة كان بيجمّد الرقم (24:00 / 23:00) */
function timerText(ms) {
  return clockOf(Math.max(0, ms));
}

/** نسبة ما مضى من الفترة الحالية */
function progressPct(s, st) {
  // في الراحة الشريط بيعدّ الراحة نفسها: كان واقف على 100% طول الراحة
  if (st.inBreak) {
    const bLen = (s.break_minutes || 0) * 60000;
    if (!bLen) return 100;
    return Math.max(0, Math.min(100, Math.round((1 - Math.max(0, st.remain) / bLen) * 100)));
  }
  const pLen = (s.period_minutes || 0) * 60000;
  if (!pLen) return 0;
  const pct = Math.round((1 - Math.max(0, st.remain) / pLen) * 100);
  return Math.max(0, Math.min(100, pct));
}

/** ثواني → 32:14 */
function clockOf(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h ? h + ':' + mm + ':' + ss : mm + ':' + ss;
}

/**
 * رأس الغرفة: اسم الجلسة سطر واحد بحجم كبير، تحته سطر رمادي (المادة · عدد الحاضرين)،
 * وعلى الشمال الوقت المتبقي كرقم ليموني وتحته مدة الفترة نفسها. خط فاصل رفيع تحت، مفيش ظل.
 */
function roomHead(ctx, closed) {
  const s = ctx.session;
  const st = periodState(s);
  const subj = (s.subjects && s.subjects.name) || '';
  // صاحب الجلسة مش في جدول الأعضاء، لكنه حاضر: العدّاد مبيقلش عن 1 طول ما هو في الغرفة
  // الصامتين مش بيتعرضوا ولا بيتعدّوا: العدد لازم يطابق القايمة اللي بتتفتح
  const list = (ctx.members || []).filter(function (m) { return !m.silent; });
  const ownerIn = list.some(function (m) { return m.user_id === s.owner_id; });
  const n = Math.max(1, list.length + (ownerIn ? 0 : 1));
  // جلسة لوحده: مفيش «1 حاضر» — العدّاد بيظهر بس لما يبقى في حد تاني
  // عدد الحاضرين زرار: بيفتح قايمة الأعضاء (الأسماء مش ظاهرة في الروم نفسه)
  const countBtn = n > 1
    ? '<button type="button" class="rhead-count" data-members-open="1">' +
        '<span class="rc-dot" aria-hidden="true"></span>' +
        esc(t('d.attendeesN', { n: num(n) })) + '</button>'
    : '';
  const meta = [esc(subj), countBtn].filter(Boolean).join(' · ');
  // السطر كان بيطلع «· قفلت» بنقطة معلّقة لما مفيش مادة ولا عدد
  const metaLine = [meta, closed ? esc(t('d.locked')) : ''].filter(Boolean).join(' · ');
  return '<div class="rhead">' +
    '<div class="rhead-main">' +
      '<div class="rhead-t" title="' + esc(s.title) + '">' + esc(s.title) + '</div>' +
      '<div class="rhead-m">' + metaLine + '</div>' +
    '</div>' +
    '<div class="rhead-mini" data-hdr-timer></div>' +
    '<div class="rhead-side">' + backButton() + reqBell(ctx) + refreshButton(closed) + xButton(ctx, closed) + '</div>' +
  '</div><div class="rhead-line"></div>';
}

/**
 * جرس طلبات الانضمام: للمالك بس. الشارة بتيجي من عدّ على السيرفر،
 * وبتختفي خالص لما يبقى صفر (مفيش «0» معلّق على الشاشة).
 */
function reqBell(ctx) {
  if (!ctx.me || !ctx.session || ctx.session.owner_id !== ctx.me.id) return '';
  return '<button type="button" class="rhead-x rhead-bell" data-reqs-open="1" ' +
    'aria-label="' + esc(t('d.joinRequests')) + '" title="' + esc(t('d.joinRequests')) + '">' +
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>' +
    '<span class="bell-badge" data-reqs-badge hidden></span></button>';
}

/** لوحة الطلبات: نفس صفوف الطلب، بس جوه لوحة مقيّدة الارتفاع — مش على الغرفة */
function requestsSheet(ctx) {
  const reqs = ctx.requests || [];
  return '<div class="msheet" id="reqs-sheet" hidden>' +
    '<div class="msheet-bd" data-reqs-close="1"></div>' +
    '<div class="msheet-card" role="dialog" aria-modal="true">' +
      '<div class="msheet-h"><span>' + esc(t('d.joinRequests')) + '</span>' +
        '<button type="button" class="msheet-x" data-reqs-close="1" aria-label="' + esc(t('d.close')) + '">&#215;</button>' +
      '</div>' +
      '<div class="msheet-list">' +
        (reqs.length ? requestsBlock(ctx) : '<div class="state-b">' + esc(t('d.noRequests')) + '</div>') +
      '</div>' +
    '</div></div>';
}

/**
 * زرار «رجوع» في رأس الغرفة: الخروج من غير قفل الجلسة.
 * القفل له زراه الخاص (x)، والاتنين لازم يبانوا مختلفين ومفهومين.
 */
function backButton() {
  return '<a class="rhead-x rhead-back" href="#/sessions" title="' + esc(t('d.backOut')) + '" ' +
    'aria-label="' + esc(t('d.backOut')) + '">' +
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></a>';
}

/**
 * زرار «تحديث» في رأس الغرفة.
 * السبب: الروم ارتفاعه قد الشاشة بالظبط (`body.in-room { overflow: hidden }`) والسكرول
 * كله جوه #chat-box بـ`overscroll-behavior: contain`، فالمتصفح عمره ما يشوف overscroll
 * على الصفحة — يعني pull-to-refresh مستحيل يشتغل هنا من غير ما نكسر تصميم الروم.
 * الزرار ده هو المخرج: بيجيب آخر نسخة من السيرفر.
 */
function refreshButton(closed) {
  if (closed) return '';
  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/>' +
    '<path d="M20 4v4h-4"/></svg>';
  return '<button type="button" class="rhead-x" data-refresh="1" aria-label="' + esc(t('d.refresh')) + '">' +
    icon + '</button>';
}

/** دقايق الجلسة لحد دلوقتي — نفس حساب العدّاد، وبيقف عند لحظة الإيقاف */
function liveMinutes(s) {
  const nowMs = s.paused_at ? new Date(s.paused_at).getTime() : serverNow();
  return Math.max(0, Math.floor((nowMs - new Date(s.starts_at).getTime()) / 60000));
}

/**
 * زرار القفل في رأس الغرفة: نص واضح بالأرقام، مش أيقونة × صغيرة.
 * ده الإجراء اللي بيسجّل الساعات، فلازم يبان إنه أهم زرار في الشاشة.
 */
function xButton(ctx, closed) {
  // الحالة المقفولة مفيهاش قفل تاني: الخروج بيحصل تلقائي لصفحة الجلسات
  if (closed) return '';
  if (ctx.session.owner_id !== ctx.me.id) return '';
  const mins = liveMinutes(ctx.session);
  const label = mins > 0 ? t('d.closeAndSave', { n: mins }) : t('session.close');
  // على الموبايل الضيق الزرار بيبقى X صغير: النص «اقفل الجلسة وحفظ 40 دقيقة»
  // بياكل عرض العنوان كله. الاتنين في الـDOM وCSS بتختار المعروض.
  return '<button type="button" class="rhead-close" data-close="1" data-mins="' + mins + '" ' +
    'aria-label="' + esc(label) + '" title="' + esc(label) + '">' +
    '<span class="rc-l">' + esc(label) + '</span>' +
    '<svg class="rc-x" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
    '</button>';
}

/**
 * عدد الحاضرين في الهيدر: بيتقرا من السيرفر، وبيتحدّث مع كل حدث في الغرفة.
 * زمان كان بيتقرا مرة واحدة عند فتح الشاشة، فالرقم بيفضل قديم بعد أي انضمام أو خروج.
 */
function refreshCount(root, ctx, isMember, sid) {
  if (!qs('.rhead-m', root)) return;
  memberCount(sid).then(function (n) {
    if (n === null) return;
    // الرقم جاي من session_member_count وبيشمل الصاحب والأعضاء اللي لسه موجودين (0048).
    // مفيش أي زيادة هنا: أي حساب تاني في الفرونت هيخلي الرقم غلط بواحد.
    const m = qs('.rhead-m', root);
    if (!m) return;
    const btn = m.querySelector('[data-members-open], .rhead-count');
    // العدد بيتشال لما يقل عن 2 (زي ما كان بيظهر عند 2 وطالع) — وإلا الرقم بيفضل قديم
    if (n < 2) {
      if (btn) {
        const prev = btn.previousSibling;
        btn.remove();
        if (prev && prev.nodeType === 3 && /^\s*·\s*$/.test(prev.nodeValue)) prev.remove();
      }
      return;
    }
    const label = esc(t('d.attendeesN', { n: num(n) }));
    if (btn) {
      // بنحدّث النص بس: استبدال الزرار بيفقد المستمع اللي اتـربط تحت
      const last = btn.lastChild;
      if (last && last.nodeType === 3) last.textContent = label;
      return;
    }
    const sep = m.textContent.trim() ? ' · ' : '';
    // العضو بياخد زرار يفتح القايمة، وغير العضو العدد بس (الأسماء مش بتيجي له أصلاً)
    m.insertAdjacentHTML('beforeend', sep + (isMember
      ? '<button type="button" class="rhead-count" data-members-open="1">' +
          '<span class="rc-dot" aria-hidden="true"></span>' + label + '</button>'
      : '<span class="rhead-count"><span class="rc-dot" aria-hidden="true"></span>' + label + '</span>'));
  }).catch(function () {});
}

/** صفوف الأعضاء: HOST للقوست و IN للباقي (وLEFT بعد القفل) */
function memberRows(ctx, closed) {
  const list = ctx.members.filter(function (m) { return !m.silent; });
  const shown = list.slice(0, 3);
  const rest = list.length - shown.length;
  const fallback = nameMapOf(ctx.session.id) || {};
  return shown.map(function (m, i) {
    const name = (m.profiles && m.profiles.full_name) || fallback[m.user_id] || '';
    const isHost = m.user_id === ctx.session.owner_id;
    return row({
      num: String(i + 1).padStart(2, '0'),
      title: name,
      tag: closed ? (isHost ? t('d.host') : t('d.left')) : (isHost ? t('d.host') : t('d.in'))
    });
  }).join('') + (rest > 0 ? row({ title: '+' + rest + ' ' + t('d.in') }) : '');
}

/** بلوك الأعضاء بغلاف ثابت: بنحدّث جواه بس بدل إعادة رسم الغرفة كلها */
function membersBlock(ctx, closed) {
  return '<div data-members>' + memberRows(ctx, closed) + '</div>';
}

/** بلوك الجلسة المقفولة */
/** الدقايق المحسوبة للجلسة دي — بتتخزن لحظة الإغلاق (close_session بيرجّعها) */
function closedMins(id) {
  try {
    const v = Number(sessionStorage.getItem('sesh.closedMins:' + id));
    return isFinite(v) && v > 0 ? v : 0;
  } catch (e) { return 0; }
}

function lockedBody(ctx) {
  const st = periodState(ctx.session);
  // الوقت الفاضل مش رقم محسوب: لو عرضناه بخط كبير الطالب هيقراه «درست 14 دقيقة ونص».
  // بنعرض الدقايق اللي اتسجلت فعلًا (لو معروفين)، وإلا الجملة النصية بس.
  const mins = closedMins(ctx.session.id) || Number((ctx.closure && ctx.closure.credited_minutes) || 0);
  const meta = [mins ? t('d.minutesShort', { n: mins }) : '',
    t('d.lockedDone', { n: countOf(st.total, 'period') })].filter(Boolean).join(' · ');
  // وقت البدء ووقت القفل بالساعة (مش تاريخ بس)
  const times = [ctx.session.starts_at ? t('d.startedAt', { time: t12(new Date(ctx.session.starts_at)) }) : '',
    ctx.session.closed_at ? t('d.closedAt', { time: t12(new Date(ctx.session.closed_at)) }) : '']
    .filter(Boolean).join(' · ');
  return '<div class="state-icon">' + lockIcon() + '</div>' +
    '<div class="state-t">' + esc(t('d.lockedTitle')) + '</div>' +
    '<div class="state-meta">' + esc(meta) + '</div>' +
    (times ? '<div class="state-meta">' + esc(times) + '</div>' : '') +
    // صفحة القراءة بلوك معلومات بس: مفيش سطر دعاء وسط بيانات الجلسة
    // صفحة الجلسة المقفولة بلوك بيانات بس: سطر التشجيع كان بياكل ~48 بكسل من مساحة الشات
    // (نفس اللي اتعمل في صفحة القراءة).
    membersBlock(ctx, true) +
    '<div class="state-note">' + esc(t(ctx.readonly ? 'd.readOnlyNote' : 'd.lockedNote')) + '</div>' +
    (ctx.readonly ? '' : '<div class="state-note">' + esc(t('d.savedInHistory')) + '</div>') +
    // صفحة القراءة من السجل: الملف لو موجود، والشات كامل للقراءة (مفيش كومبوزر)
    (ctx.session.file_id && ctx.session.files
      ? '<a class="frow" href="#/file/' + esc(ctx.session.file_id) + '">' +
          '<span class="frow-l">' + esc(t('d.details')) + '</span>' +
          '<span class="frow-v">' + esc(ctx.session.files.title || '') +
          '<span class="chev">&#8250;</span></span></a>'
      : '') +
    chatBlock(ctx, ctx.session.id, { hideClosedNote: true });
}

/** كارت هدف الجلسة — مبيظهرش لو نفس عنوان الجلسة (كان بيتكرر مرتين) */
function goalCard(s) {
  const g = (s.goal || '').trim();
  if (!g || g === (s.title || '').trim()) return '';
  return '<div class="room-goal"><span class="room-goal-l">' + esc(t('d.sessionGoal')) +
    '</span><span class="room-goal-v">' + esc(g) + '</span></div>';
}

/** هل الجلسة مجدولة ولسه ما بدأتش؟ (الموقوفة قبل ميعادها بتفضل «في الانتظار») */
function notStarted(s) {
  const start = new Date(s.starts_at).getTime();
  if (serverNow() < start) return true;
  // إيقاف بدأ قبل الميعاد: الجلسة لسه ما بدأتش حتى لو الساعة عدّت الميعاد
  return Boolean(s.paused_at) && new Date(s.paused_at).getTime() < start;
}

/** زرار الإيقاف المؤقت في شاشة الانتظار: للمالك والأدمن بس */
function waitCtl(ctx) {
  const s = ctx.session;
  if (!s || !('paused_at' in s)) return '';
  const boss = ctx.me && (s.owner_id === ctx.me.id || ctx.me.role === 'admin');
  if (!boss) return '';
  const paused = !!s.paused_at;
  return '<div class="room-ctl wait-ctl" data-ctl>' +
    (paused
      ? '<button type="button" class="ctl-btn ctl-go" data-resume>' + esc(t('d.resume')) + '</button>'
      : '<button type="button" class="ctl-btn" data-pause>' + esc(t('d.pauseWaiting')) + '</button>') +
    '</div>';
}

/** بلوك الجلسة المجدولة: عدّاد تنازلي + زرار ستارت (+ إيقاف مؤقت للمالك) */
function waitingBody(ctx, sessionId) {
  const s = ctx.session;
  const paused = Boolean(s.paused_at);
  // موقوفة: العدّاد بيتجمّد عند لحظة الإيقاف — والسيرفر بيأجّل starts_at بنفس المدة لما نكمّل
  const until = new Date(s.starts_at).getTime();
  const left = until - (paused ? new Date(s.paused_at).getTime() : serverNow());
  return goalCard(s) +
    '<div class="wait-kicker">' + esc(paused ? t('d.scheduledPaused') : t('d.scheduled')) + '</div>' +
    '<div class="timer' + (paused ? ' is-paused' : '') + '" data-countdown>' +
      esc(clockOf(Math.max(0, left))) + '</div>' +
    (paused ? pausedNote(ctx) : '') +
    waitCtl(ctx) +
    '<div class="room-quote" data-quote="1"></div>' +
    membersBlock(ctx, false) +
    leaveRow(ctx, false) +
    chatBlock(ctx, sessionId);
}

/**
 * شريط الأكشن الثابت تحت: الزرار الأساسي للغرفة (ستارت أو انضم) ظاهر على طول.
 * بيرجع '' لو مفيش زرار أساسي في الحالة دي.
 */
function actionBar(ctx, closed) {
  if (closed) return '';
  const mine = ctx.session.owner_id === ctx.me.id;
  if (mine && notStarted(ctx.session)) {
    return '<div class="actionbar-fixed"><button type="button" class="btn-lemon" data-start>' +
      esc(t('d.startNow')) + '</button></div>';
  }
  return '';
}

/** هل أنا عضو في الجلسة؟ */
function isMember(ctx) {
  return (ctx.members || []).some(function (m) { return m.user_id === ctx.me.id; });
}

/**
 * زرار «خروج من الجلسة»: للعضو بس — الصاحب بيقفل الجلسة مش بيخرج منها.
 * مكانه تحت بلوك التفاصيل وفوق الشات، بعيد عن أزرار التحكم عشان محدش يدوسه بالغلط.
 */
function leaveRow(ctx, closed) {
  if (closed) return '';
  const s = ctx.session;
  if (!s || s.owner_id === ctx.me.id) return '';
  if (!isMember(ctx)) return '';
  return '<div class="leave-row"><button type="button" class="btn-line" data-leave="1">' +
    esc(t('d.leaveSession')) + '</button></div>';
}

/**
 * ملاحظة الإيقاف: بيشوفها كل اللي في الروم (مش المالك بس).
 * العدد بيتحدّث كل ثانية من التيك، وسقف الإيقاف 30 دقيقة بعدها الوقت بيتحسب عادي.
 */
function pausedNote(ctx) {
  const p = ctx.session && ctx.session.paused_at;
  if (!p) return '';
  const mins = pausedMins(p);
  return '<div class="paused-note"><b data-paused-since>' + esc(t('d.pausedSince', { n: num(mins) })) + '</b>' +
    '<span class="paused-warn"' + (mins >= 30 ? '' : ' hidden') + ' data-paused-warn>' +
    esc(t('d.pausedTooLong')) + '</span></div>';
}

/** دقايق الإيقاف من لحظة paused_at */
function pausedMins(iso) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

/**
 * أزرار التحكم: للمالك والأدمن بس.
 * لو العمود paused_at مش موجود في صف الجلسة (المايجريشن لسه ماوصلتش) مفيش أزرار خالص.
 * على 326 الأوامر التلاتة التانية بتستخبى في قائمة ⋮ عشان مايزحموش الشاشة.
 */
function ctlBlock(ctx, st) {
  const s = ctx.session;
  if (!s || !('paused_at' in s)) return '';
  const boss = ctx.me && (s.owner_id === ctx.me.id || ctx.me.role === 'admin');
  if (!boss) return '';
  const paused = !!s.paused_at;
  return '<div class="room-ctl" id="room-ctl" data-ctl>' +
    (paused
      ? '<button type="button" class="ctl-btn ctl-go" data-resume>' + esc(t('d.resume')) + '</button>'
      : '<button type="button" class="ctl-btn" data-pause>' + esc(t('d.pause')) + '</button>') +
    '<details class="ctl-menu"><summary aria-label="&#8942;">&#8942;</summary>' +
      '<div class="ctl-list">' +
        '<button type="button" data-add>' + esc(t('d.addPeriod')) + '</button>' +
        '<button type="button" data-skip' + (paused ? ' disabled' : '') + '>' +
          esc(t('d.skipPeriod')) + '</button>' +
        '<button type="button" data-restart' + (st.inBreak ? ' disabled' : '') + '>' +
          '<span class="rp-short">' + esc(t('d.restartPeriod')) + '</span>' +
          '<span class="rp-long">' + esc(t('d.restartPeriodLong')) + '</span></button>' +
      '</div></details></div>';
}

/**
 * زرار صغير بيلم كل بلوك التحكم: «موقوف من»، «كمل/وقف»، سطر الفترة، «تفاصيل»، والقائمة ⋮.
 * الحالة الموقوفة باينة من برّه (نص الزرار + لونه) عشان محدش يدوس «كمل» وهو مش شايف إنه واقف.
 */
function roomPanel(ctx, st, f) {
  const paused = Boolean(ctx.session && ctx.session.paused_at);
  const label = paused ? t('d.roomPanelPaused') : t('d.details');
  const body =
    pausedNote(ctx) +
    ctlBlock(ctx, st) +
    (st.inBreak
      ? '<div class="room-lines"><span><b>' + esc(t('d.breakLabel')) + '</b> · ' +
          esc(countOf(ctx.session.break_minutes || 0, 'minute')) + '</span>' +
          '<span>' + esc(t('d.breakNow')) + '</span></div>' +
          '<button type="button" class="btn-line mt" data-skipbreak>' + esc(t('d.skipBreak')) + '</button>'
      : '<div class="room-lines"><span><b>' +
          esc(t('d.periodOf', { a: st.index, b: st.total })) + '</b> · ' +
          esc(countOf(ctx.session.period_minutes, 'minute')) +
          '</span>' + (st.total > 1 && st.index < st.total
            ? '<span>' + esc(t('d.breakNext', { n: num(ctx.session.break_minutes || 0) })) + '</span>'
            : '<span>' + esc(t('d.endsAfter')) + '</span>') + '</div>') +
    '<div class="room-more-inner">' +
      goalCard(ctx.session) +
      membersBlock(ctx, false) +
      (f && f.title ? '<div class="outline-card"><div><div class="oc-t">' + esc(f.title) + '</div>' +
        '<div class="oc-m">' + esc(t('d.open')) + '</div></div>' +
        '<a class="link-v" href="#/file/' + esc(ctx.session.file_id) + '">' + esc(t('d.open')) + '</a></div>' : '') +
    '</div>';
  return '<div class="room-panel-row">' +
    '<details class="room-panel">' +
      '<summary class="room-panel-btn' + (paused ? ' is-paused' : '') + '">' + esc(label) + '</summary>' +
      '<div class="room-panel-body">' + body + '</div>' +
    '</details>' +
    '</div>';
}

/** بلوك الجلسة الشغالة */
function liveBody(ctx, sessionId) {
  const st = periodState(ctx.session);
  const f = ctx.session.files;
  return (
    '<div class="timer' + (st.inBreak ? ' is-break' : '') + '" data-timer>' +
      esc(timerText(st.remain)) + '</div>' +
    '<div class="tbar" aria-hidden="true"><i style="width:' + progressPct(ctx.session, st) + '%"></i></div>' +
    // كل التحكم والتفاصيل اتلمّوا في زرار صغير واحد: الشاشة العادية وقت وجملة تشجيع وشات بس.
    roomPanel(ctx, st, f) +
    // الاقتباس قلب الروم: ظاهر دايمًا تحت الزرار وفوق الشات
    '<div class="room-quote" data-quote="1"></div>' +
    membersSheet(ctx) +
    leaveRow(ctx, false) +
    chatBlock(ctx, sessionId));
}

/**
 * شيت الأعضاء: بيتفتح من عدد الحاضرين، بيتقفل بالضغط بره أو بالزرار.
 */
function membersSheet(ctx) {
  const list = (ctx.members || []).filter(function (m) { return !m.silent; });
  const rows = list.map(function (m) {
    const p = m.profiles || {};
    const pic = thumbUrl(avatarUrl(p.avatar_path), 48);
    const isHost = m.user_id === ctx.session.owner_id;
    return '<div class="ms-row">' +
      '<span class="ms-av">' + (pic ? '<img src="' + esc(pic) + '" alt="">' : '') + '</span>' +
      '<span class="ms-name">' + esc(p.full_name || '') + '</span>' +
      (isHost ? '<span class="ms-tag">' + esc(t('d.host')) + '</span>' : '') +
    '</div>';
  }).join('');
  return '<div class="msheet" id="members-sheet" hidden>' +
    '<div class="msheet-bd" data-members-close="1"></div>' +
    '<div class="msheet-card" role="dialog" aria-modal="true">' +
      '<div class="msheet-h"><span>' + esc(t('d.attendeesN', { n: num(list.length) })) + '</span>' +
        '<button type="button" class="msheet-x" data-members-close="1" aria-label="' + esc(t('d.close')) + '">&#215;</button>' +
      '</div>' +
      '<div class="msheet-list">' + (rows || '') + '</div>' +
    '</div></div>';
}

/**
 * طلبات الانضمام (لصاحب الجلسة): شريط ليموني مثبت فوق الصفحة، مش رسالة مدفونة في الشات.
 * ظاهر مهما كان السكرول فين، وفيه اسم الشخص وزرار اقبل / ارفض.
 */
function requestsBlock(ctx) {
  const reqs = ctx.requests || [];
  if (!reqs.length) return '';
  return '<div class="sysbar" id="sysbar">' + reqs.map(function (r) {
    const p = r.profiles || {};
    const yr = p.years || {};
    const meta = [(yr.departments && yr.departments.name) || '', yr.name || '']
      .filter(Boolean).join(' · ');
    const attended = (p.session_members && p.session_members[0] && p.session_members[0].count) || 0;
    const pic = thumbUrl(avatarUrl(p.avatar_path));
    // 0051: الاسم ممكن يرجع فاضي (حساب لسه pending أو بروفايله مش مقروء)
    // — بنكتب «طالب انضمام» بدل علامة استفهام لوحدها
    const who = String(p.full_name || '').trim() || t('session.requesterFallback');
    const initial = who.charAt(0);
    return '<div class="sysbar-row">' +
      '<span class="sysbar-av">' + (pic ? '<img src="' + esc(pic) + '" alt="" width="32" height="32" loading="lazy">' : esc(initial)) + '</span>' +
      '<span class="sysbar-t"><b>' + esc(who) + '</b> ' +
        esc(t('d.wantsJoin')) +
        (meta ? '<span class="sysbar-m">' + esc(meta) + '</span>' : '') +
        (attended ? '<span class="sysbar-m">' + esc(t('d.attendedN', { n: num(attended) })) + '</span>' : '') +
        (r.note ? '<span class="sysbar-n">' + esc(r.note) + '</span>' : '') + '</span>' +
      '<span class="sysbar-a">' +
        '<button type="button" class="chip on" data-accept="' + esc(r.id) + '">' + esc(t('session.accept')) + '</button>' +
        '<button type="button" class="chip" data-reject="' + esc(r.id) + '">' + esc(t('session.reject')) + '</button>' +
      '</span></div>';
  }).join('') + '</div>';
}

/** بلوك الدخول لغير الأعضاء (والأدمن: صامت أو عادي) */
/**
 * كارت حالة الطلب للي سأل: شيب فوق وسطر تحته.
 * «مرفوض» مش بتظهر في الواجهة خالص — الشيب بيقول «مش المرة دي».
 */
function requestCard(kind, own) {
  const chip = kind === 'pending' ? t(own ? 'd.reqPendingOwnerChip' : 'd.reqPendingChip')
    : kind === 'accepted' ? t('d.reqAcceptedChip')
    : t('d.reqRejectedChip');
  // «بقيت معاهم» شيب لوحده: الوضع الطبيعي مش محتاج سطر شرح
  const line = kind === 'pending' ? t('d.reqPendingLine')
    : kind === 'accepted' ? ''
    : t('d.reqRejectedLine');
  return '<div class="req-card" data-req-state="' + esc(kind) + '">' +
    '<span class="chip on req-chip">' + esc(chip) + '</span>' +
    (line ? '<div class="state-note req-line">' + esc(line) + '</div>' : '') + '</div>';
}

function entryBlock(ctx, closed) {
  if (closed) return '';
  if (ctx.me.role === 'admin') {
    return '<div class="section">' + esc(t('admin.chooseEntry')) + '</div>' +
      '<button type="button" class="btn-line mt" data-enter="silent">' + esc(t('admin.silentEnter')) + '</button>' +
      '<button type="button" class="btn-line mt8" data-enter="normal">' + esc(t('admin.normalEnter')) + '</button>';
  }
  // حالة الطلب للي سأل: مستني / اترفض — بنفس النص المتفق عليه
  if (ctx.myRequest === 'pending') return requestCard('pending', false);
  // اترفض: الكارت فوق، والفورم تحته — يقدر يطلب تاني في نفس الجلسة
  const rejectedCard = ctx.rejectedRequest ? requestCard('rejected', false) : '';
  return rejectedCard + '<form id="join-form" class="mt">' +
    '<div class="frow"><span class="frow-l">' + esc(t('session.joinNote')) + '</span>' +
    '<span class="frow-v"><input name="note" maxlength="140" placeholder="' +
      esc(t('d.joinNotePh')) + '"></span></div>' +
    '<div class="state-note">' + esc(t('d.joinNoteHint')) + '</div>' +
    '<button class="btn-lemon mt" type="submit">' + esc(t('session.join')) + '</button></form>';
}

/** احتفال نهاية الجلسة لو الغرفة اتقفلت والطالب لسه ما شافهش */
function celebrateEndOnce(ctx, sessionId) {
  const s = ctx.session;
  const since = serverNow() - endsAt(s);
  // بس لو الجلسة لسه خلصت: مش بنفجّر احتفال على جلسة قديمة فتحها من الجلسات
  if (!(since >= 0 && since < 90000)) return;
  const inRoom = s.owner_id === ctx.me.id ||
    (ctx.members || []).some(function (m) { return m.user_id === ctx.me.id; });
  if (!inRoom) return;
  const key = 'sesh.bigcele:' + sessionId;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch (e) { /* التخزين مقفول: منعرضهاش مرتين في نفس الرسم بس */ }
  const minutes = (s.periods || 1) * (s.period_minutes || 0);
  const info = { minutes: minutes, periods: s.periods || 1, periodMinutes: s.period_minutes || 0,
    name: ctx.me && ctx.me.full_name };
  myStats().then(function (stats) {
    info.weeklyGoal = (stats.weekMinutes || 0) + minutes >= (stats.goalHours || 20) * 60;
    showSessionEnd(info);
  }).catch(function () { showSessionEnd(info); });
}

/** شاشة الغرفة */
export function view(ctx, sessionId) {
  const s = ctx.session;
  const mine = s.owner_id === ctx.me.id;
  const member = mine || ctx.members.some(function (m) { return m.user_id === ctx.me.id; });
  const closed = Boolean(s.closed_at) || serverNow() > endsAt(s);

  const waiting = !closed && notStarted(s);
  const bar = actionBar(ctx, closed);
  // شريط الطلبات (قبول/رفض) للمالك أو الأدمن بس — غير كده اللي بعت الطلب
  // هيشوف زراير على طلبه هو (الـRLS بتسمحله يقرا صفه)
  const canSeeReqs = mine || ctx.me.role === 'admin';
  // الطلبات مش بتاخد مكان في الغرفة: لوحة بتتفتح من الجرس
  const reqBar = '';
  const body = '<div class="page page--plain' + (bar ? ' has-actionbar' : '') +
    (reqBar ? ' has-sysbar' : '') + (closed ? ' has-cta' : '') + '">' + reqBar + roomHead(ctx, closed) +
    (closed ? lockedBody(ctx) : waiting ? waitingBody(ctx, sessionId) : liveBody(ctx, sessionId)) +
    (!member ? entryBlock(ctx, closed) : '') +
    // «افتح فترة كمان» لصاحب الجلسة بس: هو اللي بيدير وبيبدأ جلسة جديدة بنفس الهدف.
    // غير المالك كان بيشوفها وهي مش بتعمل حاجة، والمالك ماكانش بيشوفها في السجل.
    (closed && mine ? '<div class="ctabar"><button type="button" class="cta-btn" data-open-period data-goal="' +
      esc(s.goal || '') + '">' + esc(t('d.openPeriod')) + '</button></div>' : '') +
    '</div>' + (canSeeReqs ? requestsSheet(ctx) : '') + bar;

  return {
    html: body,
    mount: function (root) { mount(root, ctx, sessionId, member, closed); }
  };
}

/**
 * ربط أزرار طلبات الانضمام. بيتنادى بعد كل تحديث للشريط،
 * وعلامة data-bound بتمنع ربط نفس الزرار مرتين.
 */
function bindRequests(root, ctx, sessionId, closed) {
  (ctx.requests || []).forEach(function (r) {
    const a = qs('[data-accept="' + r.id + '"]', root);
    if (a && !a.dataset.bound) {
      a.dataset.bound = '1';
      a.addEventListener('click', async function () {
        busy(a, true);
        try {
          await acceptRequest(r.id);
          patchRequests(root, ctx, sessionId, (ctx.requests || []).filter(function (x) {
            return x.id !== r.id;
          }), closed, true);
          const members = await listMembers(sessionId);
          ctx.members = members || [];
          const box = qs('[data-members]', root);
          if (box) box.innerHTML = memberRows(ctx, closed);
        } catch (e) { toast(safeMsg(e)); busy(a, false); }
      });
    }
    const b = qs('[data-reject="' + r.id + '"]', root);
    if (b && !b.dataset.bound) {
      b.dataset.bound = '1';
      b.addEventListener('click', async function () {
        busy(b, true);
        try {
          await rejectRequest({ id: r.id });
          patchRequests(root, ctx, sessionId, (ctx.requests || []).filter(function (x) {
            return x.id !== r.id;
          }), closed, true);
        } catch (e) { toast(safeMsg(e)); busy(b, false); }
      });
    }
  });
}

/**
 * تحديث شريط الطلبات لوحده من غير لمس باقي الشاشة.
 * مهم: لو نفس الطلبات زي ما هي، الشريط مايتبنيش تاني — إعادة البناء كانت بتشيل
 * زرار «اقبل» من تحت إصبع صاحب الجلسة مع أي حدث في الغرفة (رسالة شات كفاية).
 * force=true للحالة اللي بنغيّر فيها الليستة من إيدينا بعد قبول/رفض.
 */
function patchRequests(root, ctx, sessionId, reqs, closed, force) {
  const next = reqs || [];
  const ids = function (a) { return (a || []).map(function (r) { return r.id; }).join(','); };
  const same = ids(ctx.requests) === ids(next);
  ctx.requests = next;
  // نفس شرط العرض: المالك أو الأدمن
  if (!(ctx.session.owner_id === ctx.me.id || ctx.me.role === 'admin')) return;
  const page = qs('.page', root);
  const old = qs('#sysbar', root);
  // نفس الليستة: مفيش أي لمس للـDOM
  if (same && old) return;
  // في ضغطة شغالة على زرار جوه الشريط؟ نستنى بدل ما نمسحه من تحت الإصبع
  if (!force && old && old.querySelector('[data-accept][disabled],[data-reject][disabled]')) return;
  if (old && old.parentNode) old.parentNode.removeChild(old);
  const html = requestsBlock(ctx);
  if (page && html) {
    page.insertAdjacentHTML('afterbegin', html);
    page.classList.add('has-sysbar');
  } else if (page) {
    page.classList.remove('has-sysbar');
  }
  const openPeriod = qs('[data-open-period]', root);
  if (openPeriod) {
    openPeriod.addEventListener('click', function () {
      // نفس هدف الجلسة اللي خلصت بيتعبّى في الفورم الجديد
      try { sessionStorage.setItem('sesh:newgoal', openPeriod.dataset.goal || ''); } catch (e) {}
      go('#/new');
    });
  }
  bindRequests(root, ctx, sessionId, closed);
}

/**
 * تحديث جزئي للغرفة: بنجيب الأعضاء والطلبات ونحدّث بلوكهم بس.
 * مفيش إعادة رسم كاملة، فالزرار والشات والتايمر بيفضلوا زي ما هما.
 */
function softPatch(root, ctx, sessionId, closed, member) {
  let timer = null;
  let reloaded = false;      // رندر تغيّر العضوية مرة واحدة بس
  let running = false;
  let again = false;
  async function run() {
    if (running) { again = true; return; }
    running = true;
    try {
      // طلبات الانضمام لصاحب الجلسة أو الأدمن بس — غير كده النداء بيرجع خطأ من السيرفر
      const canReqs = ctx.session.owner_id === ctx.me.id || ctx.me.role === 'admin';
      const res = await Promise.all([
        listMembers(sessionId),
        canReqs ? listRequests(sessionId) : Promise.resolve([])
      ]);
      ctx.members = res[0] || [];
      // بقيت عضو؟ (الطلب اتقبل) → الشاشة كلها بتتغير (الشات بيفتح) فبنعيد الرسم مرة واحدة
      const nowMember = ctx.session.owner_id === ctx.me.id ||
        ctx.members.some(function (m) { return m.user_id === ctx.me.id; });
      if (nowMember !== member && !reloaded) { reloaded = true; ctx.reload(); return; }
      const box = qs('[data-members]', root);
      if (box) box.innerHTML = memberRows(ctx, closed);
      refreshCount(root, ctx, member, sessionId);
      patchRequests(root, ctx, sessionId, res[1] || [], closed);
    } catch (e) {
      // لو التحديث الجزئي فشل منسيبش الشاشة تبوظ: بنسيب اللي معروض زي ما هو
    }
    running = false;
    if (again) { again = false; run(); }
  }
  return function () { clearTimeout(timer); timer = setTimeout(run, 250); };
}

/** ربط الأحداث: تايمر حي، طلبات، إغلاق، دخول، وانضمام */
function mount(root, ctx, sessionId, member, closed) {
  // شريط «ابدأ» الثابت كان بيغطي كومبوزر الشات في حالة الانتظار (الجلسة لسه ما بدأتش):
  // الكومبوزر جوه المحتوى والشريط ثابت فوقه، فمكان الكتابة كان مدفون تحته بالكامل.
  // بنحجز مساحة بقدر ارتفاع الشريط + الكومبوزر، وبنعيد الحساب لو المقاس اتغير.
  const abar = qs('.actionbar-fixed', root);
  if (abar) {
    const reserve = function () {
      const page = qs('.page', root);
      if (!page) return;
      const bh = Math.ceil(abar.getBoundingClientRect().height) || 0;
      const form = qs('#chat-form', root);
      const ch = form ? Math.ceil(form.getBoundingClientRect().height) : 48;
      page.style.paddingBottom = (bh + ch + 28) + 'px';
    };
    reserve();
    window.addEventListener('resize', reserve);
    ctx.onLeave(function () { window.removeEventListener('resize', reserve); });
  }
  // الاقتباس بيتغيّر على التايمر (3 دقايق: الفترة 40-50 دقيقة فبيتغيّر ~15 مرة) وكل ما الشاشة ترجع ظاهرة،
  // ومش بيتكرر لحد ما بنك اللحظة يخلص. اللحظة بتتحسب كل مرة من جديد
  // لأن الجلسة بتنقل من «أول عشر دقايق» لـ«وسط الجلسة» ولـ«راحة».
  const quoteEl = qs('.room-quote[data-quote]', root);
  if (quoteEl) {
    const momentNow = function () {
      const s = ctx.session;
      const mins = (serverNow() - new Date(s.starts_at).getTime()) / 60000;
      if (mins < 10) return 'session_start';   // لسه ما بدأتش أو في أول عشر دقايق
      return periodState(s).inBreak ? 'break' : 'mid_session';
    };
    const rot = startQuoteRotation(quoteEl, momentNow,
      function () { return ctx.me && ctx.me.full_name; }, 180000);
    ctx.onLeave(rot.stop);
  }
  // ارتفاع الكومبوزر الفعلي في متغير CSS: زرار «نزّل لآخر رسالة» مثبّت من الشاشة
  // الكاملة، فلو الكومبوزر كبر (٣ سطور) الزرار كان بيقعد فوقه. بنقيس وبنحدّث.
  const setComposerH = function () {
    const f = qs('#chat-form', root);
    if (!f) return;
    const h = Math.ceil(f.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty('--composer-h', (h + 6) + 'px');
  };
  setComposerH();
  window.addEventListener('resize', setComposerH);
  const taEl = qs('#chat-form textarea', root);
  if (taEl) taEl.addEventListener('input', setComposerH);
  ctx.onLeave(function () {
    window.removeEventListener('resize', setComposerH);
    if (taEl) taEl.removeEventListener('input', setComposerH);
    document.documentElement.style.removeProperty('--composer-h');
  });
  // كيبورد الموبايل: 100dvh مابيتغيّرش لما الكيبورد يفتح، فالكومبوزر كان بيقعد تحته.
  // بنربط ارتفاع الشاشة الفعلي (visualViewport) بمتغير CSS، وبننزّل الشات لآخر رسالة
  // أول ما الكيبورد يفتح عشان مكان الكتابة وآخر رسالة يبقوا ظاهرين مع بعض.
  const vv = window.visualViewport;
  if (vv) {
    const applyVvh = function () {
      const h = Math.round(vv.height);
      document.documentElement.style.setProperty('--vvh', h + 'px');
      const kb = h < window.innerHeight - 120;
      document.body.classList.toggle('kb', kb);
      // ارتفاع الكيبورد = الفرق بين الشاشة الكاملة والمساحة الظاهرة.
      // العناصر المثبتة (زرار «نزّل لآخر رسالة») بتتحسب من الشاشة الكاملة،
      // فكانت بتقعد تحت الكيبورد وتظهر مقصوصة من الجنب.
      document.documentElement.style.setProperty('--kb-h', Math.max(0, Math.round(window.innerHeight - h)) + 'px');
      if (kb) {
        const box = document.getElementById('chat-box');
        if (box) box.scrollTop = box.scrollHeight;
      }
    };
    vv.addEventListener('resize', applyVvh);
    vv.addEventListener('scroll', applyVvh);
    applyVvh();
    ctx.onLeave(function () {
      vv.removeEventListener('resize', applyVvh);
      vv.removeEventListener('scroll', applyVvh);
      document.documentElement.style.removeProperty('--vvh');
      document.documentElement.style.removeProperty('--kb-h');
      document.body.classList.remove('kb');
    });
  }
  // الغرفة لايف: ستارت من صاحب الجلسة، طلب انضمام جديد، عضو اتقبل، أو الجلسة اتقفلت
  const soft = softPatch(root, ctx, sessionId, closed, member);
  // أول ما الروم يفتح: الأعضاء والطلبات من الداتابيز فورًا (مش مستنيين أي حدث)
  soft();
  // الاشتراك بياخد لحظة يتصل، وأي طلب بيوصل في النافذة دي كان بيضيع لحد ما الشاشة
  // تتعملها reload. قراءة تانية بعد ثانية ونص بتغطي الفجوة (soft آمنة ومبتعملش رندر كامل).
  const settle = setTimeout(function () { soft(); }, 1500);
  ctx.onLeave(function () { clearTimeout(settle); });
  // شبكة أمان: قراءة كل 30 ثانية طول ما الغرفة ظاهرة. لو الاشتراك مات لأي سبب
  // (سيرفر، شبكة، التاب في الخلفية) الشاشة بتفضل تتحدّث. واقرأ فورًا لما التاب يرجع ظاهر.
  const sweep = setInterval(function () {
    if (document.visibilityState !== 'visible') return;
    soft();
  }, 30000);
  const onVisible = function () { if (document.visibilityState === 'visible') soft(); };
  document.addEventListener('visibilitychange', onVisible);
  ctx.onLeave(function () {
    clearInterval(sweep);
    document.removeEventListener('visibilitychange', onVisible);
  });
  // الشات على نفس قناة الغرفة (قناة واحدة لكل غرفة بدل اتنين)
  let chatApi = null;
  ctx.onLeave(subscribeAll(function (info) {
    // تغيير في الجلسة نفسها (بدأت/اتقفلت) بيغيّر شكل الشاشة كلها → تحميل كامل مرة واحدة.
    // أي حدث تاني (عضو/طلب/إعادة اتصال) بيتحدّث بلوكه بس من غير أي رندر.
    if (info && info.table === 'sessions') { ctx.reload(); return; }
    soft();
  // الشات مش هنا: عنده قناته لوحده في js/data/chat.js، ووجوده هنا كان بيشغّل استعلامين زيادة لكل رسالة
  }, ['sessions', 'session_members', 'session_requests', 'chat_messages'], sessionId,
    function (row) { if (chatApi) chatApi.onInsert(row); }, 250));
  // جلسة مجدولة: عدّاد تنازلي لحد البداية + زرار ستارت لصاحب الجلسة
  const count = qs('[data-countdown]', root);
  if (count && ctx.session.paused_at) {
    // موقوفة مؤقتًا: العدّاد واقف مكانه، مفيش تيك ولا إعادة تحميل
  } else if (count) {
    const left = new Date(ctx.session.starts_at).getTime() - Date.now();
    const label = qs('[data-startsin]', root);
    const id = setInterval(function () {
      const ms = new Date(ctx.session.starts_at).getTime() - serverNow();
      count.textContent = clockOf(ms);
      if (label) label.textContent = t('d.startsIn', { t: clockOf(ms) });
      if (ms <= 0) { clearInterval(id); ctx.reload(); }
    }, 1000);
    ctx.onLeave(function () { clearInterval(id); });
    if (left <= 0) ctx.reload();
  }
  // تحديث يدوي: الطريقة الوحيدة اللي شغالة في الروم (pull-to-refresh مش ممكن هنا)
  const refreshBtn = qs('[data-refresh]', root);
  if (refreshBtn) refreshBtn.addEventListener('click', function () { location.reload(); });

  // خروج العضو من الجلسة: تأكيد، وبعدها مفيش رجوع للروم من غير طلب جديد
  const leaveBtn = qs('[data-leave]', root);
  if (leaveBtn) leaveBtn.addEventListener('click', async function () {
    const ok = await confirmDialog(t('d.leaveConfirm'), 'd.leaveYes');
    if (!ok) return;
    busy(leaveBtn, true);
    try {
      // 0 = كان خارج أصلًا: مش خطأ، بنكمّل خروج عادي
      await leaveSession(sessionId);
      try { localStorage.removeItem('sesh:room:' + sessionId); } catch (e) {}
      go('#/sessions');
    } catch (e) { toast(safeMsg(e)); busy(leaveBtn, false); }
  });

  const skipBtn = qs('[data-skipbreak]', root);
  if (skipBtn) skipBtn.addEventListener('click', async function () {
    busy(skipBtn, true);
    try {
      await skipBreak(sessionId, periodState(ctx.session).remain);
      ctx.reload();
    } catch (e) { toast(safeMsg(e)); busy(skipBtn, false); }
  });

  // عدد الحاضرين من السيرفر: بيشتغل لغير العضو كمان (اللي مش بيوصله أي صفوف).
  // لو الدالة مش موجودة، بنسيب العدّ المحلي زي ما هو ومفيش أي رسالة خطأ.
  refreshCount(root, ctx, member, sessionId);

  // طي الهيدر: بالسكرول بتاع المستخدم بس — عجلة الماوس، سحب الإصبع، أو أسهم الكيبورد.
  // أي نزول تلقائي (رسالة جديدة) أو re-render مش بيطوي ولا بيفرد.
  document.body.classList.remove('hdr-min');
  const chatBox = qs('#chat-box', root);
  if (chatBox) {
    let userAt = 0;
    let lastTop = chatBox.scrollTop;
    let acc = 0;        // الحركة التراكمية في الاتجاه الحالي
    let dir = 0;        // 1 نازل، -1 طالع
    let raf = 0;
    let lockUntil = 0;  // بعد أي طي/فرد بنتجاهل السكرول لحظة (منع الرعشة)
    // الطي/الفرد = تبديل كلاس واحد على <body>. مفيش أي إعادة رسم للقايمة.
    // مهم: تغيير ارتفاع الهيدر بيغيّر ارتفاع صندوق الشات، والـscrollTop بيتقص
    // لما يقرب من الآخر → حدث سكرول تاني باتجاه معاكس → طي/فرد تاني… رعشة.
    // الحل: نحفظ المكان (أو نفضل في الآخر لو كنا في الآخر) ونقفل التحليل 400ms.
    const setMin = function (on) {
      if (on === document.body.classList.contains('hdr-min')) return;
      const before = chatBox.scrollTop;
      const wasBottom = (chatBox.scrollHeight - before - chatBox.clientHeight) < 24;
      document.body.classList.toggle('hdr-min', on);
      chatBox.scrollTop = wasBottom ? chatBox.scrollHeight : before;
      lastTop = chatBox.scrollTop;
      acc = 0;
      lockUntil = Date.now() + 400;
    };
    ['wheel', 'touchmove', 'keydown'].forEach(function (ev) {
      chatBox.addEventListener(ev, function () { userAt = Date.now(); }, { passive: true });
    });
    // كل حدث سكرول بيسجّل إن المستخدم لمس، والقراءة والتطبيق مرة واحدة في الفرام
    chatBox.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        const top = chatBox.scrollTop;
        const dy = top - lastTop;
        lastTop = top;
        // قافلين لحظة بعد طي/فرد: أي حركة هنا نتيجة تغيّر الارتفاع مش سحب المستخدم
        if (Date.now() < lockUntil) { acc = 0; return; }
        // مش سكرول مستخدم (رسالة جديدة / re-render / زرار): مفيش تغيير خالص
        if (Date.now() - userAt > 700) { acc = 0; return; }
        // أول الشات: مفرد دايمًا
        if (top <= 0) { acc = 0; dir = -1; setMin(false); return; }
        // الاتجاه اتقلب؟ نبدأ العد من الأول
        if ((dy > 0 && dir < 0) || (dy < 0 && dir > 0)) acc = 0;
        if (dy !== 0) dir = dy > 0 ? 1 : -1;
        acc += dy;
        // منطقة ميتة 12px: أقل من كده مفيش أي تغيير
        if (acc >= 12) { setMin(true); acc = 0; }
        else if (acc <= -12) { setMin(false); acc = 0; }
      });
    }, { passive: true });
    ctx.onLeave(function () {
      if (raf) cancelAnimationFrame(raf);
      document.body.classList.remove('hdr-min');
    });
  }

  // قايمة الأعضاء: تفتح من عدد الحاضرين، وتقفل بالضغط بره أو بالزرار
  const sheet = qs('#members-sheet', root);
  const openSheet = function (on) {
    if (!sheet) return;
    sheet.hidden = !on;
    document.body.classList.toggle('msheet-open', on);
  };
  // جرس الطلبات: بيفتح اللوحة، والشارة بتيجي من عدّ على السيرفر
  const reqsSheet = qs('#reqs-sheet', root);
  const reqsBtn = qs('[data-reqs-open]', root);
  const reqsBadge = qs('[data-reqs-badge]', root);
  const setReqsOpen = function (on) {
    if (!reqsSheet) return;
    reqsSheet.hidden = !on;
    document.body.classList.toggle('msheet-open', on);
  };
  if (reqsBtn) {
    reqsBtn.addEventListener('click', function () {
      setReqsOpen(Boolean(reqsSheet && reqsSheet.hidden));
    });
    // الشارة: رقم من السيرفر، ومفيش شارة خالص لو الصفر أو لو القراءة فشلت
    pendingRequestCount(sessionId).then(function (n) {
      if (!reqsBadge) return;
      if (typeof n === 'number' && n > 0) {
        reqsBadge.textContent = num(n);
        reqsBadge.hidden = false;
      } else {
        reqsBadge.hidden = true;
        reqsBadge.textContent = '';
      }
    }).catch(function () { if (reqsBadge) reqsBadge.hidden = true; });
  }
  if (reqsSheet) {
    reqsSheet.addEventListener('click', function (ev) {
      const t2 = ev.target;
      if (t2 && t2.getAttribute && t2.getAttribute('data-reqs-close')) setReqsOpen(false);
    });
  }

  const membersBtn = qs('[data-members-open]', root);
  if (membersBtn) membersBtn.addEventListener('click', function () { openSheet(true); });
  if (sheet) sheet.addEventListener('click', function (ev) {
    const t2 = ev.target;
    if (t2 && t2.getAttribute && t2.getAttribute('data-members-close')) openSheet(false);
  });

  // أوامر الجلسة (وقف/كمّل/فترة كمان/عدّي/من الأول): مستمع واحد على الحاوية
  Array.prototype.forEach.call(root.querySelectorAll('[data-ctl]'), function (ctl) {
  ctl.addEventListener('click', async function (ev) {
    const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!b || b.disabled) return;
    const act = b.hasAttribute('data-pause') ? 'pause'
      : b.hasAttribute('data-resume') ? 'resume'
      : b.hasAttribute('data-add') ? 'add'
      : b.hasAttribute('data-skip') ? 'skip'
      : b.hasAttribute('data-restart') ? 'restart' : '';
    if (!act) return;
    busy(b, true);
    try {
      if (act === 'pause') await pauseSession(sessionId);
      else if (act === 'resume') await resumeSession(sessionId);
      else if (act === 'add') await addPeriod(sessionId);
      else if (act === 'skip') await skipPeriod(sessionId);
      else await restartPeriod(sessionId);
      ctx.reload();
    } catch (e) { toast(safeMsg(e)); busy(b, false); }
  });
  });

  const joinBar = qs('[data-joinbar]', root);
  if (joinBar) joinBar.addEventListener('click', function () {
    const form = qs('#join-form', root);
    if (!form) return;
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const note = qs('input[name="note"]', form);
    if (note) note.focus();
  });

  const startBtn = qs('[data-start]', root);  if (startBtn) startBtn.addEventListener('click', async function () {
    busy(startBtn, true);
    try { await startNow(sessionId); ctx.reload(); }
    catch (e) { toast(safeMsg(e)); busy(startBtn, false); }
  });

  // ساعة السيرفر: مزامنة قبل ما التايمر يبدأ، وبعدها كل دقيقة طول ما احنا في الروم
  // (كل الأجهزة بتاخد نفس وقت السيرفر، فالعدّاد بيتطابق بينهم)
  syncClock().catch(function () {});
  const clockId = setInterval(function () { syncClock().catch(function () {}); }, 60000);
  ctx.onLeave(function () { clearInterval(clockId); });
  document.body.classList.add('in-room');
  ctx.onLeave(function () { document.body.classList.remove('in-room'); });
  const timer = qs('[data-timer]', root);
  // مقبض العدّاد برة البلوك عشان زرار الإغلاق يقدر يوقفه فورًا
  let roomTimerId = null;
  if (timer && !closed) {
    // احتفال بعد نهاية كل فترة: مرة بعد الفترة الأولى (قبل الراحة) ومرة بعد الأخيرة
    // الاحتفال كان بيتبع remain<=0 وinBreak=false: نافذة أقل من ثانية، والتيك بيوصل بعدها
    // فالاحتفال كان بيتفوّت. بنتابع عدد الفترات اللي خلصت بدل كده.
    let lastDone = periodState(ctx.session).done;
    let lastBreak = periodState(ctx.session).inBreak;
    const id = setInterval(function () {
      const st = periodState(ctx.session);
      timer.textContent = timerText(st.remain);
      const mini = qs('[data-hdr-timer]', root);
      if (mini) mini.textContent = timerText(st.remain);
      // عدّاد «موقوف من X دقيقة» بيتحرك مع التيك، والتنبيه بيظهر بعد 30 دقيقة
      const since = qs('[data-paused-since]', root);
      if (since && ctx.session.paused_at) {
        const m = pausedMins(ctx.session.paused_at);
        since.textContent = t('d.pausedSince', { n: num(m) });
        const warn = qs('[data-paused-warn]', root);
        if (warn) warn.hidden = m < 30;
      }
      const bar = qs('.tbar i', root);
      if (bar) bar.style.width = progressPct(ctx.session, st) + '%';
      // الدخول والخروج من الراحة بيغيّر الشاشة كلها: من غير كده العدّاد بيفضل
      // شايل «الفترة 1 من 2» وهو أصلاً في راحة
      if (st.inBreak !== lastBreak) { lastBreak = st.inBreak; ctx.reload(); return; }
      if (st.done <= lastDone) return;
      lastDone = st.done;
      const name = ctx.me && ctx.me.full_name;
      const s = ctx.session;
      // احتفال عادي بعد كل فترة، إلا الأخيرة: الأخيرة ليها احتفال نهاية الجلسة الكبير
      // القرار على عدد الفترات اللي خلصت، مش على index (اللي بيقف عند total
      // فكان بيعرض احتفال نهاية الجلسة بعد الفترة الأولى لما الراحة صفر)
      if (st.done < st.total) return;   // نهاية الفترة بقت سطر صغير في الشاشة، مش مودال
      const minutes = (s.periods || 1) * (s.period_minutes || 0);
      const info = { minutes: minutes, periods: s.periods || 1, periodMinutes: s.period_minutes || 0, name: name };
      // عشان مايتعرضش مرتين لو الشاشة اتعملها تحميل بعد النهاية
      try { sessionStorage.setItem('sesh.bigcele:' + sessionId, '1'); } catch (e) {}
      // هدف الأسبوع بيتقرأ من إحصائيات الطالب لحظة نهاية الجلسة
      myStats().then(function (stats) {
        info.weeklyGoal = (stats.weekMinutes || 0) + minutes >= (stats.goalHours || 20) * 60;
        showSessionEnd(info);
      }).catch(function () { showSessionEnd(info); });
    }, 1000);
    roomTimerId = id;
    ctx.onLeave(function () { clearInterval(id); });
  }
  mountShare(root);
  // جلسة "باللينك": أي حد يفتح اللينك وهو مسجل يدخل على طول
  if (!member && !closed && ctx.session.visibility === 'link' && !joinedOnce.has(sessionId)) {
    joinedOnce.add(sessionId);
    joinByLink(sessionId).then(function () { ctx.reload(); }).catch(function () {});
  }
  // المقفولة: الشات بيتحمّل للقراءة بس (من غير اشتراك إرسال)
  if (member || closed) {
    chatApi = mountChat(root, ctx, sessionId);
    // الشات بيلف على نفسه (استدراك + مستمعات ظهور/شبكة) — لازم يتقفل مع الخروج من الغرفة
    ctx.onLeave(function () { if (chatApi && chatApi.destroy) chatApi.destroy(); });
  }

  bindRequests(root, ctx, sessionId, closed);

  // قفل الجلسة: بتتمسح من الداتابيز، وساعات المشاركين بتتسجل في حساباتهم قبل الحذف
  const closeBtn = qs('[data-close]', root);
  // الرقم في الزرار بيتحدّث مع الوقت من غير ما الشاشة كلها تترسم
  if (closeBtn) {
    const tickClose = setInterval(function () {
      const b = qs('[data-close]', root);
      if (!b || !ctx.session || ctx.session.closed_at) return;
      const m = liveMinutes(ctx.session);
      if (m > 0) b.textContent = t('d.closeAndSave', { n: m });
    }, 30000);
    ctx.onLeave(function () { clearInterval(tickClose); });
  }
  if (closeBtn) closeBtn.addEventListener('click', async function () {
    const ok = await confirmDialog(t('session.closeConfirm'), 'd.closeYes');
    if (!ok) return;
    busy(closeBtn, true);
    try {
      const mins = await closeSession(sessionId);
      // العدّاد يقف على طول: مفيش عدّاد بيكمل على جلسة مقفولة
      if (roomTimerId) { clearInterval(roomTimerId); roomTimerId = null; }
      // الجلسة بقت بتتقفل بـclosed_at والصف بيفضل: بنعرض الملخص في نفس المكان.
      // 0 معناها إنها كانت مقفولة قبل كده — مش خطأ ومفيش دقايق تتضاف
      // 0 مش فشل: معناها إن الرصيد اليومي (600 دقيقة) خلص — بنقولها زي ما هي
      if (mins > 0) toast(t('session.closedGone', { n: mins }));
      else toast(t('d.closedNoMinutes'));
      // شاشة القفلة بتعرض الدقايق المحسوبة — بنحتفظ بيها للرسمة اللي بعد الإغلاق
      try { sessionStorage.setItem('sesh.closedMins:' + sessionId, String(mins || 0)); } catch (e) {}
      ctx.reload();
      // وبعد لحظة نطلع لصفحة الجلسات على تاب «خلصت» عشان يشوف جلسته اتسجلت
      setTimeout(function () {
        // الـroute بيتكتب #/session/... (room اسم داخلي بس)، فبنقبل الشكلين
        if (/^\/(session|room)\//.test(currentRouteString())) go('#/sessions?tab=done');
      }, 1400);
    } catch (e) {
      // الإقفال فشل (غالبًا النت قطع): بنحفظه ونعيد المحاولة — مش بنسيبه يضيع في صمت
      queueClose(sessionId, liveMinutes(ctx.session));
      toast(t('d.closeQueued'));
      busy(closeBtn, false);
    }
  });

  // الجلسة اللي لسه خلصت: الاحتفال الكبير بيظهر حتى لو الشاشة اتعملها تحميل
  // وهي مقفولة (كان بيتفوت لو التحديث وصل في نفس لحظة النهاية)
  if (closed) celebrateEndOnce(ctx, sessionId);

  // مخرج الحالة المقفولة: رجوع للجلسات على طول، مفيش تأكيد (الجلسة مقفولة أصلًا)
  const exitBtn = qs('[data-exit]', root);
  if (exitBtn) exitBtn.addEventListener('click', function () { go('#/sessions'); });

  Array.prototype.forEach.call(root.querySelectorAll('[data-enter]'), function (btn) {
    btn.addEventListener('click', async function () {
      busy(btn, true);
      try { await adminJoin(sessionId, btn.getAttribute('data-enter') === 'silent'); ctx.reload(); }
      catch (e) { toast(safeMsg(e)); busy(btn, false); }
    });
  });

  bindJoinForm(root, ctx, sessionId);
  // نفس المتابعة للطالب اللي شايف الغرفة كاملة (مش عضو) وطلبه معلّق
  if (!member && !closed) {
    const stopWatch = watchMyRequest(root, ctx, sessionId);
    if (stopWatch) ctx.onLeave(stopWatch);
  }
}

/**
 * ربط فورم طلب الانضمام. مطلوبة في الغرفة العادية وفي شاشة الضيف (0051)
 * اللي بتظهر للغريب اللي معاه لينك الجلسة.
 */
function bindJoinForm(root, ctx, sessionId) {
  const joinForm = qs('#join-form', root);
  if (joinForm) joinForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn = qs('button', joinForm);
    busy(btn, true);
    // بعد الإرسال الزرار ميتسابش شغال: الفورم بيتحول لحالة «طلبك مستني» على طول
    const showPending = function () {
      const box = document.createElement('div');
      box.className = 'state-note';
      box.setAttribute('data-join-pending', '1');
      box.textContent = t('session.pending');
      joinForm.replaceWith(box);
    };
    try {
      try { sessionStorage.removeItem('sesh.rej:' + sessionId); } catch (e0) {}
      await requestJoin(sessionId, joinForm.note.value);
      // الحالة الثابتة كفاية — مفيش toast بيطير ويقول نفس الكلام
      showPending();
      ctx.reload();
    } catch (err) {
      const msg = String((err && err.message) || '');
      // طلب مكرر (409/23505): الحقيقة إن الطلب موجود أصلًا → نعرض حالته بدل خطأ غامض
      if (/موجود|duplicate|23505|409/i.test(msg)) { showPending(); return; }
      toast(safeMsg(err));
      busy(btn, false);
    }
  });
}

/**
 * متابعة حالة طلب الانضمام وأنا واقف على «طلبك مستني».
 * اتقبل → الشاشة تتحول للغرفة لوحدها (كان لازم reload، وده محرج لو الصاحب
 * قبِل قدام الطالب). اترفض → رسالة واضحة بدل انتظار للأبد.
 * قراءة خفيفة كل 4 ثواني، وبتقف أول ما الحالة تتحدد أو الشاشة تتقفل.
 */
function watchMyRequest(root, ctx, sessionId) {
  if (ctx.myRequest !== 'pending') return null;
  let stopped = false;
  let iv = null;
  const stop = function () {
    stopped = true;
    if (iv) { clearInterval(iv); iv = null; }
    document.removeEventListener('visibilitychange', onVis);
  };
  const tick = async function () {
    if (stopped || document.visibilityState === 'hidden') return;
    const st = await myRequest(sessionId).catch(function () { return null; });
    if (stopped) return;
    if (st === 'accepted') { stop(); ctx.reload(); return; }   // بقى عضو: الغرفة بالشات
    if (st === 'rejected' || st === 'none') {
      // الصاحب لما بيرفض، صف الطلب بيتشال خالص فالقراءة بترجع none —
      // لازم نتأكد الأول إننا مش بقينا أعضاء (يعني اتقبل في نفس اللحظة) قبل ما نقول اترفض.
      const own = await myMembership(sessionId).catch(function () { return null; });
      if (stopped) return;
      if (own) { stop(); ctx.reload(); return; }
      stop();
      // الرفض بيشيل صف الطلب، فمفيش حالة نقراها بعد كده — بنحفظها عشان
      // الشاشة تعرض «الطلب اترفض» بعد إعادة الرسم بدل فورم فاضي.
      try { sessionStorage.setItem('sesh.rej:' + sessionId, '1'); } catch (e) {}
      ctx.rejectedRequest = true;
      ctx.reload();
    }
  };
  const onVis = function () { if (document.visibilityState === 'visible') tick(); };
  document.addEventListener('visibilitychange', onVis);
  iv = setInterval(tick, 4000);
  return stop;
}

/**
 * شاشة الضيف: العنوان والصاحب وزرار طلب الانضمام وبس — من غير شات ولا أعضاء.
 * الغريب مالوش صف في sessions، فكل اللي بنعرفه جاي من peek_session.
 */
export function guestView(ctx, sessionId) {
  const p = ctx.peek || {};
  const head = '<div class="page page--plain">' +
    '<div class="section">' + esc(t('session.guestTitle')) + '</div>' +
    '<h1 class="room-title">' + esc(p.title || '') + '</h1>' +
    (p.owner_name ? '<div class="state-note">' + esc(t('session.ownerLine', { name: p.owner_name })) + '</div>' : '') +
    '</div>';
  const action = ctx.myRequest === 'pending'
    ? '<div class="state-note">' + esc(t('session.pending')) + '</div>'
    : entryBlock(ctx, false);
  return {
    html: head + action,
    mount: function (root) {
      bindJoinForm(root, ctx, sessionId);
      return watchMyRequest(root, ctx, sessionId);
    }
  };
}
