/**
 * الجلسات: القايمة الكاملة بس، مع بحث سريع و٣ شيبس (الكل / شغالة دلوقتي / النهاردة).
 * البحث والفلترة والترقيم كلهم على السيرفر (PostgREST): الجدول الكبير مابيتنزّلش
 * للعميل، والصفحة بتيجي ٢٤ صف و«حمّل أكتر» بتجيب اللي بعدها.
 * إعادة الرسم بتلمس القايمة والأرقام بس — خانة البحث بتفضل زي ما هي عشان الكتابة
 * ماتتقطعش ولا الكيبورد يتقفل.
 */
import { esc, safeMsg } from '../dom.js';
import { t12 } from '../../lib/format.js';
import { t } from '../i18n.js';
import { subscribeAll } from '../../data/live.js';
import { band, head, fab, bigNum } from '../design.js';
import { isLive, sessionRowOf } from './home.js';
import { mountShare, shareIcon } from '../share.js';
import { hideClosure, searchSessions } from '../../data/sessions.js';
import { toast } from '../components.js';

const PAGE = 24;   // صفوف الصفحة الواحدة
const state = {
  q: '',          // نص البحث زي ما المستخدم كتبه
  quick: '',      // '' | live | today
  rows: [],       // الصفوف المحمّلة لحد دلوقتي
  total: 0,       // عدد النتايج الكلي على السيرفر
  live: 0,        // عدد الجلسات الشغالة دلوقتي
  other: 0,       // نفس البحث من غير الفلتر: لو > 0 يبقى الفلتر هو سبب الفراغ
  busy: false,
  seq: 0          // رقم الطلب: الرد القديم بيتجاهل
};

/** شيب البحث النشط بلابل عربي */
function quickLabel() {
  if (state.quick === 'live') return t('d.statusLive');
  if (state.quick === 'today') return t('d.today');
  return t('d.all');
}

/** الصفوف المعروضة: «شغالة» بيتأكد بالحساب في المتصفح (السيرفر ضيّق على آخر 8 ساعات) */
function visible() {
  return state.quick === 'live' ? state.rows.filter(isLive) : state.rows;
}

/** شريط البحث */
function searchBar() {
  return '<div class="searchbar">' +
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>' +
    '<input type="search" id="sess-q" value="' + esc(state.q) + '" placeholder="' + esc(t('d.searchSessions')) + '">' +
    '</div>';
}

/** ٣ شيبس سريعة */
function quickChips() {
  const items = [
    { id: '', label: t('d.all') },
    { id: 'live', label: t('d.statusLive') },
    { id: 'today', label: t('d.today') }
  ];
  return '<div class="chips">' + items.map(function (it) {
    return '<button type="button" class="chip' + (state.quick === it.id ? ' on' : '') +
      '" data-quick="' + esc(it.id) + '">' + esc(it.label) + '</button>';
  }).join('') + '</div>';
}

/** كيكر التاريخ بالعربي: الجمعة 11 ديسمبر · 02:07 (أرقام لاتينية) */
function dateKicker() {
  const d = new Date();
  const day = d.toLocaleDateString('ar-EG', { weekday: 'long' });
  const mon = d.toLocaleDateString('ar-EG', { month: 'long' });
  return day + ' ' + d.getDate() + ' ' + mon + ' · ' + t12(d);
}

/** سيجمنت «شغالة / خلصت» — التبديل بلينك عشان التاب يتحفظ في العنوان */
function seg(done) {
  return '<div class="seg" role="tablist">' +
    '<a class="seg-b' + (done ? '' : ' on') + '" role="tab" href="#/sessions">' + esc(t('d.tabLive')) + '</a>' +
    '<a class="seg-b' + (done ? ' on' : '') + '" role="tab" href="#/sessions?tab=done">' + esc(t('d.tabDone')) + '</a>' +
    '</div>';
}

/** الشريط + الرقم — بيتغيّروا لوحدهم مع البحث من غير ما يلمسوا خانة البحث */
function bandHtml() {
  return band([state.live ? t('d.liveCount', { n: state.live }) : t('home.bandNone'),
    t('d.totalCount', { n: state.total })]);
}
function numHtml() {
  return bigNum(String(state.live), t('d.liveAdj')) + head(dateKicker(), t('nav.sessions'));
}

/** الجزء العلوي: «شغالة» = الشريط + الرقم + العنوان + البحث + الشيبس، «خلصت» = السيجمنت + العنوان */
function topHtml(done) {
  if (done) {
    return seg(true) + '<div class="headrow">' + head(dateKicker(), t('history.title')) + '</div>';
  }
  return '<div data-sess-band>' + bandHtml() + '</div>' +
    '<div class="headrow" data-sess-num>' + numHtml() + '</div>' +
    seg(false) + searchBar() + quickChips();
}

