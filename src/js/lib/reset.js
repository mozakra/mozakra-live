/**
 * إعادة تحميل «نضيفة»: بتشيل تفضيلات الواجهة المخزنة وتفتح الصفحة بنسخة جديدة.
 * مفيدة جوه متصفح تيليجرام الداخلي اللي بيفضل ماسك نسخة قديمة.
 */
export function hardRefresh() {
  try { localStorage.removeItem('mozakra.ui.v1'); } catch (e) {}
  const url = location.origin + location.pathname + '?v=' + Date.now() + (location.hash || '');
  location.replace(url);
}
