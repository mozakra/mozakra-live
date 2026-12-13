/**
 * تجهيز بيانات كل شاشة: بتحمّل اللي الشاشة محتاجاه من طبقة الداتا،
 * وبترجع سياق واحد { data + view + reload }.
 */
import { listUpcoming, listClosures, getSession, listMembers, listRequests, myRequest, cachedRoom, saveRoom, myMembership, peekSession, closureOf } from '../data/sessions.js';
import { listFiles, getFile, ratingOf, listRecordings } from '../data/library.js';
import { myStats } from '../data/stats.js';
import * as home from './screens/home.js';
import * as sessions from './screens/sessions.js';
import * as newSession from './screens/new-session.js';
import * as room from './screens/room.js';

/** هل اتقال لي إن طلبي اترفض في الجلسة دي؟ (الرفض بيشيل صف الطلب) */
function wasRejected(sessionId) {
  try { return sessionStorage.getItem('sesh.rej:' + sessionId) === '1'; } catch (e) { return false; }
}
import * as library from './screens/library.js';
import * as upload from './screens/upload.js';
import * as fileScreen from './screens/file.js';
import * as profile from './screens/profile.js';
import { goneView, unavailableView, missingView } from './screens/gone.js';
import { listDepartments } from '../data/catalog.js';
import { t } from './i18n.js';
import { go } from '../lib/nav.js';

// أحدث أعضاء/طلبات/طلبي من الداتابيز لكل جلسة — في الذاكرة بس (مش في الكاش).
// لازم يكون على مستوى الموديول: لو اتعمل جوه buildCtx بيرجع فاضي كل رندر ويحصل لوب.
const freshRoom = {};

/**
 * تسخين بيانات الرئيسية: الجلسات والأرقام والملفات والأقسام والتسجيلات.
 * كلها مستقلة عن الملف الشخصي والشجرة، فبنبدأها من غير ما نستنى الموجة الأولى.
 */
export function warmHome() {
  listUpcoming().catch(function () {});
  myStats().catch(function () {});
  listFiles({}).catch(function () {});
  listDepartments().catch(function () {});
  listRecordings().catch(function () {});
}

/** حماية من حلقات الرندر: فاصل 1500ms بين أي إعادتي رسم كاملتين على مستوى التطبيق */
let lastReload = 0;

/** سياق أساسي: المستخدم + إعادة التحميل + تفكيك الاشتراكات */
export function baseCtx(me, extra) {
  const ctx = {
    me: me,
    reload: function () {
      const now = Date.now();
      if (now - lastReload < 1500) return;   // طلب رندر أسرع من كده = حلقة، بيترمي
      lastReload = now;
      window.dispatchEvent(new Event('mozakra:render'));
    },
    reloadTree: function () { window.dispatchEvent(new Event('mozakra:refresh-tree')); },
    onLeave: function (fn) { ctx._cleanup.push(fn); },
    _cleanup: []
  };
  return Object.assign(ctx, extra || {});
}

