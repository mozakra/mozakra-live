/**
 * تاب الأعضاء وطلبات الانضمام: قايمة 20 صف في المرة، فلتر حالة على السيرفر،
 * بحث في اللي اتحمّل، زرار واتس لكل عضو، وأزرار موافقة/رفض/إيقاف.
 */
import { esc, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { adminUsersPage, setUserStatus } from '../../data/admin.js';

const PAGE = 20;

/** الحالة اللي التاب بيفتح عليها */
export function html(ctx, forcedStatus) {
  const status = forcedStatus || '';
  const rows = ctx.users || [];
  const chips = [['', 'admin.fAll'], ['pending', 'admin.fPending'], ['active', 'admin.fActive'],
    ['suspended', 'admin.fSuspended']].map(function (c) {
    return '<button type="button" class="chip' + (c[0] === status ? ' on' : '') +
      '" data-st="' + c[0] + '">' + esc(t(c[1])) + '</button>';
  }).join('');
  return '<div class="card mt">' +
    '<div class="row" style="gap:8px;flex-wrap:wrap">' + chips + '</div>' +
    '<input class="inp mt" id="au-q" type="search" placeholder="' + esc(t('admin.searchPh')) + '">' +
    '</div>' +
    '<div class="card mt" id="au-list">' + listHtml(rows, status) + '</div>' +
    '<div class="row mt" id="au-more-row" style="justify-content:center;display:none">' +
    '<button type="button" class="btn-line" id="au-more">' + esc(t('admin.more')) + '</button></div>';
}

/** صفوف الأعضاء */
function listHtml(rows, status) {
  if (!rows.length) return '<div class="muted small">' + esc(t('common.empty')) + '</div>';
  return rows.map(function (u) {
    const digits = String(u.whatsapp || '').replace(/[^0-9]/g, '');
    const wa = digits ? '<a class="btn-ghost btn-sm" href="https://wa.me/' + esc(digits) +
      '" target="_blank" rel="noopener">' + esc(t('admin.whatsapp')) + '</a>' : '';
    return '<div class="kv" data-row="' + esc(u.id) + '">' +
      '<span>' + (u.is_test ? '<span class="pill" style="margin-inline-end:6px">' +
        esc(t('admin.test')) + '</span>' : '') + esc(u.full_name || u.email) +
      '<br><span class="muted small">' + esc(u.email) + ' · ' +
      esc(t('admin.userCounts', { s: u.sessions_count || 0, f: u.files_count || 0 })) + '</span></span>' +
      '<span class="row" style="gap:6px;flex-wrap:wrap">' +
      '<span class="pill">' + esc(t('admin.st_' + (u.status || 'pending'))) + '</span>' + wa +
      actions(u, status) + '</span></div>';
  }).join('');
}

/** أزرار تغيير الحالة حسب الحالة الحالية */
function actions(u, status) {
  const b = function (act, key) {
    return '<button type="button" class="btn-ghost btn-sm" data-act="' + act + '" data-id="' +
      esc(u.id) + '">' + esc(t(key)) + '</button>';
  };
  if (u.role === 'admin') return '';
  if (u.status === 'pending') return b('approve', 'admin.approve') + b('reject', 'admin.reject');
  if (u.status === 'suspended') return b('reactivate', 'admin.reactivate');
  return b('suspend', 'admin.suspend');
}

/** الربط: فلتر، بحث، عرض المزيد، وأزرار الحالة */
export function mount(root, ctx) {
  const list = root.querySelector('#au-list');
  const q = root.querySelector('#au-q');
  const more = root.querySelector('#au-more');
  let rows = (ctx.users || []).slice();
  let off = rows.length;
  let total = rows.length;
  let status = '';
  let term = '';
  let timer = null;

  const paint = function () {
    list.innerHTML = listHtml(rows, status);
    const moreRow = root.querySelector('#au-more-row');
    if (moreRow) moreRow.style.display = off < total ? 'flex' : 'none';
  };

  /** أول صفحة بالبحث والفلتر الحاليين (البحث على السيرفر) */
  const reload = async function () {
    try {
      const page = await adminUsersPage({ lim: PAGE, off: 0, status: status || null, q: term || null });
      rows = page.rows; total = page.total; off = rows.length;
      paint();
    } catch (e) { toast(safeMsg(e)); }
  };

  // فلتر الحالة: من السيرفر من الأول
  Array.prototype.forEach.call(root.querySelectorAll('[data-st]'), function (c) {
    c.addEventListener('click', async function () {
      Array.prototype.forEach.call(root.querySelectorAll('[data-st]'), function (x) {
        x.classList.toggle('on', x === c);
      });
      status = c.getAttribute('data-st');
      await reload();
    });
  });

  // بحث على السيرفر مع تأخير بسيط بدل كويري على كل حرف
  if (q) {
    q.addEventListener('input', function () {
      term = q.value.trim();
      clearTimeout(timer);
      timer = setTimeout(reload, 350);
    });
  }

  if (more) {
    more.addEventListener('click', async function () {
      more.disabled = true;
      try {
        const page = await adminUsersPage({ lim: PAGE, off: off, status: status || null, q: term || null });
        rows = rows.concat(page.rows); total = page.total; off = rows.length;
        paint();
      } catch (e) { toast(safeMsg(e)); }
      more.disabled = false;
    });
  }

  list.addEventListener('click', async function (ev) {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    btn.disabled = true;
    try {
      await setUserStatus(btn.getAttribute('data-id'), btn.getAttribute('data-act'));
      toast(t('profile.saved'));
      ctx.reload();
    } catch (e) { toast(safeMsg(e)); btn.disabled = false; }
  });
}
