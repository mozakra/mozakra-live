/**
 * لوحة الأدمن: هيكل واحد بتابات (إحصائيات / مستخدمين / ملفات / جلسات / المنهج).
 * الصفحة مالهاش أي مدخل ظاهر في الواجهة، بتتفتح من مسار #/admin، والحماية في RLS.
 */
import { esc } from '../dom.js';
import { t } from '../i18n.js';
import { header, empty } from '../components.js';
import { signOut } from '../../data/auth.js';
import * as usersTab from './admin-users.js';
import * as filesTab from './admin-files.js';
import * as sessionsTab from './admin-sessions.js';
import * as treeTab from './admin-tree.js';
import { go } from '../../lib/nav.js';

const TABS = [
  { key: 'stats', label: 'admin.stats' },
  { key: 'users', label: 'admin.tabUsers' },
  { key: 'requests', label: 'admin.tabRequests' },
  { key: 'files', label: 'admin.tabFiles' },
  { key: 'sessions', label: 'admin.tabSessions' },
  { key: 'tree', label: 'admin.tabTree' }
];

/** شريط التابات */
function tabBar(active) {
  return '<div class="row tabs">' + TABS.map(function (tab) {
    return '<a class="tab' + (tab.key === active ? ' on' : '') + '" href="#/admin?tab=' + tab.key + '">' +
      esc(t(tab.label)) + '</a>';
  }).join('') + '</div>';
}

/** الأزرار التلاتة الأساسية: إضافة قسم / إضافة مادة / إضافة جلسة */
function quickActs() {
  const item = function (href, key) {
    return '<a class="qact" href="' + href + '"><span class="qact-p">+</span>' + esc(t(key)) + '</a>';
  };
  return '<div class="qacts">' +
    item('#/admin?tab=tree&add=dept', 'admin.quickDept') +
    item('#/admin?tab=tree&add=subject', 'admin.quickSubject') +
    item('#/new', 'admin.quickSession') +
    '</div>';
}

/** كارت رقم: القيمة null معناها «مش عارفين نقراها»، مش صفر */
function ovCard(label, value) {
  const unk = (value === null || value === undefined);
  return '<div class="ov-card">' +
    '<div class="ov-v' + (unk ? ' ov-unk' : '') + '">' + esc(unk ? t('admin.unknown') : String(value)) + '</div>' +
    '<div class="ov-k">' + esc(label) + '</div></div>';
}

/** قسم بعنوان وشبكة كروت */
function ovSection(title, cards) {
  return '<div class="ov-sec"><div class="ov-h">' + esc(title) + '</div>' +
    '<div class="ov-grid">' + cards + '</div></div>';
}