/** يبني سياق الشاشة المطلوبة حسب المسار */
export async function buildCtx(r, me, tree) {
  if (r.name === 'sessions') {
    // تابين جوه نفس الصفحة: «شغالة» (closed_at is null) و«خلصت» (من session_closures)
    const done = r.query.get('tab') === 'done';
    let ctx;
    if (done) {
      ctx = baseCtx(me, { sessions: [], closures: await listClosures(), tab: 'done' });
    } else {
      const live = await listUpcoming();
      // مفيش جلسة شغالة؟ بنجيب السجل كمان، عشان الشاشة الفاضية تقول
      // «عندك جلسات خلصت» بدل ما الحساب يبان فاضي وهو عنده تاريخ.
      const past = live.length ? [] : await listClosures().catch(function () { return []; });
      ctx = baseCtx(me, { sessions: live, closures: past, tab: '' });
    }
    ctx.view = sessions.listView(ctx);
    return ctx;
  }
  if (r.name === 'new') {
    const depts = await listDepartments();
    const ctx = baseCtx(me, { tree: tree, departments: depts });
    ctx.view = newSession.newView(ctx);
    return ctx;
  }
  if (r.name === 'library') {
    const q = r.query.get('q') || '';
    const subjectId = r.query.get('subject') || '';
    // التلاتة مستقلين: بالتوازي بدل ما يستنوا بعض (كان 3 رحلات ورا بعض)
    const all = await Promise.all([
      listFiles({ search: q, subjectId: subjectId }),
      listRecordings(),
      listDepartments()
    ]);
    const files = all[0], recs = all[1], depts = all[2];
    const ctx = baseCtx(me, {
      tree: tree, q: q, subjectId: subjectId, files: files, recordings: recs, departments: depts
    });
    ctx.search = function (text, subj) {
      const parts = [];
      if (text) parts.push('q=' + encodeURIComponent(text));
      if (subj) parts.push('subject=' + subj);
      go('#/library' + (parts.length ? '?' + parts.join('&') : ''));
    };
    ctx.view = library.view(ctx);
    return ctx;
  }
  if (r.name === 'upload') {
    // الأقسام محتاجة لفلتر الرفع (قسم ← سنة ← ترم ← مادة)
    const ctx = baseCtx(me, { tree: tree, departments: await listDepartments() });
    ctx.view = upload.uploadView(ctx);
    return ctx;
  }
  if (r.name === 'file') {
    const both = await Promise.all([getFile(r.id), ratingOf(r.id)]);
    if (!both[0]) {
      // الملف مش موجود (اتمسح أو اللينك قديم): شاشة عربي واضحة، مفيش أي تفاصيل تقنية
      const miss = baseCtx(me, {});
      miss.view = missingView('d.fileGone', 'd.fileGoneNote', '#/library', t('d.backLibrary'));
      return miss;
    }
    const ctx = baseCtx(me, { file: both[0], rating: both[1] });
    ctx.view = fileScreen.view(ctx, r.id);
    return ctx;
  }
  if (r.name === 'history') {
    // صفحة قراءة فقط لجلسة مقفولة: نفس الغرفة بس من غير أي إدخال
    let hs = null;
    try { hs = await getSession(r.id); } catch (e) { hs = null; }
    if (!hs || !hs.closed_at) {
      const v = missingView('d.sessionMissing', 'd.sessionMissingNote', '#/sessions?tab=done', t('nav.sessions'));
      const c = baseCtx(me, {});
      c.view = v;
      return c;
    }
    const ms = await listMembers(r.id).catch(function () { return []; });
    // القراءة مسموحة لصاحب الجلسة، ولأي حد ليه صف عضوية — حتى لو خرج (left_at)،
    // لأن التطبيق بيوعده إن الجلسة بقت في سجله.
    let wasMember = (ms || []).some(function (x) { return x.user_id === me.id; });
    if (!wasMember && hs.owner_id !== me.id) {
      const own = await myMembership(r.id).catch(function () { return null; });
      wasMember = Boolean(own);
    }
    if (hs.owner_id !== me.id && !wasMember) {
      const c = baseCtx(me, {});
      c.view = missingView('d.sessionMissing', 'd.sessionMissingNote', '#/sessions?tab=done', t('nav.sessions'));
      return c;
    }
    // أسماء الأعضاء: بروفايل أي حد غيرك مقروء لك من السيرفر إلا لو انت في جلسة معاه،
    // فبناخد الاسم من صف طلبه (الدالة بترجع المقبول والمعلّق مع الاسم) لو البروفايل جه null.
    if (hs.owner_id === me.id || me.role === 'admin') {
      await listRequests(r.id).catch(function () { return []; });
    }
    // الدقايق المحسوبة بتيجي من صف السجل نفسه، مش من ذاكرة المتصفح
    const cl = await closureOf(r.id).catch(function () { return null; });
    const c = baseCtx(me, {
      session: hs, members: ms || [], requests: [], myRequest: null,
      closed: true, readonly: true
    });
    c.closure = cl;
    c.view = room.view(c, r.id);
    return c;
  }
  if (r.name === 'session') {
    // الغرفة بتفتح من آخر لقطة محفوظة فوراً، والتحديث بيحصل في الخلفية
    const snap = cachedRoom(r.id);
    if (snap) {
      // أول رسم من اللقطة، وبعدين من آخر قراءة من الداتابيز لو موجودة في الذاكرة
      const f = freshRoom[r.id] || { members: [], requests: [], myRequest: null };
      const c = baseCtx(me, {
        session: snap.session, members: f.members, requests: f.requests,
        myRequest: f.myRequest, closed: Boolean(snap.session.closed_at)
      });
      c.view = room.view(c, r.id);
      c.refresh = function () {
        // الأعضاء والطلبات وطلبي بيتجابوا من الداتابيز كل مرة — مش من اللقطة.
        // اللقطة كانت بتمنع نداء session_requests خالص، فالمالك مكانش بيشوف طلبات جديدة.
        return Promise.all([
          getSession(r.id).catch(function () { return null; }),
          listMembers(r.id).catch(function () { return []; }),
          listRequests(r.id).catch(function () { return []; }),
          myRequest(r.id).catch(function () { return null; })
        ]).then(function (res) {
          if (!res[0]) return 'gone';
          saveRoom(r.id, { session: res[0] });   // اللقطة: الجلسة بس
          const before = { m: c.members || [], r: c.requests || [], q: c.myRequest || null };
          c.members = res[1] || [];
          c.requests = res[2] || [];
          c.myRequest = res[3] || null;
          freshRoom[r.id] = { members: c.members, requests: c.requests, myRequest: c.myRequest };
          const changed = JSON.stringify(res[0]) !== JSON.stringify(snap.session) ||
            JSON.stringify(c.members) !== JSON.stringify(before.m) ||
            JSON.stringify(c.requests) !== JSON.stringify(before.r) ||
            JSON.stringify(c.myRequest) !== JSON.stringify(before.q);
          return changed ? 'changed' : 'same';
        });
      };
      return c;
    }
    let s = null;
    try { s = await getSession(r.id); } catch (e) { s = null; }
    if (!s) {
      // 0051: الغريب مالوش صف مقروء في sessions — بنسأل peek_session عن العنوان
      // والصاحب، فالشاشة تعرض «اطلب انضمام» بدل ما تقول له الجلسة اتقفلت.
      const peek = await peekSession(r.id).catch(function () { return null; });
      if (peek && !peek.is_closed) {
        const mine = await myRequest(r.id).catch(function () { return null; });
        const g = baseCtx(me, { peek: peek, myRequest: mine, rejectedRequest: wasRejected(r.id) });
        g.view = room.guestView(g, r.id);
        return g;
      }
      // مقفولة فعلًا (peek قالت كده) → رسالة الإقفال
      if (peek && peek.is_closed) {
        const gone = baseCtx(me, {});
        gone.view = goneView();
        return gone;
      }
      // peek رجعت null: يعني مش عارفين حالة الجلسة (مش بالضرورة إنها اتقفلت).
      // «الجلسة دي اتقفلت» هنا كانت بتكدب على المستخدم، فبقيت رسالة محايدة.
      const unknown = baseCtx(me, {});
      unknown.view = unavailableView();
      return unknown;
    }
    const rest = await Promise.all([
      listMembers(r.id),
      myRequest(r.id),
      // الطلبات بتتجاب للمالك والأدمن بس: دالة session_request_names بترفض غيرهم
      // بـ400 «owner only»، والاستعلام الاحتياطي مش بيرجع حاجة لهم أصلًا.
      (s.owner_id === me.id || me.role === 'admin')
        ? listRequests(r.id).catch(function () { return []; })
        : Promise.resolve([])
    ]);
    const ctx = baseCtx(me, {
      session: s, members: rest[0], myRequest: rest[1], requests: rest[2],
      rejectedRequest: wasRejected(r.id),
      closed: Boolean(s.closed_at)
    });
    // لقطة للفتحة الجاية: الجلسة بس (الأعضاء والطلبات بيتقرأوا من الداتابيز كل مرة)
    saveRoom(r.id, { session: s });
    ctx.view = room.view(ctx, r.id);
    return ctx;
  }
  if (r.name === 'profile') {
    const both = await Promise.all([myStats(), listDepartments()]);
    const ctx = baseCtx(me, { tree: tree, stats: both[0], departments: both[1] });
    ctx.view = profile.view(ctx);
    return ctx;
  }
  if (r.name === 'admin') {
    // لوحة الأدمن مش بتفتح في أول ثانية: بنحمّلها عند الطلب بس
    const [admin, data] = await Promise.all([
      import('./screens/admin.js'),
      import('../data/admin.js')
    ]);
    const tab = r.query.get('tab') || 'stats';
    const add = r.query.get('add') || '';
    const ctx = baseCtx(me, { tree: tree, tab: tab, add: add });
    if (me.role === 'admin') {
      const jobs = [data.adminStats()];
      if (tab === 'stats') jobs.push(data.adminOverview());
      if (tab === 'users' || tab === 'requests') jobs.push(data.adminUsersPage({ status: tab === 'requests' ? 'pending' : null }).then(function (p) { return p.rows; }));
      if (tab === 'files') jobs.push(data.adminFiles());
      if (tab === 'sessions') jobs.push(data.adminSessions());
      if (tab === 'tree') jobs.push(listDepartments());
      const out = await Promise.all(jobs);
      ctx.stats = out[0];
      if (tab === 'stats') ctx.overview = out[1];
      if (tab === 'users' || tab === 'requests') ctx.users = out[1];
      if (tab === 'files') ctx.allFiles = out[1];
      if (tab === 'sessions') ctx.allSessions = out[1];
      if (tab === 'tree') ctx.departments = out[1];
    }
    ctx.view = admin.view(ctx);
    return ctx;
  }
  // الشاشة بتترسم على طول بمكان محجوز للكارت، والجلسات والإحصاءات بعد الرسم.
  const ctx = baseCtx(me, { sessions: null, stats: null, files: [], filesCount: 0, tree: tree });
  ctx.view = home.view(ctx);
  ctx.hydrate = function () {
    return Promise.all([listUpcoming(), myStats(), listFiles({})]).then(function (r) {
      ctx.sessions = r[0] || [];
      ctx.stats = r[1];
      ctx.files = r[2] || [];
      ctx.filesCount = ctx.files.length;
      return ctx;
    }).catch(function () { return ctx; });
  };
  return ctx;
}
