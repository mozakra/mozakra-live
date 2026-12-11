/**
 * الاحتفال على مستويين:
 * 1) احتفال الفترة: كارت صغير بعد كل فترة، بيتكرر مع كل فترة في الجلسة.
 * 2) احتفال نهاية الجلسة: شاشة كاملة، الأرقام فيها هي البطل، ومرة واحدة بس في آخر الجلسة.
 *    جملة النهاية مش من بنك جمل الفترات، وممكن تبقى جملة هدف الأسبوع لو اتحقق هنا.
 */
import { esc } from './dom.js';
import { t } from './i18n.js';
import { duration, countOf } from '../lib/format.js';
import { lineCardHtml, lineFor } from '../lib/lines.js';

// جمل نهاية الجلسة — مكتوبة للنهاية، مش من بنك جمل الفترات
/**
 * احتفال نهاية الجلسة: شاشة كاملة، الوقت الكلي هو البطل.
 * info: { minutes, periods, periodMinutes, name, weeklyGoal }
 * weeklyGoal: لو الهدف الأسبوعي اتحقق في الجلسة دي، الجملة تبقى جملة الهدف.
 */
export function showSessionEnd(info) {
  const i = info || {};
  const wrap = document.createElement('div');
  wrap.className = 'bigcele';
  const line = i.weeklyGoal
    ? lineCardHtml(lineFor('celebration_weekly_goal', 'endgoal:' + (i.minutes || 0)), i.name)
    : lineCardHtml(lineFor('celebration_big', 'endbig:' + (i.minutes || 0)), i.name);
  wrap.innerHTML = '<div class="bigcele-card" role="dialog" aria-modal="true">' +
    '<div class="bigcele-badge" aria-hidden="true">&#10003;</div>' +
    '<div class="bigcele-k">' + esc(t('d.sessionDone')) + '</div>' +
    '<div class="bigcele-n">' + esc(duration(i.minutes || 0)) + '</div>' +
    // «فترة واحدة، دقيقة واحدة» لما تبقى فترة واحدة، والضرب لما يكونوا أكتر من واحدة
    '<div class="bigcele-s">' + esc(countOf(i.periods || 1, 'period') +
      ((i.periods || 1) > 1 ? ' × ' : '، ') + countOf(i.periodMinutes || 0, 'minute')) + '</div>' +
    line +
    '<button type="button" class="btn-lemon mt" data-ok>' + esc(t('d.ok')) + '</button>' +
    '</div>';
  document.body.appendChild(wrap);
  wrap.querySelector('[data-ok]').addEventListener('click', function () {
    if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
  });
}
