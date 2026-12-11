/**
 * الاحتفال على مستويين:
 * 1) احتفال الفترة: كارت صغير بعد كل فترة، بيتكرر مع كل فترة في الجلسة.
 * 2) احتفال نهاية الجلسة: شاشة كاملة، الأرقام فيها هي البطل، ومرة واحدة بس في آخر الجلسة.
 *    جملة النهاية مش من بنك جمل الفترات، وممكن تبقى جملة هدف الأسبوع لو اتحقق هنا.
 */
import { esc } from './dom.js';
import { t } from './i18n.js';
import { duration, countOf } from '../lib/format.js';
import { celebrationHtml, lineCardHtml, lineFor } from '../lib/lines.js';

// جمل نهاية الجلسة — مكتوبة للنهاية، مش من بنك جمل الفترات
const END_LINES = [
  'خلصتها. الوقت ده بقى مذاكرة حقيقية مش نية.',
  'الجلسة دي خلصت كاملة. ده اللي بيفرق.',
  'كل دقيقة في الجلسة دي انت اللي عملتها.'
];

/** كارت احتفال الفترة: علامة صح + جملة اللحظة + زرار واحد */
export function showCelebration(sessionId, moment, name) {
  const body = celebrationHtml(sessionId, moment, name);
  if (!body) return;
  const wrap = document.createElement('div');
  wrap.className = 'confirm';
  wrap.innerHTML = '<div class="confirm-card cele-card" role="dialog" aria-modal="true">' +
    '<div class="cele-badge" aria-hidden="true">&#10003;</div>' +
    body +
    '<button type="button" class="btn-lemon mt" data-ok>' + esc(t('d.close')) + '</button>' +
    '</div>';
  document.body.appendChild(wrap);
  wrap.querySelector('[data-ok]').addEventListener('click', function () {
    if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
  });
}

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
    : '<p class="bigcele-t">' + esc(END_LINES[Math.floor(Math.random() * END_LINES.length)]) + '</p>';
  wrap.innerHTML = '<div class="bigcele-card" role="dialog" aria-modal="true">' +
    '<div class="bigcele-badge" aria-hidden="true">&#10003;</div>' +
    '<div class="bigcele-k">' + esc(t('d.sessionDone')) + '</div>' +
    '<div class="bigcele-n">' + esc(duration(i.minutes || 0)) + '</div>' +
    '<div class="bigcele-s">' + esc(countOf(i.periods || 1, 'period') + ' × ' +
      countOf(i.periodMinutes || 0, 'minute')) + '</div>' +
    line +
    '<button type="button" class="btn-lemon mt" data-ok>' + esc(t('d.close')) + '</button>' +
    '</div>';
  document.body.appendChild(wrap);
  wrap.querySelector('[data-ok]').addEventListener('click', function () {
    if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
  });
}