/** كيكر وقت الإغلاق: الجمعة 11 ديسمبر · 02:07 */
function stampOf(v) {
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ar-EG', { weekday: 'long' }) + ' ' + d.getDate() + ' ' +
    d.toLocaleDateString('ar-EG', { month: 'long' }) + ' · ' + t12(d);
}

/** صفوف السجل: عنوان الجلسة + وقت الإغلاق + الدقايق المحسوبة */
function doneRowsHtml(rows) {
  if (!rows.length) return '<div class="state-b">' + esc(t('history.empty')) + '</div>';
  return rows.map(function (c) {
    const mins = Number(c.credited_minutes || 0);
    // الصف بيفتح صفحة قراءة فقط للجلسة المقفولة (شات + ملف + أعضاء)
    return '<div class="hrow-wrap">' +
      '<a class="hrow" href="#/history/' + esc(c.session_id || '') + '">' +
        '<div class="hrow-t">' + esc(c.title || '') + '</div>' +
        '<div class="hrow-m">' + esc(stampOf(c.closed_at)) +
          (mins ? ' · ' + esc(t('d.minutesShort', { n: mins })) : '') + '</div>' +
      '</a>' +
      '<button type="button" class="hrow-hide" data-hide="' + esc(c.session_id || '') + '">' +
        esc(t('d.hideRow')) + '</button>' +
      '</div>';
  }).join('');
}

/** الحالة الفاضية: بتقول السبب — البحث، ولا الفلتر، ولا مفيش جلسات أصلاً */
function emptyHtml() {
  const q = state.q.trim();
  if (q && state.other) {
    return '<div class="state-b">' +
      esc(t('d.searchOtherFilter', { n: state.other, q: q, f: quickLabel() })) + '</div>' +
      '<button type="button" class="btn-line" data-clear-quick>' + esc(t('d.searchAll')) + '</button>';
  }
  if (q) return '<div class="state-b">' + esc(t('d.searchEmpty', { q: q })) + '</div>';
  if (state.quick) return '<div class="state-b">' + esc(t('d.noResults')) + '</div>';
  return '<div class="state-b">' + esc(t('d.noSessions')) + '</div>';
}

/** صفوف القايمة + «حمّل أكتر» */
function rowsHtml(ctx) {
  const rows = visible();
  if (!rows.length) return emptyHtml();
  const out = rows.map(function (s) {
    const mine = s.owner_id === ctx.me.id;
    return '<div class="row-share">' + sessionRowOf(s, 0, true) +
      '<div class="row-tools">' +
        '<a class="row-cta" href="#/room/' + esc(s.id) + '">' + esc(mine ? t('d.openRoom') : t('d.joinRoom')) + '</a>' +
        '<button type="button" class="row-share-btn" data-share="' + esc(s.id) + '" aria-label="' + esc(t('d.share')) + '">' +
        shareIcon() + '</button>' +
      '</div></div>';
  }).join('');
  // لسه فيه نتايج على السيرفر: زرار واحد بيجيب اللي بعده
  const more = state.rows.length < state.total
    ? '<button type="button" class="btn-line" data-more>' + esc(t('d.loadMore')) + '</button>' : '';
  return out + more;
}

