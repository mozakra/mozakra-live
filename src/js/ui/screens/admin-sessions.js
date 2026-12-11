/**
 * تاب الجلسات: كل الجلسات مع صاحبها وعدد الأعضاء، وحذف جلسة.
 */
import { esc, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { clock } from '../../lib/format.js';
import { removeSession } from '../../data/admin.js';

/** قايمة الجلسات */
export function html(ctx) {
  const rows = ctx.allSessions || [];
  if (!rows.length) return '<div class="card mt">' + esc(t('common.empty')) + '</div>';
  return '<div class="card mt">' + rows.map(function (s) {
    return '<div class="kv"><span><a class="link" href="#/session/' + esc(s.id) + '">' +
      esc(s.title) + '</a><br><span class="muted small">' + esc(clock(s.starts_at)) + ' · ' +
        esc(s.owner_name || '') + ' · ' + esc(t('session.members')) + ' ' + esc(s.members) + '</span></span>' +
      '<span class="row" style="gap:6px">' +
        '<span class="pill">' + esc(s.closed ? t('session.closed') : t('home.liveNow')) + '</span>' +
        '<button class="btn-danger btn-sm" data-del-session="' + esc(s.id) + '">' +
          esc(t('common.delete')) + '</button>' +
      '</span></div>';
  }).join('') + '</div>';
}

/** ربط حذف الجلسة */
export function mount(root, ctx) {
  Array.prototype.forEach.call(root.querySelectorAll('[data-del-session]'), function (btn) {
    btn.addEventListener('click', async function () {
      if (!window.confirm(t('common.delete') + '?')) return;
      try { await removeSession(btn.getAttribute('data-del-session')); toast(t('profile.saved')); ctx.reload(); }
      catch (e) { toast(safeMsg(e)); }
    });
  });
}
