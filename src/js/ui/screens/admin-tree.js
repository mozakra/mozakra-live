/**
 * تاب المنهج: قسم → سنة → ترم → مواد، كله بيانات في الداتابيز مش ثوابت.
 * الأدمن بيضيف/يعدّل/يحذف، وإضافة المادة بقت بنفس لغة تصميم الشاشة 08.
 */
import { esc, qs, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { band, head, row } from '../design.js';
import {
  addYear, addTerm, addSubject, remove,
  addDepartment, renameDepartment, removeDepartment
} from '../../data/catalog.js';
import { panelHtml, mountPanel } from './admin-add.js';

/** زرار صغير نصي */
function btn(label, attr, cls) {
  return '<button type="button" class="' + (cls || 'link-v') + '" ' + attr + '>' + esc(label) + '</button>';
}

/** صف قسم */
function deptRow(d) {
  return row({
    title: d.name,
    action: '<span class="row-acts">' +
      btn(t('d.edit'), 'data-ren-dept="' + esc(d.id) + '"') +
      btn(t('common.delete'), 'data-del="departments" data-id="' + esc(d.id) + '"') + '</span>'
  });
}

/** ترم واحد + مواده + زرار إضافة مادة */
function termBlock(term) {
  const subs = (term.subjects || []).map(function (s) {
    return row({
      title: s.name,
      action: btn(t('common.delete'), 'data-del="subjects" data-id="' + esc(s.id) + '"')
    });
  }).join('');
  return '<div class="section">' + esc(term.name) + '</div>' + subs +
    '<button type="button" class="addtag" data-add-subject="' + esc(term.id) + '">' +
      '<span class="plus">+</span>' + esc(t('admin.addSubject')) + '</button>';
}

/** سنة واحدة بترماتها */
function yearBlock(y) {
  const terms = (y.terms || []).map(termBlock).join('');
  return '<div class="drow"><span class="drow-b"><span class="drow-t">' + esc(y.name) + '</span></span>' +
    btn(t('common.delete'), 'data-del="years" data-id="' + esc(y.id) + '"') + '</div>' + terms +
    '<div class="frow"><span class="frow-v"><input data-term-for="' + esc(y.id) + '" placeholder="' +
      esc(t('admin.addTerm')) + '"></span>' + btn('+', 'data-add-term="' + esc(y.id) + '"', 'link-v') + '</div>';
}

/** فورم إضافة مادة (تصميم 08) — بيظهر لما تدوس + على أي ترم */
function subjectPanel() {
  return '<div id="subj-panel" class="hidden" style="margin-top:18px">' +
    '<div class="frow"><span class="frow-l">' + esc(t('d.subjectName')) + '</span>' +
      '<span class="frow-v"><input id="subj-name" maxlength="80" placeholder="' + esc(t('d.subjectName')) + '"></span></div>' +
    '<div id="subj-msg"></div>' +
    '<button type="button" class="btn-lemon mt" data-save-subject>' + esc(t('d.addSubjectBtn')) + '</button>' +
    '<div class="state-note" id="subj-hint"></div></div>';
}

/** الشاشة */
export function html(ctx) {
  const tree = ctx.tree || [];
  const depts = ctx.departments || [];
  const groups = depts.map(function (d) {
    const ys = tree.filter(function (y) { return y.department_id === d.id; });
    return '<div class="section">' + esc(d.name) + '</div>' + ys.map(yearBlock).join('');
  }).join('');
  const orphans = tree.filter(function (y) { return !y.department_id; });

  return '<div class="page">' +
    band([t('admin.title'), t('admin.tabTree')]) +
    head('', t('admin.tabTree')) +
    panelHtml(ctx) +
    '<div class="section">' + esc(t('admin.departments')) + '</div>' +
    depts.map(deptRow).join('') +
    '<div class="frow"><span class="frow-v"><input id="new-dept" placeholder="' +
      esc(t('admin.addDepartment')) + '"></span>' + btn('+', 'id="add-dept"', 'link-v') + '</div>' +
    '<div class="section">' + esc(t('admin.years')) + '</div>' +
    groups + orphans.map(yearBlock).join('') +
    '<div class="frow"><span class="frow-v"><input id="new-year" placeholder="' +
      esc(t('admin.addYear')) + '"></span>' + btn('+', 'id="add-year"', 'link-v') + '</div>' +
    subjectPanel() +
    '</div>';
}

/** ربط الأحداث */
export function mount(root, ctx) {
  const after = function () { ctx.reloadTree(); };
  mountPanel(root, ctx, after);
  let termId = null;

  qs('#add-dept', root).addEventListener('click', async function () {
    const name = qs('#new-dept', root).value.trim();
    if (!name) return;
    try { await addDepartment(name); after(); } catch (e) { toast(safeMsg(e)); }
  });

  qs('#add-year', root).addEventListener('click', async function () {
    const name = qs('#new-year', root).value.trim();
    const dept = (ctx.departments || [])[0];
    if (!name) return;
    try { await addYear(name, dept ? dept.id : null); after(); } catch (e) { toast(safeMsg(e)); }
  });

  Array.prototype.forEach.call(root.querySelectorAll('[data-ren-dept]'), function (b) {
    b.addEventListener('click', async function () {
      const name = window.prompt(t('d.edit'));
      if (!name) return;
      try { await renameDepartment(b.getAttribute('data-ren-dept'), name); after(); }
      catch (e) { toast(safeMsg(e)); }
    });
  });

  Array.prototype.forEach.call(root.querySelectorAll('[data-del-dept]'), function () {});

  Array.prototype.forEach.call(root.querySelectorAll('[data-add-term]'), function (b) {
    b.addEventListener('click', async function () {
      const id = b.getAttribute('data-add-term');
      const name = qs('[data-term-for="' + id + '"]', root).value.trim();
      if (!name) return;
      try { await addTerm(id, name); after(); } catch (e) { toast(safeMsg(e)); }
    });
  });

  Array.prototype.forEach.call(root.querySelectorAll('[data-add-subject]'), function (b) {
    b.addEventListener('click', function () {
      termId = b.getAttribute('data-add-subject');
      const panel = qs('#subj-panel', root);
      panel.classList.remove('hidden');
      qs('#subj-hint', root).textContent = t('d.addSubjectHint', { y: '', t: '' });
      qs('#subj-name', root).focus();
    });
  });

  qs('[data-save-subject]', root).addEventListener('click', async function () {
    const name = qs('#subj-name', root).value.trim();
    if (!name || !termId) return;
    try { await addSubject(termId, name); after(); } catch (e) { toast(safeMsg(e)); }
  });

  Array.prototype.forEach.call(root.querySelectorAll('[data-del]'), function (b) {
    b.addEventListener('click', async function () {
      if (!window.confirm(t('common.delete') + '?')) return;
      const table = b.getAttribute('data-del');
      const id = b.getAttribute('data-id');
      try {
        if (table === 'departments') await removeDepartment(id);
        else await remove(table, id);
        after();
      } catch (e) { toast(safeMsg(e)); }
    });
  });
}
