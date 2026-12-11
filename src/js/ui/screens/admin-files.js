/**
 * تاب الملفات: كل ملفات المكتبة، تعديل العنوان، وحذف الملف من Storage والجدول.
 */
import { esc, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { bytes } from '../../lib/format.js';
import { renameFile, removeFile } from '../../data/admin.js';

/** قايمة الملفات */
export function html(ctx) {
  const rows = ctx.allFiles || [];
  if (!rows.length) return '<div class="card mt">' + esc(t('common.empty')) + '</div>';
  return '<div class="card mt">' + rows.map(function (f) {
    const who = (f.profiles && f.profiles.full_name) || '';
    return '<div class="kv"><span>' + esc(f.title) +
      '<br><span class="muted small">' + esc(who) + ' · ' + esc(bytes(f.byte_size)) +
        ' · ' + esc(t('library.downloads', { n: f.downloads || 0 })) + '</span></span>' +
      '<span class="row" style="gap:6px">' +
        '<button class="btn-ghost btn-sm" data-rename="' + esc(f.id) + '">' + esc(t('admin.rename')) + '</button>' +
        '<button class="btn-danger btn-sm" data-del-file="' + esc(f.id) + '" data-path="' +
          esc(f.storage_path) + '">' + esc(t('common.delete')) + '</button>' +
      '</span></div>';
  }).join('') + '</div>';
}

/** ربط الحذف وإعادة التسمية */
export function mount(root, ctx) {
  Array.prototype.forEach.call(root.querySelectorAll('[data-rename]'), function (btn) {
    btn.addEventListener('click', async function () {
      const title = window.prompt(t('admin.rename'));
      if (!title || !title.trim()) return;
      try { await renameFile(btn.getAttribute('data-rename'), title.trim()); toast(t('profile.saved')); ctx.reload(); }
      catch (e) { toast(safeMsg(e)); }
    });
  });

  Array.prototype.forEach.call(root.querySelectorAll('[data-del-file]'), function (btn) {
    btn.addEventListener('click', async function () {
      if (!window.confirm(t('common.delete') + '?')) return;
      try {
        await removeFile(btn.getAttribute('data-del-file'), btn.getAttribute('data-path'));
        toast(t('profile.saved'));
        ctx.reload();
      } catch (e) { toast(safeMsg(e)); }
    });
  });
}
