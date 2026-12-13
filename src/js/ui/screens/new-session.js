/**
 * إنشاء جلسة (تصميم 05): القسم → السنة → الترم → المادة (مفلترة بالترم)، المدة، الفترات،
 * وقت البداية، الهدف. الترم اختيار عادي بيفلتر المواد، وتغييره بيفضّي المادة.
 */
import { esc, qs, busy, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { band, head, fieldCol, chips } from '../design.js';
import { clock, durText, countOf } from '../../lib/format.js';
import { createSession } from '../../data/sessions.js';
import { startState, startBlock, mountStart, readStart } from './start-picker.js';
import { dd, mountDropdowns, ddValue } from '../dropdown.js';
import { numField, mountNumFields } from '../numfield.js';
import { go } from '../../lib/nav.js';

/** سنوات القسم المختار */
function yearsOf(tree, deptId) {
  return (tree || []).filter(function (y) { return !deptId || y.department_id === deptId; });
}

/** الترمات بتاعة الدفعة */
function termsOf(tree, yearId) {
  const y = (tree || []).filter(function (x) { return x.id === yearId; })[0];
  return y ? (y.terms || []) : [];
}

/** إجمالي دقايق الجلسة: الفترات + الراحات اللي بينها */
function totalMinutes(periods, minutes, breakMin) {
  return periods * minutes + Math.max(periods - 1, 0) * breakMin;
}

/** وقت النهاية: البداية + إجمالي الدقايق */
function endFor(startMs, periods, minutes, breakMin) {
  return new Date(startMs + totalMinutes(periods, minutes, breakMin) * 60000);
}

/** الشاشة */
export function newView(ctx) {
  const tree = ctx.tree || [];
  const depts = ctx.departments || [];
  const me = ctx.me || {};
  const state = {
    dept: '',          // مفيش اختيار تلقائي: المستخدم هو اللي يختار
    year: '',
    term: '',          // الترم اختيار، وبيفلتر المواد
    subject: '',       // الاختيار بيتحفظ هنا عشان أي إعادة رسم متضيّعوش
    periods: 1,
    minutes: 25,
    breakMin: 10,
    goal: ''
  };
  const start = startState();
  const subsCache = {};   // termId → مواد الترم (من السيرفر)
  let loading = '';       // الترم اللي بيتحمّل دلوقتي

  const html = '<div class="page page--nsbar">' +
    '<div class="topband"><span>' + esc(t('d.newSession')) + '،</span>' +
      '<span id="ns-band"></span></div>' +
    // العنوان الكبير مكرر مع الشريط اللي فوق (بيقول نفس الكلام) — بنختصره عشان
    // الأساسيات وزرار البدء يبانوا من غير سكرول على موبايل 390.
    head('', t('d.newSession'), { small: true }) +
    '<div class="ns-body">' +
      // أول استخدام: هدف + مدة + زرار. الباقي في «خيارات متقدمة» مطوية
      // العنوان مكرر: الـplaceholder بيقول نفس الكلام
      '<div class="frow-col"><input id="ns-goal" class="fld" maxlength="90" placeholder="' +
        esc(t('d.sessionGoalPh')) + '" aria-label="' + esc(t('d.sessionGoal')) + '"></div>' +
      // الأساسيات بالترتيب الطبيعي للقرار: كام فترة، كل واحدة قد إيه، والراحة قد إيه.
      // دي ظاهرة على طول وباختيارات سريعة — مش جوه «خيارات متقدمة».
      numField({ name: 'periods', label: t('d.periods'), value: state.periods,
        min: 1, max: 6, unit: t('d.periodsWord'), presets: [1, 2, 3, 4] }) +
      numField({ name: 'minutes', label: t('d.periodUnit'), value: state.minutes,
        min: 1, max: 120, step: 1, unit: t('d.minWord'), presets: [15, 25, 40, 50] }) +
      numField({ name: 'breakMin', label: t('d.breakLen'), value: state.breakMin,
        min: 0, max: 30, step: 1, unit: t('d.minWord'), presets: [5, 10, 15, 20] }) +
      // سطر تذكير واحد جوه الفورم — مكانه هنا مش في الشريط اللازق
      '<div class="state-note">' + esc(t('d.startSessionHint')) + '</div>' +
      // المتقدم (المادة والقسم وطريقة البداية) تحت خالص ومطوي
      '<details class="adv"><summary>' + esc(t('d.advanced')) + '</summary>' +
        (depts.length ? fieldCol(t('d.department'), chips('dept', depts.map(function (d) {
          return { id: d.id, label: d.name, on: d.id === state.dept };
        }))) : '') +
        '<div id="ns-year-slot"></div>' +
        '<div id="ns-subject-slot"></div>' +
        startBlock(start) +
      '</details>' +
    '</div>' +
    // شريط سفلي لازق فوق شريط التنقّل: سطر ملخص قصير + زرار البدء، الاتنين في متناول الإبهام
    '<div class="ns-foot"><div class="ns-foot-in">' +
      '<div class="ns-sumrow"><span class="ns-need" id="ns-need"></span>' +
        '<span class="ns-sum" id="ns-sum"></span>' +
        '<span class="ns-end" id="ns-end"></span></div>' +
      '<div id="ns-msg"></div>' +
      '<button type="button" class="btn-lemon" data-create>' + esc(t('d.startSession')) + '</button>' +
    '</div></div>' +
  '</div>';

  return {
    html: html,
    mount: function (root) {
      /** جلب مواد الترم من السيرفر مرة واحدة، وبعدها بنعيد الرسم */
      /** مواد الترم من الشجرة اللي المكتبة بتقرأ منها — نفس المصدر، مفيش استعلام مباشر */
      function loadSubs(termId) {
        if (!termId) return;
        if (!subsCache[termId]) {
          const out = [];
          (tree || []).forEach(function (y) {
            (y.terms || []).forEach(function (tm) {
              if (tm.id !== termId) return;
              (tm.subjects || []).forEach(function (sub) { out.push({ id: sub.id, label: sub.name }); });
            });
          });
          subsCache[termId] = out;
        }
        loading = '';
        refresh();
      }

      /** إعادة رسم السنة والمواد + صندوق الملخص */
      /** زرار النشر مقفول لحد ما كل الحقول المطلوبة تتحدد يدويًا */
      function syncCreate() {
        const goalEl = qs('#ns-goal', root);
        // الإجباري: هدف الجلسة + طريقة البداية. القسم/السنة/الترم/المادة اختياريين
        // الإجباري الوحيد: هدف الجلسة. طريقة البداية ليها افتراضي («لما أدوس ابدأ»)
        const val = function (n) {
          const el = qs('[data-nf-inp="' + n + '"]', root);
          return el ? Number(el.value) || 0 : 0;
        };
        // نفس سقف الداتابيز (480 دقيقة): الفورم مايقبلش خطة السيرفر بيرفضها
        const pds = val('periods'), mins = val('minutes'), brk = val('breakMin');
        const totalMin = pds * mins + Math.max(pds - 1, 0) * brk;
        const over = totalMin > 480;
        const ready = Boolean(goalEl && goalEl.value.trim()) && !over;
        const btn = qs('[data-create]', root);
        if (!btn) return;
        btn.disabled = !ready;
        btn.setAttribute('aria-disabled', ready ? 'false' : 'true');
        // الزرار اسمه ثابت «ابدأ الجلسة» — قبل كده كان بيتغيّر لـ«اكتب هدف الجلسة»
        // فكان بيتقري كأنه لافتة على خانة الهدف اللي تحت الشريط.
        // اللي ناقص بيتقال في سطر صغير فوق الزرار، مش على الزرار نفسه.
        btn.textContent = over ? t('d.maxSession') : t('d.startSession');
        const needEl = qs('#ns-need', root);
        const rowEl = qs('.ns-sumrow', root);
        if (needEl && rowEl) {
          const need = !ready && !over;
          needEl.textContent = need ? t('d.writeGoalFirst') : '';
          rowEl.classList.toggle('need', need);
        }
      }

      function refresh() {
        // السنة مش بتظهر غير لما يختار قسم
        const ys = state.dept ? yearsOf(tree, state.dept) : [];
        // فحص null: الشيب ممكن يتدوس بعد ما الشاشة تكون اتغيّرت، والعنصر مش موجود
        const yearSlot = qs('#ns-year-slot', root);
        if (yearSlot) {
          yearSlot.innerHTML = ys.length
            ? fieldCol(t('d.year'), chips('year', ys.map(function (y, i) {
              return { id: y.id, label: String(i + 1), on: y.id === state.year };
            }))) : '';
        }
        // الترتيب: السنة ← الترم (اختيار) ← المادة (مفلترة بالترم)
        const terms = state.year ? termsOf(tree, state.year) : [];
        const subs = state.term ? (subsCache[state.term] || []) : [];
        const waiting = Boolean(state.term && loading === state.term && !subsCache[state.term]);
        let picks = '';
        if (terms.length) {
          picks += '<div class="frow"><span class="frow-l">' + esc(t('d.term')) + '</span>' +
            dd('term', t('d.term'), terms.map(function (x, i) {
              return { id: x.id, label: String(i + 1) + ' · ' + x.name };
            }), state.term, t('d.pickTerm')) + '</div>';
        }
        if (state.term && waiting) {
          picks += '<div class="state-note">' + esc(t('d.loadingSubjects')) + '</div>';
        } else if (state.term) {
          picks += subs.length
            ? '<div class="frow"><span class="frow-l">' + esc(t('session.subject')) + '</span>' +
              dd('subject', t('session.subject'),
                [{ id: '', label: t('d.noSubject') }].concat(subs), state.subject, t('d.pickSubject')) + '</div>'
            // مفيش مواد = ملاحظة محايدة مش خطأ: المادة اختيارية والزرار شغال
            : '<div class="state-note">' + esc(t('d.noSubjectsForTerm')) + '</div>';
        }
        const subjSlot = qs('#ns-subject-slot', root);
        if (!subjSlot) return;   // الشاشة اتغيّرت: مفيش حاجة نرسمها ومش هنكسر
        subjSlot.innerHTML = picks;
        paintSummary();
        // ربط تغيير المادة بتحديث حالة الزرار (من غير إعادة رسم تفضّي الاختيار)
        mountDropdowns(subjSlot, function (name, val) {
          if (name === 'term') {
            state.term = val;
            state.subject = '';       // تغيير الترم بيمسح المادة
            refresh();
            loadSubs(val);
            return;
          }
          if (name !== 'subject') return;
          state.subject = val;
          syncCreate();
        });
        syncCreate();
        const pick = readStart(start);
        const why = {
          mode: t('d.pickStart'),
          at: t('d.pickWhen'),
          past: t('d.pastTime'),
          range: t('d.delayInvalid')
        };
        // خانة التأجيل فاضية = مفيش رسالة لسه: الـplaceholder جوه الخانة هو اللي بيقول المدى.
        // قبل كده كان النص نفسه بيتكتب فوق الخانة كسطر عريض، فكان بيتكرر مرتين.
        const emptyDelay = String((start && start.delay) || '').trim() === '';
        qs('#ns-end', root).textContent = pick.ok
          ? t('d.endsAt', { time: clock(endFor(pick.at.getTime(), state.periods, state.minutes,
            state.breakMin).toISOString()) })
          : (pick.why === 'range' && emptyDelay ? '' : (why[pick.why] || t('d.delayInvalid')));
        fitBar();
      }

      /**
       * سطر الملخص: «4 فترات × 40 دقيقة + 3 راحات × 10» وتحته الإجمالي بالساعات.
       * الراحات بتتحسب بين الفترات بس (فترة أقل بواحد)، ونفس حساب وقت النهاية.
       */
      function paintSummary() {
        const brk = Math.max(state.periods - 1, 0);
        // العربي: «فترتين، كل واحدة 40 دقيقة، وراحة 10 دقايق» — الرقم بيتشال مع فترتين
        const ar = document.documentElement.lang === 'ar';
        const per = countOf(state.minutes, 'minute');
        const tail = brk ? (ar ? '، وراحة ' : ' + ') + countOf(state.breakMin, 'minute') : '';
        let line;
        if (!ar) {
          line = countOf(state.periods, 'period') + ' × ' + per + (brk ? ' + ' + countOf(brk, 'break') + ' × ' + countOf(state.breakMin, 'minute') : '');
        } else if (state.periods === 1) {
          line = 'فترة واحدة، ' + per + tail;
        } else if (state.periods === 2) {
          line = 'فترتين، كل واحدة ' + per + tail;
        } else {
          line = countOf(state.periods, 'period') + '، كل واحدة ' + per + tail;
        }
        const sumEl = qs('#ns-sum', root);
        if (sumEl) sumEl.textContent = line;
        const totEl = qs('#ns-tot', root);
        if (totEl) {
          // فترة واحدة: الشريط والملخص كفاية، مفيش سطر «المجموع» يكرر نفس الرقم
          totEl.textContent = state.periods > 1 ? t('d.totalIs', {
            d: durText(totalMinutes(state.periods, state.minutes, state.breakMin))
          }) : '';
        }
        // الشريط العلوي بيعرض نفس الاختيار الحالي مش قيمة ثابتة
        const bandEl = qs('#ns-band', root);
        if (bandEl) bandEl.textContent = line;
      }

      /**
       * ارتفاع الشريط اللازق بيتقاس من الدوم وبيسكن في --ns-bar-h،
       * فالمساحة تحت آخر عنصر في الصفحة دايمًا أكبر من الشريط (مفيش حاجة بتتخبى تحته).
       */
      function fitBar() {
        const foot = qs('.ns-foot', root);
        const page = qs('.page', root);
        if (!foot || !page) return;
        const h = Math.ceil(foot.getBoundingClientRect().height);
        if (h > 0) page.style.setProperty('--ns-bar-h', h + 'px');
        // ارتفاع شريط التنقّل الحقيقي (مش 62 الثابتة): الشريط بيقف فوقه بالظبط
        const tab = document.querySelector('.tabbar');
        const th = tab ? Math.ceil(tab.getBoundingClientRect().height) : 0;
        page.style.setProperty('--ns-tab-h', th + 'px');
      }

      root.addEventListener('click', function (e) {
        const b = e.target.closest('[data-chip]');
        if (!b) return;
        const group = b.getAttribute('data-chip');
        const val = b.getAttribute('data-val');
        Array.prototype.forEach.call(root.querySelectorAll('[data-chip="' + group + '"]'), function (o) {
          o.classList.remove('on');
        });
        b.classList.add('on');
        if (group === 'dept') {
          state.dept = val;
          state.year = '';        // اختيار القسم بيفضّي السنة والترم والمواد
          state.term = '';
          state.subject = '';
        }
        if (group === 'year') { state.year = val; state.term = ''; state.subject = ''; }
        refresh();
      });

      // الحقول الرقمية: كل تغيير بيعيد حساب الملخص ووقت النهاية
      // نفس الحدود بالظبط وقت الكتابة اليدوية كمان (مش بس في الزرار)
      mountNumFields(root, {
        periods: { min: 1, max: 6 },
        minutes: { min: 1, max: 120 },
        breakMin: { min: 0, max: 30 }
      }, function (name, val) {
        if (name === 'periods') state.periods = val;
        if (name === 'minutes') state.minutes = val;
        if (name === 'breakMin') state.breakMin = val;
        refresh();
      });

      const goalInput = qs('#ns-goal', root);
      if (goalInput) goalInput.addEventListener('input', syncCreate);
      // «افتح فترة كمان»: هدف الجلسة اللي خلصت بيتعبّى لوحده في الفورم
      try {
        const carried = sessionStorage.getItem('sesh:newgoal');
        if (carried && goalInput) {
          goalInput.value = carried;
          sessionStorage.removeItem('sesh:newgoal');
          syncCreate();
        }
      } catch (e) {}

      mountStart(root, start, refresh);
      qs('[data-create]', root).addEventListener('click', function (e) {
        create(e.currentTarget, root, state, start);
      });
      refresh();
      if (state.term) loadSubs(state.term);
      fitBar();
      window.addEventListener('resize', fitBar);
    }
  };
}

/** تنفيذ الإنشاء */
async function create(btn, root, state, start) {
  const subjectId = state.subject || ddValue(root, 'subject');
  const subjectTitle = (root.querySelector('[data-dd="subject"] .dd-t') || {}).textContent || '';
  const msg = qs('#ns-msg', root);
  const goalEl = qs('#ns-goal', root);
  msg.innerHTML = '';
  const goal = goalEl ? goalEl.value.trim() : '';
  if (!goal) {
    msg.innerHTML = '<div class="form-err">' + esc(t('d.goalRequired')) + '</div>';
    if (goalEl) goalEl.focus();
    return;
  }
  const pick = readStart(start);
  if (!pick.ok) {
    msg.innerHTML = '<div class="form-err">' + esc(t('d.delayInvalid')) + '</div>';
    return;
  }
  // القسم/السنة/الترم/المادة اختياريين: الجلسة بتتعمل من غير مادة لو المستخدم مش عارفها
  const title = subjectTitle || goal;
  busy(btn, true);
  try {
    const created = await createSession({
      subjectId: subjectId || null,
      title: title,
      goal: goal,
      startsAt: pick.at.toISOString(),
      periods: state.periods,
      periodMinutes: state.minutes,
      breakMinutes: state.breakMin,
      visibility: 'cohort'
    });
    go('#/session/' + created.id);
  } catch (err) {
    msg.innerHTML = '<div class="form-err">' + esc(safeMsg(err)) + '</div>';
    busy(btn, false);
  }
}