/** تاب الإحصائيات: كل رقم من استعلام حقيقي، والحسابات التجريبية منفصلة */
function statsTabHtml(ctx) {
  const o = ctx.overview;
  if (!o) {
    // فشل تحميل النظرة الشاملة: بنقولها، مش بنعرض أصفار
    return '<div class="card mt"><div class="state-b">' + esc(t('admin.loadFailed')) + '</div></div>';
  }

  // is_test جاي من السيرفر (عمود حقيقي في الجدول) — الإيميل fallback بس
  const isTest = function (u) {
    if (u && typeof u.is_test === 'boolean') return u.is_test;
    return /@mozakra\.test$/i.test(String((u && u.email) || ''));
  };
  const users = o.users;
  const real = users ? users.filter(function (u) { return !isTest(u); }) : null;
  const test = users ? users.filter(isTest) : null;
  const byStatus = function (list, st) {
    return list ? list.filter(function (u) { return String(u.status || '') === st; }).length : null;
  };
  const d = new Date();
  const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
  const weekStart = dayStart - 6 * 86400000;
  const since = function (list, from) {
    if (!list) return null;
    return list.filter(function (u) {
      const v = Date.parse(String(u.created_at || ''));
      return !isNaN(v) && v >= from;
    }).length;
  };

  // دقايق المذاكرة: مجموع العمود الحقيقي على الحسابات غير التجريبية
  let minutes = null;
  if (o.profiles && real) {
    const ids = {};
    real.forEach(function (u) { ids[u.id] = 1; });
    minutes = o.profiles.reduce(function (sum, p) {
      return ids[p.id] ? sum + Number(p.total_minutes || 0) : sum;
    }, 0);
  }

  // التوزيع: قسم/سنة على الحسابات غير التجريبية بس
  const splitBy = function (field, names) {
    if (!o.profiles || !real || !names) return null;
    const ids = {};
    real.forEach(function (u) { ids[u.id] = 1; });
    const map = {};
    o.profiles.forEach(function (p) {
      if (!ids[p.id]) return;
      const k = p[field] || '';
      map[k] = (map[k] || 0) + 1;
    });
    const label = function (id) {
      const row = names.filter(function (n) { return n.id === id; })[0];
      return row ? row.name : t('admin.noDept');
    };
    return Object.keys(map).map(function (k) {
      return { name: k ? label(k) : t('admin.noDept'), n: map[k] };
    }).sort(function (a, b) { return b.n - a.n; });
  };
  const depts = splitBy('department_id', o.departments);
  const years = splitBy('year_id', o.years);

  const admins = real ? real.filter(function (u) { return u.role === 'admin'; }) : null;

  const anyUnknown = [o.sessionsToday, o.sessionsWeek, o.doneToday, o.doneWeek, o.studying,
    o.files, o.messages, minutes].some(function (v) { return v === null || v === undefined; });

  let html = '';
  if (anyUnknown) {
    html += '<div class="ov-warn">' + esc(t('admin.unknownNote')) + '</div>';
  }

  html += ovSection(t('admin.secPeople'),
    ovCard(t('admin.total'), real ? real.length : null) +
    ovCard(t('admin.statusPending'), byStatus(real, 'pending')) +
    ovCard(t('admin.statusActive'), byStatus(real, 'active')) +
    ovCard(t('admin.statusSuspended'), byStatus(real, 'suspended')) +
    ovCard(t('admin.statusRejected'), byStatus(real, 'rejected')) +
    ovCard(t('admin.newToday'), since(real, dayStart)) +
    ovCard(t('admin.newWeek'), since(real, weekStart)));

  html += ovSection(t('admin.secActivity'),
    ovCard(t('admin.sessToday'), o.sessionsToday) +
    ovCard(t('admin.sessWeek'), o.sessionsWeek) +
    ovCard(t('admin.doneToday'), o.doneToday) +
    ovCard(t('admin.doneWeek'), o.doneWeek) +
    ovCard(t('admin.minutes'), minutes) +
    ovCard(t('admin.studyingNow'), o.studying) +
    ovCard(t('admin.msgs'), o.messages));

  html += ovSection(t('admin.secContent'),
    ovCard(t('admin.filesUp'), o.files) +
    ovCard(t('admin.uploaders'), o.uploaders ? new Set(o.uploaders.filter(Boolean)).size : null));

  const listHtml = function (rows) {
    if (!rows) return '<div class="state-b">' + esc(t('admin.unknown')) + '</div>';
    if (!rows.length) return '<div class="state-b">' + esc(t('admin.none')) + '</div>';
    return '<div class="ov-list">' + rows.map(function (r) {
      return '<div class="ov-row"><span class="ov-rn">' + esc(r.name) + '</span>' +
        '<span class="ov-rv">' + esc(String(r.n)) + '</span></div>';
    }).join('') + '</div>';
  };

  html += '<div class="ov-sec"><div class="ov-h">' + esc(t('admin.secSplit')) + '</div>' +
    '<div class="ov-two">' +
      '<div><div class="ov-sub">' + esc(t('admin.byDept')) + '</div>' + listHtml(depts) + '</div>' +
      '<div><div class="ov-sub">' + esc(t('admin.byYear')) + '</div>' + listHtml(years) + '</div>' +
    '</div></div>';

  html += '<div class="ov-sec"><div class="ov-h">' + esc(t('admin.secAdmins')) + '</div>' +
    (admins
      ? (admins.length
        ? '<div class="ov-list">' + admins.map(function (u) {
          return '<div class="ov-row"><span class="ov-rn">' + esc(u.full_name || u.email || '') + '</span>' +
            '<span class="ov-rv">' + esc(t('admin.roleAdmin')) + '</span></div>';
        }).join('') + '</div>'
        : '<div class="state-b">' + esc(t('admin.none')) + '</div>')
      : '<div class="state-b">' + esc(t('admin.unknown')) + '</div>') +
    '</div>';

  if (test && test.length) {
    html += '<div class="state-note mt">' + esc(t('admin.testNote', { n: test.length })) + '</div>';
  }
  return html;
}

/** شاشة اللوحة */
export function view(ctx) {
  if (!ctx.me || ctx.me.role !== 'admin') {
    return { html: '<div class="page">' + header(ctx.me, t('admin.title')) + empty(t('admin.only')) + '</div>' };
  }
  const tab = ctx.tab || 'stats';
  let body = '';
  if (tab === 'users') body = usersTab.html(ctx);
  else if (tab === 'requests') body = usersTab.html(ctx, 'pending');
  else if (tab === 'files') body = filesTab.html(ctx);
  else if (tab === 'sessions') body = sessionsTab.html(ctx);
  else if (tab === 'tree') body = treeTab.html(ctx);
  else body = statsTabHtml(ctx);

  return {
    html: '<div class="page">' + header(ctx.me, t('admin.title')) +
      '<div class="row" style="justify-content:flex-end">' +
      '<button type="button" class="link-v" data-admin-out="1">' + esc(t('d.signOut')) + '</button></div>' +
      quickActs() + tabBar(tab) + body + '</div>',
    mount: function (root) {
      const out = root.querySelector('[data-admin-out]');
      if (out) out.addEventListener('click', function () {
        out.disabled = true;
        signOut().then(function () { go('#/auth'); })
          .catch(function () { out.disabled = false; });
      });
      if (tab === 'users' || tab === 'requests') usersTab.mount(root, ctx);
      if (tab === 'files') filesTab.mount(root, ctx);
      if (tab === 'sessions') sessionsTab.mount(root, ctx);
      if (tab === 'tree') treeTab.mount(root, ctx);
    }
  };
}
