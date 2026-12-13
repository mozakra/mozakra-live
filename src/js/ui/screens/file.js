/**
 * صفحة الملف: التفاصيل، التحميل (مع تسجيل العدّاد)، التقييم بالنجوم،
 * وزرار «اعمل جلسة على الملف ده».
 */
import { esc, qs, busy, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { backBar, toast } from '../components.js';
import { bytes, dayLabel } from '../../lib/format.js';
import { downloadUrl, registerDownload, rateFile, deleteFile } from '../../data/library.js';
import { fileIcon } from '../fileicon.js';
import { go } from '../../lib/nav.js';

/** شاشة الملف */
export function view(ctx, fileId) {
  const f = ctx.file;
  const uploader = (f.profiles && f.profiles.full_name) || '';
  const subject = f.subjects ? f.subjects.name : '';
  const mine = Boolean(ctx.me && f.uploader_id && f.uploader_id === ctx.me.id);
  const html = '<div class="page">' + backBar(f.title, '#/library') +
    '<div class="card">' +
      '<div class="file-row">' +
        '<span class="file-ic">' + fileIcon(f.mime_type) + '</span>' +
        '<span class="file-body">' +
          '<span class="file-t">' + esc(f.title) + '</span>' +
          '<span class="file-meta">' + esc(dayLabel(f.created_at)) + ' · <bdi dir="ltr">' + esc(uploader) + '</bdi></span>' +
        '</span>' +
      '</div>' +
      (f.description ? '<div class="mt small">' + esc(f.description) + '</div>' : '') +
      '<div class="kv mt"><span>' + esc(t('session.subject')) + '</span><b>' + esc(subject) + '</b></div>' +
      '<div class="kv"><span>' + esc(t('file.size')) + '</span>' +
        '<b><bdi dir="ltr">' + esc(bytes(f.byte_size)) + '</bdi></b></div>' +
      '<div class="kv"><span>' + esc(t('file.downloads')) + '</span>' +
        '<b>' + esc(String(f.downloads || 0)) + '</b></div>' +
      '<button class="btn-primary btn-block mt" id="dl">' + esc(t('library.download')) + '</button>' +
      '<a class="btn-ghost btn-block mt" href="#/new?file=' + esc(f.id) + '">' +
        esc(t('file.newSession')) + '</a>' +
      (mine ? '<button type="button" class="btn-danger btn-block mt" id="del">' +
        esc(t('d.deleteFile')) + '</button>' : '') +
    '</div>' +
    '<div class="card"><div class="block-h">' + esc(t('file.rating')) + '</div>' +
      '<div class="stars" id="stars">' + [1, 2, 3, 4, 5].map(function (i) {
        return '<button class="star' + (i <= ctx.rating.mine ? ' on' : '') + '" data-star="' + i + '">★</button>';
      }).join('') + '</div></div>' +
    '</div>' +
    '<div class="confirm" id="del-confirm" hidden><div class="confirm-card">' +
      '<div class="confirm-t">' + esc(t('d.deleteFileQ')) + '</div>' +
      '<div class="confirm-btns">' +
        '<button type="button" class="btn-line" data-del-no>' + esc(t('d.cancel')) + '</button>' +
        '<button type="button" class="btn-danger" data-del-yes>' + esc(t('d.deleteFileYes')) + '</button>' +
      '</div></div></div>';

  return {
    html: html,
    mount: function (root) {
      const dl = qs('#dl', root);
      dl.addEventListener('click', async function () {
        busy(dl, true);
        try {
          const url = await downloadUrl(f.storage_path);
          await registerDownload(fileId);
          window.open(url, '_blank', 'noopener');
        } catch (err) { toast(safeMsg(err)); }
        busy(dl, false);
      });

      const delBtn = qs('#del', root);
      if (delBtn) {
        const box = qs('#del-confirm', root);
        delBtn.addEventListener('click', function () {
          box.hidden = false;
          qs('[data-del-no]', box).focus();
        });
        qs('[data-del-no]', box).addEventListener('click', function () { box.hidden = true; });
        qs('[data-del-yes]', box).addEventListener('click', async function () {
          busy(qs('[data-del-yes]', box), true);
          try {
            await deleteFile(fileId, f.storage_path);
            toast(t('d.deleted'));
            go('#/library');
          } catch (err) {
            toast(safeMsg(err));
            box.hidden = true;
            busy(qs('[data-del-yes]', box), false);
          }
        });
      }

      Array.prototype.forEach.call(root.querySelectorAll('[data-star]'), function (btn) {
        btn.addEventListener('click', async function () {
          const stars = Number(btn.getAttribute('data-star'));
          try {
            await rateFile(fileId, stars);
            Array.prototype.forEach.call(root.querySelectorAll('[data-star]'), function (b) {
              b.classList.toggle('on', Number(b.getAttribute('data-star')) <= stars);
            });
            toast(t('profile.saved'));
          } catch (err) { toast(safeMsg(err)); }
        });
      });
    }
  };
}
