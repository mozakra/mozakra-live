/**
 * شاشة الفلتر (تصميم 07): السنة، المادة، والترتيب — والنتايج بتتحدث وانت بتختار.
 * كل الفلترة على بيانات حقيقية من جدول files، والترتيب على التاريخ أو عدد التحميلات.
 */
import { esc, qs } from '../dom.js';
import { t } from '../i18n.js';
import { band, head, bigNum, row, chips } from '../design.js';
import { go } from '../../lib/nav.js';

/** رقم 01/02 */
function pad(n) { return String(n).padStart(2, '0'); }

/** سنة الملف من الشجرة المتداخلة */
function yearOf(f) {
  const s = f.subjects;
  return s && s.terms ? s.terms.year_id : null;
}

/** تطبيق الفلاتر والترتيب */
function apply(files, sel) {
  let out = files.slice();
  if (sel.year) out = out.filter(function (f) { return yearOf(f) === sel.year; });
  if (sel.subject) out = out.filter(function (f) { return f.subject_id === sel.subject; });
  out.sort(sel.sort === 'opened'
    ? function (a, b) { return (b.downloads || 0) - (a.downloads || 0); }
    : function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
  return out;
}

/** صف نتيجة */
function resultRow(f, i) {
  const subject = f.subjects ? f.subjects.name : '';
  const uploader = (f.profiles && f.profiles.full_name) || '';
  const meta = [subject, uploader].filter(Boolean).join(' · ');
  return row({
    href: '#/file/' + f.id,
    num: pad(i),
    title: f.title,
    meta: meta,
    action: '<a class="link-v" href="#/file/' + esc(f.id) + '">' + esc(t('d.open')) + '</a>'
  });
}

/** الشاشة */
export function view(ctx) {
  const all = ctx.files || [];
  const years = ctx.tree || [];
  const sel = { year: ctx.sel.year || '', subject: ctx.sel.subject || '', sort: ctx.sel.sort || 'new' };
  const results = apply(all, sel);

  const subjects = [];
  all.forEach(function (f) {
    const n = f.subjects ? f.subjects.name : '';
    if (n && !subjects.some(function (s) { return s.id === f.subject_id; })) {
      subjects.push({ id: f.subject_id, label: n });
    }
  });
  const activeCount = (sel.year ? 1 : 0) + (sel.subject ? 1 : 0) + (sel.sort !== 'new' ? 1 : 0);

  const html = '<div class="page">' +
    band([t('d.filter'), t('d.filtersActive', { n: activeCount })]) +
    '<div class="headrow">' +
      head('', t('d.filter')) +
      bigNum(pad(results.length), t('d.results')) +
    '</div>' +
    '<div class="frow-col"><span class="frow-l">' + esc(t('d.year')) + '</span>' +
      chips('year', [{ id: '', label: t('d.allSubjects'), on: !sel.year }].concat(
        years.map(function (y) { return { id: y.id, label: y.name, on: y.id === sel.year }; }))) + '</div>' +
    '<div class="frow-col"><span class="frow-l">' + esc(t('d.subject')) + '</span>' +
      chips('subject', [{ id: '', label: t('d.allSubjects'), on: !sel.subject }].concat(
        subjects.map(function (s) { return { id: s.id, label: s.label, on: s.id === sel.subject }; }))) + '</div>' +
    '<div class="frow-col"><span class="frow-l">' + esc(t('d.sort')) + '</span>' +
      chips('sort', [
        { id: 'new', label: t('d.newest'), on: sel.sort === 'new' },
        { id: 'opened', label: t('d.mostOpened'), on: sel.sort === 'opened' }
      ]) + '</div>' +
    '<div class="section">' + esc(t('d.willShow')) + '</div>' +
    (results.length ? results.map(resultRow).join('') :
      '<div class="state-b" style="text-align:right">' + esc(t('library.empty')) + '</div>') +
    '<button type="button" class="btn-lemon mt" data-apply>' +
      esc(t('d.showFiles', { n: results.length })) + '</button>' +
    '<button type="button" class="btn-line mt8" data-clear>' + esc(t('d.clearFilter')) + '</button>' +
    '</div>';

  return {
    html: html,
    mount: function (root) {
      function go(next) {
        const parts = [];
        if (next.year) parts.push('year=' + next.year);
        if (next.subject) parts.push('subject=' + next.subject);
        if (next.sort && next.sort !== 'new') parts.push('sort=' + next.sort);
        go('#/filter' + (parts.length ? '?' + parts.join('&') : ''));
      }
      Array.prototype.forEach.call(root.querySelectorAll('[data-chip]'), function (b) {
        b.addEventListener('click', function () {
          const group = b.getAttribute('data-chip');
          const val = b.getAttribute('data-val');
          const next = Object.assign({}, sel);
          next[group] = group === 'sort' ? (val || 'new') : val;
          go(next);
        });
      });
      qs('[data-apply]', root).addEventListener('click', function () {
        go('#/library');
      });
      qs('[data-clear]', root).addEventListener('click', function () {
        go('#/filter');
      });
    }
  };
}
