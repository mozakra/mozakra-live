/**
 * الرئيسية: شريط ليموني فوق، رقم الجلسات الشغالة، صفوف الجلسات، وشريط أكشن تحت.
 * لو مفيش جلسات خالص: نفس اللغة بس برقم 00 وثلاث بدايات سريعة (تصميم 03).
 * كل رقم هنا من الداتابيز، ومفيش أي بيانات وهمية.
 */
import { esc, qs, metaHtml } from '../dom.js';
import { lineHtml } from '../../lib/lines.js';
import { t } from '../i18n.js';
import { band, head, bigNum, sessionRow, num, actionBar, ctaBar } from '../design.js';
import { clock, untilLabel, duration, streakText, relDay, countOf } from '../../lib/format.js';
import { liveNow } from '../../data/live.js';
import { fileIcon, downloadIcon } from '../fileicon.js';
import { go } from '../../lib/nav.js';

/** تحية حسب الوقت + اسم الطالب (صباح الخير قبل الضهر، مساء الخير بعده) */
function greeting(ctx) {
  const h = new Date().getHours();
  // أول اسم بس: الاسم الكامل بيتقطع في نصه بالـellipsis وبيبان مكسور
  // لو الاسم مخزّن كإيميل (حصل في حسابات قديمة) بناخد الجزء اللي قبل @ بس
  const rawName = String((ctx.me && ctx.me.full_name) || '').trim();
  const nm = (rawName.indexOf('@') > -1 ? rawName.split('@')[0] : rawName).split(/\s+/)[0] || '';
  // قبل 12 صباح، 12-17 نهار، بعد 17 مساء
  const key = h >= 5 && h < 12 ? 'd.goodMorning' : (h < 17 ? 'd.goodAfternoon' : 'd.goodEvening');
  const base = t(key);
  return nm ? base + ' يا ' + nm : base;
}

/** رقم بصيغة 01/02 */
function pad(n) { return String(n).padStart(2, '0'); }

/** وقت نهاية الجلسة بنفس حساب الداتابيز */
export function endsAt(s) {
  const total = s.periods * s.period_minutes + Math.max(s.periods - 1, 0) * s.break_minutes;
  return new Date(s.starts_at).getTime() + total * 60000;
}

/** هل الجلسة شغالة دلوقتي؟ */
/**
 * ترتيب المرشحين: جلسة صاحب الحساب الأول دايمًا.
 * قبل كده الكارت والشريط كانوا بياخدوا أول جلسة في القايمة، والروم بتجيب جلسات
 * الكوهورت كمان — فكان ممكن تظهر جلسة حد تاني على لوحة المستخدم.
 */
/** جلسة خلصت: مقفولة، أو وقتها عدّى — مش بتظهر في الشريط ولا في الكارت */
function isDone(s) {
  if (!s) return true;
  if (s.closed_at) return true;
  return Date.now() > endsAt(s);
}

function mineFirst(list, ctx) {
  const me = (ctx.me && ctx.me.id) || '';
  const open = list.filter(function (s) { return !isDone(s); });
  const own = open.filter(function (s) { return s.owner_id === me; });
  const others = open.filter(function (s) { return s.owner_id !== me; });
  return { own: own, others: others, all: own.concat(others) };
}

export function isLive(s) {
  // الموقوفة مؤقتًا مش شاغلة دلوقتي: بتظهر للناس «في الانتظار» لحد ما تكمّل
  if (s.paused_at) return false;
  return Date.now() >= new Date(s.starts_at).getTime() && Date.now() <= endsAt(s);
}

/** ساعات ودقايق بالعربي: «14 ساعة و20 دقيقة» (أرقام لاتيني) */
export function hoursLabel(minutes) {
  return duration(minutes);
}

/** تفاصيل الفترات بالعربي الصريح */
export function detailsOf(s) {
  // فترة واحدة: «فترة واحدة، 25 دقيقة» بدل «×» اللي بتتقري عملية حسابية
  const sep = s.periods > 1 ? ' × ' : '، ';
  const parts = [countOf(s.periods, 'period') + sep + countOf(s.period_minutes, 'minute')];
  if (s.break_minutes) parts.push(t('d.breakWord', { n: duration(s.break_minutes) }));
  return parts.join(' · ');
}