/** شاشة كل الجلسات — تابين: شغالة / خلصت */
export function listView(ctx) {
  const done = ctx.tab === 'done';
  const html = '<div class="page">' +
    '<div data-sess-top>' + topHtml(done) + '</div>' +
    '<div data-sess-list>' + (done ? doneRowsHtml(ctx.closures || [])
      : '<div class="state-b">' + esc(t('d.searching')) + '</div>') + '</div>' +
    (done ? '' : fab('#/new')) +
    '</div>';

  return {
    html: html,
    mount: function (root) {
      let timer = null;

      /** إعادة رسم الجزء المتغير بس: الأرقام والقايمة */
      function paint() {
        const list = root.querySelector('[data-sess-list]');
        const bandEl = root.querySelector('[data-sess-band]');
        const numEl = root.querySelector('[data-sess-num]');
        if (bandEl) bandEl.innerHTML = bandHtml();
        if (numEl) numEl.innerHTML = numHtml();
        if (list) list.innerHTML = rowsHtml(ctx);
        mountShare(root);
      }

      /** عدّ الجلسات الشغالة دلوقتي (سقف 60 صف — الشغال في نفس اللحظة قليل) */
      function refreshLive() {
        return searchSessions({ q: '', quick: 'live', limit: 60, offset: 0 }).then(function (r) {
          state.live = r.rows.filter(isLive).length;
        }, function () { /* العدّ مش ضروري: الشاشة بتكمل */ });
      }

      /** نفس البحث من غير فلتر: لو رجّع حاجة، الفلتر هو سبب الفراغ */
      function checkOther() {
        state.other = 0;
        if (!state.q.trim() || !state.quick || state.rows.length) return Promise.resolve();
        return searchSessions({ q: state.q, quick: '', limit: 1, offset: 0 }).then(function (r) {
          state.other = r.total;
        }, function () { state.other = 0; });
      }

      /** تحميل صفحة من السيرفر: more=true بيضيف، غير كده بيبدأ من الأول */
      function load(more) {
        const mySeq = ++state.seq;
        state.busy = true;
        const offset = more ? state.rows.length : 0;
        searchSessions({ q: state.q, quick: state.quick, limit: PAGE, offset: offset })
          .then(function (r) {
            if (mySeq !== state.seq) return;   // رد قديم: المستخدم كتب حاجة تانية
            state.rows = more ? state.rows.concat(r.rows) : r.rows;
            state.total = r.total;
            state.busy = false;
            return checkOther();
          })
          .then(function () {
            if (mySeq !== state.seq) return;
            paint();
          })
          .catch(function (e) {
            if (mySeq !== state.seq) return;
            state.busy = false;
            const list = root.querySelector('[data-sess-list]');
            if (list) list.innerHTML = '<div class="state-b">' + esc(safeMsg(e)) + '</div>';
          });
      }

      /** مزامنة شكل الشيبس مع الحالة */
      function syncChips() {
        Array.prototype.forEach.call(root.querySelectorAll('[data-quick]'), function (o) {
          o.classList.toggle('on', o.getAttribute('data-quick') === state.quick);
        });
      }

      function bind() {
        const inp = root.querySelector('#sess-q');
        if (inp) {
          inp.addEventListener('input', function () {
            clearTimeout(timer);
            timer = setTimeout(function () {
              state.q = inp.value;
              load(false);
            }, 220);
          });
          // زرار المسح في input[type=search]
          inp.addEventListener('search', function () {
            clearTimeout(timer);
            state.q = inp.value;
            load(false);
          });
        }
        Array.prototype.forEach.call(root.querySelectorAll('[data-quick]'), function (b) {
          b.addEventListener('click', function () {
            const v = b.getAttribute('data-quick');
            if (v === state.quick) return;   // نفس الاختيار: مفيش داعي لأي شغل
            state.quick = v;
            syncChips();
            load(false);
          });
        });
      }

      // «دوّر في الكل» و«حمّل أكتر» — واحد بس مربوط على الحاوية
      root.addEventListener('click', function (ev) {
        const tgt = ev.target && ev.target.closest ? ev.target : null;
        if (!tgt) return;
        if (tgt.closest('[data-clear-quick]')) {
          state.quick = '';
          syncChips();
          load(false);
          return;
        }
        if (tgt.closest('[data-more]')) {
          if (state.busy) return;
          load(true);
        }
      });

      // «إخفاء» على صف في «خلصت»: PATCH على session_closures (مفيش DELETE)
      root.addEventListener('click', function (ev) {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-hide]') : null;
        if (!btn) return;
        ev.preventDefault();
        const sid = btn.getAttribute('data-hide');
        if (!sid || btn.disabled) return;
        btn.disabled = true;
        hideClosure(sid).then(function (ok) {
          // إعادة تحميل القايمة: لو الصف كان الأخير، الحالة الفاضية تظهر صح
          if (ok) ctx.reload();
          else { btn.disabled = false; toast(t('d.hideFailed')); }
        }, function (e) {
          btn.disabled = false;
          toast(safeMsg(e));
        });
      });

      mountShare(root);
      if (done) {
        // تاب «خلصت»: مفيش بحث ولا شيبس، التحديث اللايف بيعيد تحميل الشاشة زي ما هي
        ctx.onLeave(subscribeAll(function () { ctx.reload(); }));
        return function () { clearTimeout(timer); };
      }
      // التحديث اللايف بيعيد تحميل الصفحة الحالية بس — مش الشاشة كلها
      ctx.onLeave(subscribeAll(function () { load(false); }));
      bind();
      load(false);
      refreshLive().then(paint);
      return function () { clearTimeout(timer); };
    }
  };
}
