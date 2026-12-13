/**
 * إعادة تحميل «نضيفة»: بتشيل تفضيلات الواجهة المخزنة وتفتح الصفحة بنسخة جديدة.
 * مفيدة جوه متصفح تيليجرام الداخلي اللي بيفضل ماسك نسخة قديمة.
 */
export function hardRefresh() {
  try { localStorage.removeItem('mozakra.ui.v1'); } catch (e) {}
  const params = new URLSearchParams(location.search || '');
  params.delete('v');
  params.set('v', String(Date.now()));
  location.replace(location.origin + location.pathname + '?' + params.toString() + (location.hash || ''));
}
