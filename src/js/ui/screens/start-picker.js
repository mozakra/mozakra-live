/**
 * اختيار بداية الجلسة: 3 طرق — لما أدوس ستارت، بعد عدد دقايق، أو في وقت محدد.
 * الوقت المحدد بيتجاب من دروداونز بتاعتنا (يوم/ساعة/دقيقة) مش date input بتاع المتصفح،
 * وبيتخزن UTC صح، ومينفعش وقت في الماضي.
 */
import { esc, qs } from '../dom.js';
import { t } from '../i18n.js';
import { dd, mountDropdowns } from '../dropdown.js';

export const MIN_DELAY = 1;
// المدى المعلن للمستخدم: من 1 لـ 120 دقيقة — والتحقق بيمشي على نفس الرقم ده
// (كان 15، فالنص كان بيقول 120 والشاشة بترفض بعد 15)
export const MAX_DELAY = 120;

/** الحالة الابتدائية: «لما أدوس ابدأ» مختار — ده اللي 99% من الناس عايزينه */
export function startState() {
  return { mode: 'manual', delay: '', day: '', hour: '', minute: '' };
}

/** يومين بالأرقام اللاتينية: 12/10 */
function dmy(d) { return d.getDate() + '/' + (d.getMonth() + 1); }

/** اختيارات الأيام: النهاردة + الـ13 يوم اللي بعدها */
function dayOptions() {
  const out = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = 0; i < 14; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    const id = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
    const label = (i === 0 ? t('d.dayToday') : i === 1 ? t('d.tomorrow') : t('d.dayWord')) + ' · ' + dmy(d);
    out.push({ id: id, label: label });
  }
  return out;
}

/** اختيارات الساعات والدقايق */
function hourOptions() {
  const out = [];
  for (let h = 0; h < 24; h++) out.push({ id: String(h), label: String(h).padStart(2, '0') });
  return out;
}
function minuteOptions() {
  const out = [];
  for (let m = 0; m < 60; m += 5) out.push({ id: String(m), label: String(m).padStart(2, '0') });
  return out;
}

/** بلوك الواجهة: 3 اختيارات + مكان اختيار الوقت المحدد */
export function startBlock(state) {
  function radio(val, label, extra) {
    return '<label class="radio-row"><input type="radio" name="ns-start" value="' + val + '"' +
      (state.mode === val ? ' checked' : '') + '><span>' + label + '</span>' + (extra || '') + '</label>';
  }
  return '<div class="frow-col"><span class="frow-l">' + esc(t('d.starts')) + '</span>' +
    radio('manual', esc(t('d.startManual'))) +
    radio('delay', esc(t('d.startAfter')),
      '<input id="ns-delay" class="num-inp" type="number" inputmode="numeric" min="' + MIN_DELAY +
      '" max="' + MAX_DELAY + '" placeholder="' + esc(t('d.delayInvalid')) + '" value="' + esc(state.delay) + '">' +
      '<span>' + esc(t('d.minWord')) + '</span>') +
    radio('at', esc(t('d.startExact'))) +
    '<div id="ns-at-slot"></div></div>';
}

/** حقول الوقت المحدد: تاريخ + ساعة + دقيقة، كلها دروداون من عندنا */
function atHtml(state) {
  return '<div class="at-grid">' +
    '<div class="at-col"><span class="frow-l">' + esc(t('d.date')) + '</span>' +
      dd('at-day', t('d.date'), dayOptions(), state.day, t('d.pickDate')) + '</div>' +
    '<div class="at-col"><span class="frow-l">' + esc(t('d.hour')) + '</span>' +
      dd('at-hour', t('d.hour'), hourOptions(), state.hour, t('d.pickHour')) + '</div>' +
    '<div class="at-col"><span class="frow-l">' + esc(t('d.minute')) + '</span>' +
      dd('at-min', t('d.minute'), minuteOptions(), state.minute, t('d.pickMinute')) + '</div>' +
    '</div>';
}

/** ربط الأحداث: أي تغيير بيبلغ الشاشة عشان تحدّث الملخص وزرار النشر */
export function mountStart(root, state, onChange) {
  const slot = qs('#ns-at-slot', root);

  /** رسم حقول الوقت المحدد لما يختار الوضع التالت */
  function paintAt() {
    if (!slot) return;
    slot.innerHTML = state.mode === 'at' ? atHtml(state) : '';
    if (state.mode !== 'at') return;
    mountDropdowns(slot, function (name, val) {
      if (name === 'at-day') state.day = val;
      if (name === 'at-hour') state.hour = val;
      if (name === 'at-min') state.minute = val;
      onChange();
    });
  }

  Array.prototype.forEach.call(root.querySelectorAll('input[name="ns-start"]'), function (r) {
    r.addEventListener('change', function () { state.mode = r.value; paintAt(); onChange(); });
  });
  const d = qs('#ns-delay', root);
  if (d) d.addEventListener('input', function () {
    state.delay = d.value;
    // أي كتابة في خانة الدقايق معناها إنه اختار "تبدأ بعد"
    state.mode = 'delay';
    const radio = root.querySelector('input[name="ns-start"][value="delay"]');
    if (radio && !radio.checked) radio.checked = true;
    onChange();
  });
  paintAt();
}

/**
 * وقت البداية النهائي.
 * manual: من لحظة الضغط على "ابدأ الجلسة". delay: دلوقتي + الدقايق. at: التاريخ والوقت المختارين.
 * بيرجع {ok:false, why} لو ناقص اختيار (at) أو الوقت عدّى (past) أو الرقم غلط (range).
 */
export function readStart(state) {
  if (!state.mode) return { ok: false, why: 'mode' };
  if (state.mode === 'manual') return { ok: true, at: new Date() };
  if (state.mode === 'at') {
    if (!state.day || state.hour === '' || state.minute === '') return { ok: false, why: 'at' };
    const p = String(state.day).split('-');
    const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]),
      Number(state.hour), Number(state.minute), 0, 0);
    if (isNaN(d.getTime())) return { ok: false, why: 'at' };
    if (d.getTime() <= Date.now()) return { ok: false, why: 'past' };
    return { ok: true, at: d };
  }
  const n = Number(String(state.delay).trim());
  if (!Number.isInteger(n) || n < MIN_DELAY || n > MAX_DELAY) return { ok: false, why: 'range' };
  return { ok: true, at: new Date(Date.now() + n * 60000) };
}
