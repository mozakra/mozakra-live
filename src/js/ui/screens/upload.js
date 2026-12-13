/**
 * رفع ملف للمكتبة على خطوتين: (1) اختيار الملف، (2) فورم (المادة، الجزء، النوع، العنوان).
 * الصور بتتصغر قبل الرفع، والـPDF بيتحدد على 15 ميجا، والرسالة بتقول الأرقام بالظبط.
 */
import { esc, qs, busy, safeMsg } from '../dom.js';
import { logRaw } from '../../lib/supabase.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { head, field, fieldCol, chips } from '../design.js';
import { bytes, sizeAr } from '../../lib/format.js';
import { CONFIG } from '../../lib/config.js';
import { createFile } from '../../data/library.js';
import { compressImage, isImage, isPdf } from '../image.js';
import { filtersHtml, optionsFor, mountFilters } from './lib-filters.js';
import { go } from '../../lib/nav.js';

/** اسم الترم لكل مادة، عشان يبان جنب المادة لما الفلاتر لسه فاضية */
function termNames(tree) {
  const map = {};
  (tree || []).forEach(function (y) {
    (y.terms || []).forEach(function (term) {
      (term.subjects || []).forEach(function (sub) { map[sub.id] = term.name; });
    });
  });
  return map;
}

/** خيارات الفلاتر الأربعة، وكل مادة معاها اسمها وترمها */
function filterOpts(ctx, state) {
  const opts = optionsFor(ctx, state);
  const terms = termNames(ctx.tree);
  opts.subject = opts.subject.map(function (o) {
    return { id: o.id, label: o.label, sub: terms[o.id] || '' };
  });
  return opts;
}

/** الخطوة الأولى: اختيار الملف */
function stepPick() {
  return '<div class="page" data-step="1">' +
    head('', t('d.uploadFile')) +
    '<div class="pickbox">' +
      '<input class="file-inp hidden" type="file" id="up-file" accept="application/pdf,image/*">' +
      '<button type="button" class="btn-lemon mt" data-pick>' + esc(t('d.chooseFileBtn')) + '</button>' +
      '<div class="state-note" id="up-picked">' + esc(t('d.noFileYet')) + '</div>' +
      '<div class="state-note">' + esc(t('library.maxSize', { size: sizeAr(CONFIG.FILE_MAX_BYTES) })) + '</div>' +
      '<button type="button" class="btn-lemon mt" data-next>' + esc(t('d.next')) + '</button>' +
    '</div></div>';
}

/** الخطوة التانية: الفورم — المادة بتتحدد بتسلسل قسم ← سنة ← ترم ← مادة */
function stepForm(ctx, state) {
  return '<div class="page" data-step="2" hidden>' +
    head('', t('d.publish')) +
    '<div class="state-note">' + esc(t('d.uploadWhere')) + '</div>' +
    '<div id="up-filters">' + filtersHtml(filterOpts(ctx, state), state, 'up2') + '</div>' +
    fieldCol(t('d.part'), chips('part', [
      { id: 'lecture', label: t('d.partLecture') },
      { id: 'section', label: t('d.partSection') },
      { id: 'lab', label: t('d.partLab') },
      { id: 'exam', label: t('d.partExam') }
    ])) +
    fieldCol(t('d.fileKind'), chips('kind', [
      { id: 'summary', label: t('d.kindSummary') },
      { id: 'slide', label: t('d.kindSlide') },
      { id: 'bank', label: t('d.kindBank') },
      { id: 'recording', label: t('d.kindRecording') }
    ])) +
    field(t('d.uploadTitle'), '<input id="up-title" maxlength="120" placeholder="' +
      esc(t('d.uploadTitle')) + '">') +
    '<div id="up-msg"></div>' +
    '<div class="state-note" id="up-why"></div>' +
    '<button type="button" class="btn-lemon mt" data-send>' + esc(t('d.publish')) + '</button>' +
    '<button type="button" class="btn-line mt8" data-back>' + esc(t('d.back')) + '</button>' +
    '</div>';
}

