/**
 * الجلسات: القايمة الكاملة بس، مع بحث سريع و٣ شيبس (الكل / شغالة دلوقتي / النهاردة).
 * الفلترة كلها في الذاكرة: تبديل الشيب أو البحث بيعيد رسم الجزء المتغير بس،
 * من غير أي طلب شبكة ومن غير إعادة رسم الشاشة كلها (ده اللي كان بيخلي التبديل بطيء).
 */
import { esc, safeMsg } from '../dom.js';
import { t12 } from '../../lib/format.js';
import { t } from '../i18n.js';
import { subscribeAll } from '../../data/live.js';
import { band, head, fab, bigNum } from '../design.js';
import { isLive, sessionRowOf } from './home.js';
import { mountShare, shareIcon } from '../share.js';
import { hideClosure } from '../../data/sessions.js';
import { toast } from '../components.js';
import { matchText, cleanQuery } from '../../lib/match.js';

const state = { q: '', quick: '' };

/** فلترة سريعة حسب الاختيار — كلها من غير شبكة */
function pick(rows) {
  const q = cleanQuery(state.q);
  return rows.filter(function (s) {
    if (state.quick === 'live' && !isLive(s)) return false;
    if (state.quick === 'today') {
      if (new Date(s.starts_at).toDateString() !== new Date().toDateString()) return false;
    }
    return hayMatch(s, q);
  });
}

/** نص البحث لصف واحد: العنوان + الهدف + المادة (نفس قواعد البحث الموحّدة) */
function hayMatch(s, q) {
  return matchText([s.title, s.goal, s.subjects ? s.subjects.name : ''].join(' '), q);
}