/** صف جلسة موحّد */
export function sessionRowOf(s, i, short) {
  const live = isLive(s);
  const closed = Boolean(s.closed_at) || Date.now() > endsAt(s);
  return sessionRow({
    href: '#/session/' + s.id,
    clock: clock(s.starts_at),
    title: s.title,
    // سطر الفترات: بيتقفل لو القيمة ناقصة، وبيفضل سطر واحد جوه الكارت
    details: short ? [countOf(s.periods, 'period') + (s.periods > 1 ? ' × ' : '، ') +
      countOf(s.period_minutes, 'minute')].filter(Boolean).join('') : detailsOf(s),
    who: (s.profiles && s.profiles.full_name) || '',
    // الهدف مبيتكررش لو هو نفسه عنوان الجلسة
    goal: (s.goal && s.goal.trim() !== String(s.title || '').trim()) ? s.goal : '',
    inlineStatus: Boolean(short),
    // تلات حالات مختلفة: موقوفة مؤقتًا / لسه ما بدأتش (في الانتظار) / شغالة دلوقتي
    status: live ? 'live' : (closed ? 'off' : 'soon'),
    statusText: closed ? t('d.closedNow')
      : s.paused_at ? t('d.statusPaused')
      : live ? t('d.statusLive')
      : t('d.statusWaiting')
  });
}

/** كارت جلسة (بتستخدمه شاشة الجلسات) */
export function sessionCard(s) {
  return sessionRow(s, 1);
}

/** مواد المستخدم من الدفعة المسجلة في بروفايله */
function mySubjects(ctx) {
  const year = (ctx.tree || []).filter(function (y) { return y.id === (ctx.me || {}).year_id; })[0];
  if (!year) return [];
  const out = [];
  (year.terms || []).forEach(function (term) {
    (term.subjects || []).forEach(function (sub) { out.push({ id: sub.id, label: sub.name }); });
  });
  return out;
}

/**
 * نص الشريط العلوي: تلات حالات مختلفة — شغالة دلوقتي / موقوفة مؤقتًا / مستنيك.
 * الكارت والشريط والعداد كلهم بيقروا نفس القايمة ونفس الحالات.
 */
function bandTextFor(list, ctx) {
  const order = mineFirst(list, ctx);
  const liveOne = order.own.filter(isLive)[0] || order.others.filter(isLive)[0];
  const pausedOne = order.own.filter(function (s) { return s.paused_at; })[0] ||
    order.others.filter(function (s) { return s.paused_at; })[0];
  const nextOne = order.own.filter(function (s) { return !isLive(s) && !s.paused_at; })[0] ||
    order.others.filter(function (s) { return !isLive(s) && !s.paused_at; })[0];
  const head = function (s) { return s.title ? s.title + ' · ' : ''; };
  if (liveOne) return head(liveOne) + t('home.bandLive',
    { t: duration(Math.max(1, Math.round((endsAt(liveOne) - Date.now()) / 60000))) });
  if (pausedOne) return head(pausedOne) + t('home.bandPaused');
  if (nextOne) return head(nextOne) + t('home.bandWaiting', { time: clock(nextOne.starts_at) });
  return t('home.bandNone');
}

/** كارت الجلسة الشغالة أو الجاية — واحد بس */
function nowOrNext(list, ctx) {
  const order = mineFirst(list, ctx);
  // جلستي أنا الأول دايمًا: الموقوفة، وبعدين الشغالة، وبعدين الجاية — وبعد كده بتاعة غيري
  const ownPick = order.own.filter(function (s) { return s.paused_at; })[0] ||
    order.own.filter(isLive)[0] || order.own[0];
  const otherPick = order.others.filter(isLive)[0] || order.others[0];
  const live = ownPick || otherPick;
  const next = null;
  const s = live || next;
  if (!s) {
    return '<div class="state-b nowslot-empty" style="text-align:right">' + esc(t('d.noSessions')) + '</div>';
  }
  return '<div class="nowcard">' + sessionRowOf(s, 0, true) + '</div>';
}

/**
 * مكان الكارت قبل ما الجلسات توصل: نفس ارتفاع الكارت الحقيقي،
 * فاللي يظهر بعدين ميزحش حاجة (CLS = 0) والشاشة متنطش.
 */
function nowSkeleton() {
  return '<div class="nowcard nowcard-skel" aria-busy="true">' +
      '<div class="skl-line skl-line-t"></div><div class="skl-line skl-line-m"></div>' +
    '</div>';
}

/** هيكل مكان رقم "الأسبوع ده" قبل ما الإحصاءات توصل (المساحة محجوزة في CSS) */
function skelWeek() {
  return '<span class="skl-line skl-week" aria-hidden="true"></span>';
}

