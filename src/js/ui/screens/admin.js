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

/** تاب الإحصائيات */
function statsTabHtml(ctx) {
  const s = ctx.stats || {};
  const minutes = s.study_minutes || 0;
  const box = function (label, value) {
    return '<div class="stat"><div class="stat-v">' + esc(value) + '</div>' +
      '<div class="stat-l">' + esc(label) + '</div></div>';
  };
  return '<div class="card grid2 mt">' +
    box(t('admin.usersCount'), s.users || 0) +
    box(t('admin.sessionsCount'), s.sessions || 0) +
    box(t('admin.filesCount'), s.files || 0) +
    box(t('admin.hours'), (minutes / 60).toFixed(1)) +
    box(t('admin.downloads'), s.downloads || 0) +
    box(t('admin.messages'), s.messages || 0) +
    '</div>' +
    // كارت «المستخدمين» بيعد الحقيقي والتيست مع بعض، والقايمة فيها الاتنين.
    // السطر ده بيشرح الفرق عشان محدش يحس إن فيه غلط في الأرقام.
    '<div class="state-note mt">' + esc(t('admin.realVsTest', {
      // real_users جاهز من admin_stats (users من غير حسابات التيست). لو الحقل مش موجود
      // في نسخة أقدم من الدالة، بنرجع لـusers — مش بنطرح، عشان ما يطلعش صفر غلط.
      r: (s.real_users != null ? s.real_users : (s.users || 0)),
      t: s.test_users || 0
    })) + '</div>';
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