/** نفس البحث من غير فلتر الشيب: لو لقى حاجة، يبقى الفلتر هو اللي مخلّي القايمة فاضية */
function matchesWithoutQuick(rows) {
  const q = cleanQuery(state.q);
  if (!q) return 0;
  return rows.filter(function (s) { return hayMatch(s, q); }).length;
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

/** الجزء العلوي: «شغالة» = الشريط + الرقم + العنوان + البحث + الشيبس، «خلصت» = السيجمنت + العنوان */
function topHtml(rows, done) {
  if (done) {
    return seg(true) + '<div class="headrow">' + head(dateKicker(), t('history.title')) + '</div>';
  }
  return '<div data-sess-band>' + bandOf(rows) + '</div>' +
    '<div class="headrow" data-sess-num>' + numOf(rows) + '</div>' +
    seg(false) + searchBar() + quickChips();
}

/** الشريط العلوي: عدد الشغالة + الإجمالي */
function bandOf(rows) {
  const live = rows.filter(isLive).length;
  return band([live ? t('d.liveCount', { n: live }) : t('home.bandNone'),
    t('d.totalCount', { n: rows.length })]);
}

/** الرقم الكبير + العنوان */
function numOf(rows) {
  return bigNum(String(rows.filter(isLive).length), t('d.liveAdj')) + head(dateKicker(), t('nav.sessions'));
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

/** صفوف القايمة */
function rowsHtml(ctx, rows, all) {
  if (!rows.length) {
    const q = cleanQuery(state.q);
    // البحث لقى حاجة برّه الفلتر: بنقول إن الفلتر هو السبب ونعرض زرار يوسّع البحث
    const other = (q && state.quick) ? matchesWithoutQuick(all || []) : 0;
    if (other) {
      const f = state.quick === 'live' ? t('d.statusLive') : t('d.today');
      return '<div class="state-b">' + esc(t('d.searchOtherFilter', { n: other, q: q, f: f })) + '</div>' +
        '<button type="button" class="btn-line" data-clear-quick>' + esc(t('d.searchAll')) + '</button>';
    }
    if (q) return '<div class="state-b">' + esc(t('d.searchEmpty', { q: q })) + '</div>';
    // فلتر شغال: «مفيش حاجة بالفلتر ده».
    if (state.quick) return '<div class="state-b">' + esc(t('d.noResults')) + '</div>';
    // مفيش جلسة شغالة بس عنده تاريخ: بنقولها بالفلتر الصح ونوديه للسجل
    const past = (ctx && ctx.closures) ? ctx.closures.length : 0;
    if (past) {
      return '<div class="state-b">' + esc(t('d.noLiveWithDone', { n: past })) + '</div>' +
        '<a class="btn-line" href="#/sessions?tab=done">' + esc(t('d.seeDone')) + '</a>';
    }
    return '<div class="state-b">' + esc(t('d.noSessions')) + '</div>';
  }
  return rows.map(function (s) {
    // الحالة جاية من السيرفر (relation): owner / member / pending / none
    const rel = s.relation || (s.owner_id === ctx.me.id ? 'owner' : 'none');
    const ctaKey = rel === 'owner' ? 'd.openRoom'
      : rel === 'member' ? 'd.enterRoom'
      : rel === 'pending' ? 'd.waitingOwner'
      : 'd.askJoin';
    return '<div class="row-share">' + sessionRowOf(s, 0, true) +
      '<div class="row-tools">' +
        '<a class="row-cta' + (rel === 'pending' ? ' is-waiting' : '') + '" href="#/room/' + esc(s.id) + '">' + esc(t(ctaKey)) + '</a>' +
        '<button type="button" class="row-share-btn" data-share="' + esc(s.id) + '" aria-label="' + esc(t('d.share')) + '">' +
        shareIcon() + '</button>' +
      '</div></div>';
  }).join('');
}

/** شاشة كل الجلسات — تابين: شغالة / خلصت */
export function listView(ctx) {
  const done = ctx.tab === 'done';
  const all = ctx.sessions || [];
  const rows = done ? (ctx.closures || []) : pick(all);
  const html = '<div class="page">' +
    '<div data-sess-top>' + topHtml(rows, done) + '</div>' +
    '<div data-sess-list>' + (done ? doneRowsHtml(rows) : rowsHtml(ctx, rows, all)) + '</div>' +
    (done ? '' : fab('#/new')) +
    '</div>';

  return {
    html: html,
    mount: function (root) {
      // القايمة بتتحدّث لايف: جلسة اتنشرت / اتقفلت / حد انضم
      ctx.onLeave(subscribeAll(function () { ctx.reload(); }));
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
      let timer = null;

      /** إعادة رسم الجزء المتغير بس من البيانات اللي في الذاكرة */
      function repaint() {
        const rows = pick(all);
        const list = root.querySelector('[data-sess-list]');
        const bd = root.querySelector('[data-sess-band]');
        const num = root.querySelector('[data-sess-num]');
        // خانة البحث والشيبس مش بتترسم تاني: الكتابة والكيبورد مايتقطعوش
        if (bd) bd.innerHTML = bandOf(rows);
        if (num) num.innerHTML = numOf(rows);
        if (list) list.innerHTML = rowsHtml(ctx, rows, all);
        mountShare(root);
      }

      /** ربط البحث والشيبس (بيتنادى بعد كل رسم) */
      function bind() {
        const inp = root.querySelector('#sess-q');
        if (inp) {
          inp.addEventListener('input', function () {
            clearTimeout(timer);
            timer = setTimeout(function () {
              state.q = inp.value;
              repaint();
            }, 160);
          });
        }
        Array.prototype.forEach.call(root.querySelectorAll('[data-quick]'), function (b) {
          b.addEventListener('click', function () {
            const v = b.getAttribute('data-quick');
            if (v === state.quick) return;   // نفس الاختيار: مفيش داعي لأي شغل
            state.quick = v;
            Array.prototype.forEach.call(root.querySelectorAll('[data-quick]'), function (o) {
              o.classList.toggle('on', o.getAttribute('data-quick') === v);
            });
            repaint();
          });
        });
        // «دوّر في كل الجلسات» من الحالة الفاضية
        const clearQ = root.querySelector('[data-clear-quick]');
        if (clearQ) clearQ.addEventListener('click', function () {
          state.quick = '';
          Array.prototype.forEach.call(root.querySelectorAll('[data-quick]'), function (o) {
            o.classList.toggle('on', o.getAttribute('data-quick') === '');
          });
          repaint();
        });
      }

      mountShare(root);
      // تاب «خلصت»: مفيش بحث ولا شيبس، التحديث اللايف بيعيد تحميل الشاشة زي ما هي
      if (!done) bind();
      return function () { clearTimeout(timer); };
    }
  };
}