/** آخر ملفات اترفعت في المكتبة */
function latestFiles(ctx) {
  const files = (ctx.files || []).slice(0, 3);
  if (!files.length) return '';
  return '<div class="section">' + esc(t('d.latestFiles')) + '</div>' +
    files.map(function (f) {
      const sub = f.subjects ? f.subjects.name : '';
      return '<a class="frow2" href="#/file/' + esc(f.id) + '">' +
        '<span class="ftype">' + fileIcon(f.mime_type) + '</span>' +
        '<span class="fb"><span class="ft">' + esc(f.title) + '</span>' +
          metaHtml([sub, relDay(f.created_at)]) + '</span>' +
        '<span class="fopen" aria-hidden="true">' + downloadIcon() + '</span></a>';
    }).join('');
}

/** آخر نشاط: آخر جلسة خلصت */
function lastActivity(ctx) {
  const last = ctx.stats && ctx.stats.last;
  if (!last) return '';
  return '<div class="section">' + esc(t('d.lastActivity')) + '</div>' +
    '<div class="actrow"><span class="actt">' + esc(last.title) + '</span>' +
      // المدة بتظهر بس لو الحزمة رجّعت عدد الفترات (مش مطلوبة في آخر نشاط)
      '<span class="actm">' + esc([relDay(last.starts_at),
        last.periods ? duration(last.periods * last.period_minutes) : '']
        .filter(Boolean).join(' · ')) + '</span></div>';
}

/** جملة «بعد انقطاع»: بتظهر لو آخر جلسة كانت من ٣ أيام أو أكتر */
function gapLine(ctx) {
  const last = ctx.stats && ctx.stats.last;
  if (!last || !last.starts_at) return '';
  const days = (Date.now() - new Date(last.starts_at).getTime()) / 86400000;
  if (days < 3) return '';
  return lineHtml('after_gap', ctx.me && ctx.me.full_name, 'gap:' + String(last.starts_at).slice(0, 10));
}