/** الشاشة */
export function uploadView(ctx) {
  // الفلاتر الأربعة فاضية في الأول: المستخدم بيوصل للمادة بالطريق اللي يريحه
  const state = { dept: '', year: '', term: '', subject: '' };
  const html = '<div>' + stepPick() + stepForm(ctx, state) + '</div>';
  // مفيش اختيارات تلقائية: الجزء والنوع فاضيين لحد ما المستخدم يختار
  const picked = { file: null, part: '', kind: '' };

  return {
    html: html,
    mount: function (root) {
      const s1 = qs('[data-step="1"]', root);
      const s2 = qs('[data-step="2"]', root);
      const inp = qs('#up-file', root);
      // زرار حقيقي بيفتح متصفح الملفات (الليبل المخفي مش بيبان على أندرويد)
      qs('[data-pick]', root).addEventListener('click', function () { inp.click(); });

      inp.addEventListener('change', function () {
        const f = inp.files[0];
        const box = qs('#up-picked', root);
        if (box) box.textContent = f ? (f.name + ' · ' + bytes(f.size)) : t('d.noFileYet');
        // اختيار الملف بينقل على الفورم على طول — مفيش خطوة زيادة
        if (!f) return;
        if (!isImage(f) && !isPdf(f)) { toast(t('library.onlyPdfImage')); return; }
        picked.file = f;
        s1.hidden = true;
        s2.hidden = false;
        syncSend();
      });
      qs('[data-next]', root).addEventListener('click', function () {
        const f = inp.files[0];
        if (!f) { toast(t('err.required')); return; }
        if (!isImage(f) && !isPdf(f)) { toast(t('library.onlyPdfImage')); return; }
        picked.file = f;
        s1.hidden = true;
        s2.hidden = false;
        syncSend();
      });
      qs('[data-back]', root).addEventListener('click', function () {
        s2.hidden = true;
        s1.hidden = false;
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-chip]'), function (b) {
        b.addEventListener('click', function () {
          const group = b.getAttribute('data-chip');
          Array.prototype.forEach.call(root.querySelectorAll('[data-chip="' + group + '"]'), function (o) {
            o.classList.remove('on');
          });
          b.classList.add('on');
          picked[group] = b.getAttribute('data-val');
          syncSend();
        });
      });
      /** إعادة رسم صف الفلاتر بعد أي اختيار (الخيارات نفسها بتتغير) */
      function renderFilters() {
        const box = qs('#up-filters', root);
        if (!box) return;
        const opts = filterOpts(ctx, state);
        box.innerHTML = filtersHtml(opts, state, 'up2');
        mountFilters(box, opts, state, onPick);
      }
      /** اختيار في الفلاتر: كل مستوى بيفضّي اللي بعده */
      function onPick(key, id) {
        state[key] = id || '';
        if (key === 'dept') { state.year = ''; state.term = ''; state.subject = ''; }
        if (key === 'year') { state.term = ''; state.subject = ''; }
        if (key === 'term') { state.subject = ''; }
        renderFilters();
        syncSend();
      }
      renderFilters();
      const titleInp = qs('#up-title', root);
      if (titleInp) titleInp.addEventListener('input', syncSend);
      /** زرار النشر مقفول لحد ما الملف والمادة والجزء والنوع والعنوان يتحددوا */
      function syncSend() {
        const btn = qs('[data-send]', root);
        if (!btn) return;
        const subj = state.subject;
        const title = qs('#up-title', root);
        const hasTitle = Boolean(title && title.value.trim());
        const ready = Boolean(picked.file && subj && picked.part && picked.kind && hasTitle);
        btn.disabled = !ready;
        btn.setAttribute('aria-disabled', ready ? 'false' : 'true');
        // سبب القفل تحت الزرار: إيه اللي ناقص بالظبط
        const missing = [];
        if (!picked.file) missing.push(t('d.fFile'));
        if (!subj) missing.push(t('d.fSubject'));
        if (!picked.part) missing.push(t('d.fPart'));
        if (!picked.kind) missing.push(t('d.fKind'));
        if (!hasTitle) missing.push(t('d.fTitle'));
        const why = qs('#up-why', root);
        if (why) why.textContent = missing.length ? t('d.missing', { list: missing.join(' · ') }) : '';
      }

      qs('[data-send]', root).addEventListener('click', function (e) {
        send(e.currentTarget, root, picked, state.subject);
      });
      syncSend();
    }
  };
}

/** تنفيذ الرفع */
async function send(btn, root, picked, subjectId) {
  const msg = qs('#up-msg', root);
  msg.innerHTML = '';
  const title = qs('#up-title', root).value.trim();
  if (!title || !picked.file) {
    msg.innerHTML = '<div class="form-err">' + esc(t('err.required')) + '</div>';
    return;
  }
  busy(btn, true);
  try {
    let toSend = picked.file;
    if (isImage(toSend)) {
      msg.innerHTML = '<div class="state-note">' + esc(t('library.compressing')) + '</div>';
      toSend = await compressImage(toSend);
      msg.innerHTML = '';
    }
    if (toSend.size > CONFIG.FILE_MAX_BYTES) {
      msg.innerHTML = '<div class="form-err">' + esc(t('library.tooBigDetail',
        { actual: bytes(toSend.size), max: bytes(CONFIG.FILE_MAX_BYTES) })) + '</div>';
      busy(btn, false);
      return;
    }
    await createFile({
      file: toSend,
      title: title,
      subjectId: subjectId || null,
      part: picked.part,
      kind: picked.kind
    });
    toast(t('profile.saved'));
    go('#/library');
  } catch (err) {
    // تشخيص: السبب الحقيقي في الكونسول، والطالب بيشوف رسالة مفهومة
    logRaw('upload:send', err);
    msg.innerHTML = '<div class="form-err">' + esc(safeMsg(err)) + '</div>';
    busy(btn, false);
  }
}
