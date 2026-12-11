/**
 * الشجرة الدراسية: السنوات → الترمات → المواد.
 * القراءة للكل، والكتابة للأدمن فقط (والأمان في RLS مش هنا).
 */
import { requireDb, humanError } from '../lib/supabase.js';
import * as cache from './cache.js';

const TREE = 'id, name, position, department_id, terms(id, name, position, subjects(id, name, position))';

/** ترتيب حسب position */
function byPos(a, b) { return (a.position || 0) - (b.position || 0); }

/** كل السنوات بالترمات والمواد، مرتبة */
export async function listTree() {
  const sb = requireDb();
  const { data, error } = await sb.from('years').select(TREE).order('position');
  if (error) throw new Error(humanError(error));
  return (data || []).map(function (y) {
    return Object.assign({}, y, {
      terms: (y.terms || []).sort(byPos).map(function (t) {
        return Object.assign({}, t, { subjects: (t.subjects || []).sort(byPos) });
      })
    });
  });
}

/** مواد ترم معيّن — استعلام على subjects بـterm_id من السيرفر (مش فلترة في المتصفح) */
export async function listSubjectsByTerm(termId) {
  if (!termId) return [];
  const sb = requireDb();
  const { data, error } = await sb.from('subjects')
    .select('id, name, position').eq('term_id', termId).order('position');
  if (error) throw new Error(humanError(error));
  return (data || []).map(function (s) { return { id: s.id, label: s.name }; });
}

/** إدخال صف جديد في جدول من جدول الشجرة */
async function write(table, row) {
  const sb = requireDb();
  const { data, error } = await sb.from(table).insert(row).select('id').single();
  if (error) throw new Error(humanError(error));
  return data;
}

/** كل الأقسام مرتبة */
export function listDepartments() {
  // الأقسام بتتغيرش كتير: كاش 20 ثانية يمنع RTT في كل زيارة للمكتبة أو شاشة جديدة
  return cache.once('departments', 20000, async function () {
    const sb = requireDb();
    const { data, error } = await sb.from('departments').select('id, name, position').order('position');
    if (error) throw new Error(humanError(error));
    return data || [];
  });
}

/** إضافة قسم (أدمن) */
export async function addDepartment(name) {
  return write('departments', { name: name.trim(), position: Date.now() });
}

/** تعديل اسم قسم (أدمن) */
export async function renameDepartment(id, name) {
  return rename('departments', id, name);
}

/** حذف قسم (أدمن) — السنوات بتفضل موجودة من غير قسم */
export async function removeDepartment(id) {
  return remove('departments', id);
}

/** إضافة سنة (أدمن) — ممكن تتبع قسم */
export async function addYear(name, departmentId) {
  const row = { name: name.trim(), position: Date.now() };
  if (departmentId) row.department_id = departmentId;
  return write('years', row);
}

/** إضافة ترم (أدمن) */
export async function addTerm(yearId, name) {
  return write('terms', { year_id: yearId, name: name.trim(), position: Date.now() });
}

/** إضافة مادة (أدمن) */
export async function addSubject(termId, name) {
  return write('subjects', { term_id: termId, name: name.trim(), position: Date.now() });
}

/** تعديل اسم عنصر في الشجرة (أدمن) */
export async function rename(table, id, name) {
  const sb = requireDb();
  const { error } = await sb.from(table).update({ name: name.trim() }).eq('id', id);
  if (error) throw new Error(humanError(error));
}

/** حذف عنصر من الشجرة (أدمن) */
export async function remove(table, id) {
  const sb = requireDb();
  const { error } = await sb.from(table).delete().eq('id', id);
  if (error) throw new Error(humanError(error));
}