/** الرئيسية = نظرة عامة: الهدف، الجلسة الشغالة/الجاية، موادك، وزرار واحد */
export function view(ctx) {
  const list = ctx.sessions || [];
  const loaded = Boolean(ctx.sessions);
  const live = list.filter(isLive).length;
  const statsReady = Boolean(ctx.stats);
  const stats = ctx.stats || { weekMinutes: 0, goalHours: 20, hours: 0, streak: 0 };
  const week = stats.weekMinutes || 0;
  const subs = mySubjects(ctx);
  const flame = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">' +
    '<path d="M12 2c3 4 6 6 6 10a6 6 0 1 1-12 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 1-6 2-9z"/></svg>';
  const streak = (ctx.stats && ctx.stats.streak) || 0;

  // الشريط العلوي بيفرّق بين تلات حالات: جلسة شغالة، جلسة جاية، ومفيش حاجة خالص.
  // قبل كده كان بيقول «مفيش جلسة شغالة» وانت عندك جلسة بعد نص ساعة، وده كان بيقرأ كأنه فاضي.
  const bandText = bandTextFor(list, ctx);


  // قسم/سنة ناقصين؟ كارت واضح فوق كل حاجة، ويختفي أول ما يتعبّوا
  const needsSetup = Boolean(ctx.me) && (!ctx.me.department_id || !ctx.me.year_id);
  const setupCard = needsSetup
    ? '<div class="setup-card"><div class="setup-t">' + esc(t('d.setupTitle')) + '</div>' +
        '<div class="setup-b">' + esc(t('d.setupBody')) + '</div>' +
        '<button type="button" class="btn-lemon setup-cta" data-setup="1">' +
          '<span class="sc-long">' + esc(t('d.setupCta')) + '</span>' +
          '<span class="sc-short">' + esc(t('d.setupCtaShort')) + '</span></button></div>'
    : '';
  const html = '<div class="page home">' +
    setupCard +
    band([bandText]) +
    // سطر «بيدرسوا» مالوش معنى لو مفيش جلسة مفتوحة أصلاً: الشريط فوق بيقولها
    '<div class="livebar"' + (loaded && live === 0 ? ' hidden' : '') + '>' +
      '<span class="flame">' + flame + '</span>' +
      '<span id="live-count">' + esc(loaded ? t('d.studyingNone') : t('d.liveLoading')) + '</span>' +
      '<span class="live-dot" hidden></span></div>' +
    // على الديسكتوب العمود بيتقسم نصين: الحالة والجلسة يمين، والمواد وآخر حركة شمال
    '<div class="home-col home-col--a">' +
    '<div class="headrow">' +
      head('', greeting(ctx), { cls: 'one-line' }) +
      '<span data-week>' + (statsReady ? bigNum(hoursLabel(week), t('d.thisWeek'), 'txt') : skelWeek()) + '</span>' +
    '</div>' +
    gapLine(ctx) +
    // العنوان بيظهر بس لما يبقى تحته حاجة فعلية
    ((loaded && !list.length) ? '' : '<div class="section">' + esc(t('d.nowOrNext')) + '</div>') +
    '<div data-nowslot>' + (loaded ? nowOrNext(list, ctx) : nowSkeleton()) + '</div>' +
    '</div>' +
    '<div class="home-col home-col--b">' +
    '<div class="section">' + esc(t('d.yourSubjects')) + '</div>' +
    (subs.length ? '<div class="chiprow">' + subs.slice(0, 10).map(function (s) {
      return '<a class="chip" href="#/library?subject=' + esc(s.id) + '">' + esc(s.label) + '</a>';
    }).join('') + '</div>' :
      '<div class="state-note">' + esc(t('d.noSubjects')) + '</div>') +
    '<div data-tail>' + latestFiles(ctx) + lastActivity(ctx) + '</div>' +
    '</div>' +
    (streak ? '<div class="streakrow"><span class="flame">' + flame + '</span>' +
      esc(streakText(streak)) + '</div>' : '') +
    ctaBar(t('d.startOne'), '#/new') +
    '</div>';
  return {
    html: html,
    mount: function (root) {
      // الكارت بيفتح تعديل الحساب على طول
      const setupBtn = root.querySelector('[data-setup]');
      if (setupBtn) setupBtn.addEventListener('click', function () {
        try { sessionStorage.setItem('sesh.openEdit', '1'); } catch (e) {}
        go('#/profile');
      });
      const el = root.querySelector('#live-count');
      // فشل التحميل: منكتبش «مفيش حد بيدرس» — دي بتقرا كأن الداتا ضاعت
      function paintError() {
        if (el) el.textContent = t('d.liveUnknown');
        const d0 = root.querySelector('.live-dot');
        if (d0) d0.hidden = true;
        const b0 = root.querySelector('.livebar');
        if (b0) b0.hidden = false;
      }
      function paint(v) {
        // عدّاد شخصي: السيرفر بيرجّع عدد اللي في جلساتي (بقى شخصي في 0058)،
        // ولو الرقم مش موجود بنحسبه من جلستاتي المحمّلة. قبل كده كان بيقرا
        // ctx.sessions قبل ما تحمّل، فكان بيفضل صفر وجلسة شغالة على الشاشة.
        // العدّاد من نفس القايمة اللي الكارت والشريط بيقروا منها، فمستحيل يختلفوا.
        // عدّاد السيرفر بيعدّ الجلسة «شغالة» طول ما closed_at فاضي حتى لو وقتها خلص.
        const n = (ctx.sessions || []).filter(isLive).length;
        // الجلسات المفتوحة حاجة، واللي جوه الجلسات حاجة تانية: صفر لازم يتقال بالكلام
        if (el) el.textContent = n === 0 ? t('d.studyingNone')
          : (n === 1 ? t('d.studyingOne') : t('d.studyingNow', { n: n }));
        // النقطة الخضراء معناها "فيه نشاط دلوقتي": مبتظهرش والرقم صفر
        const dot = root.querySelector('.live-dot');
        if (dot) dot.hidden = !(n > 0);
        // فيه حد جوه؟ يبقى السطر يظهر حتى لو الجلسات اتأخرت في التحميل
        const bar = root.querySelector('.livebar');
        if (bar && n > 0) bar.hidden = false;
      }
      if (typeof ctx.hydrate === 'function') {
        ctx.hydrate().then(function () {
          const w = qs('[data-week]', root);
          const tl = qs('[data-tail]', root);
          if (w) w.innerHTML = bigNum(hoursLabel(ctx.stats.weekMinutes || 0), t('d.thisWeek'), 'txt');
          if (tl) tl.innerHTML = latestFiles(ctx) + lastActivity(ctx);
          // الكارت الحقيقي بدل المحجوز
          const slot = qs('[data-nowslot]', root);
          if (slot && ctx.sessions) slot.innerHTML = nowOrNext(ctx.sessions, ctx);
          // بعد التحميل: نعيد رسم العدّاد كمان عشان يقرا القايمة اللي وصلت
          liveNow().then(paint).catch(function () {});
          const bandEl = qs('.topband', root);
          if (bandEl) bandEl.innerHTML = '<span>' + esc(bandTextFor(ctx.sessions || [], ctx)) + '</span>';
        }, function () { paintError(); });
      }
      liveNow().then(paint).catch(function () {});
      // بدل قناة realtime على كل الجلسات: نداء واحد كل دقيقة (أرخص بكتير على السيرفر)
      const poll = setInterval(function () {
        if (document.hidden) return;
        liveNow().then(paint).catch(function () {});
      }, 60000);
      const stop = function () { clearInterval(poll); };
      return function () { if (stop) stop(); };
    }
  };
}
