/**
 * شات الجلسة (زي واتساب): الرسالة تظهر فورًا قبل رد السيرفر، وبعدها تتأكد
 * أو تتعلّم كفاشلة مع زرار إعادة إرسال. رسايل غيرك تتضاف كعنصر جديد بس،
 * من غير أي إعادة رسم للشات ولا للغرفة. مستمع واحد بس على القناة.
 */
import { esc, qs, safeMsg } from '../dom.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { CONFIG } from '../../lib/config.js';
import { t12 } from '../../lib/format.js';
import { listMessages, listMessagesSince, sendMessage } from '../../data/chat.js';
import { serverNow } from '../../lib/clock.js';

// أول تركيب بعد تحميل الصفحة: ننزل لآخر الشات. أي إعادة رسم بعد كده بتحافظ على المكان.
let firstMount = true;

/** بلوك الشات: الرسايل + مربع الكتابة الثابت تحت */
export function chatBlock(ctx, sessionId, opts) {
  const hideClosedNote = Boolean(opts && opts.hideClosedNote);
  // صاحب الجلسة مش في قايمة الأعضاء، فهو منضم بطبيعته
  const owner = Boolean(ctx.session && ctx.session.owner_id === ctx.me.id);
  const joined = owner || (ctx.members || []).some(function (m) { return m.user_id === ctx.me.id; });
  return '<div id="chat-box" class="chat-list"></div>' +
    '<button type="button" class="jump-latest" id="jump-latest" hidden>' +
      '<span>' + esc(t('d.jumpLatest')) + '</span><span class="jl-n" id="jl-n">0</span></button>' +
    (ctx.closed
      ? (hideClosedNote ? '' : '<div class="state-note">' + esc(t('chat.closed')) + '</div>')
      : !joined
      ? '<div class="state-note">' + esc(t('chat.joinFirst')) + '</div>'
      : '<form class="composer" id="chat-form">' +
          // textarea مش input: Enter بينزل سطر جديد ومش بيبعت (الإرسال بالزرار بس)
          '<textarea id="chat-input" rows="1" maxlength="' + CONFIG.CHAT_MAX_LEN + '" autocomplete="off" placeholder="' +
            esc(t('chat.placeholder')) + '"></textarea>' +
          '<button class="send" type="submit" aria-label="' + esc(t('chat.send')) + '">&#8593;</button>' +
        '</form>');
}

/** ربط الشات: تحميل مرة واحدة، اشتراك واحد، وإرسال متفائل */
export function mountChat(root, ctx, sessionId, opts) {
  const box = qs('#chat-box', root);
  if (!box) return;
  const form = qs('#chat-form', root);
  const input = qs('#chat-input', root);
  /** ارتفاع الخانة بيتبع الأسطر (سطر واحد لحد 3 سطور) */
  const fitInput = function () {
    if (!input || input.tagName !== 'TEXTAREA') return;
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 96) + 'px';
  };
  const myId = ctx.me.id;
  const jump = qs('#jump-latest', root);
  const jumpN = qs('#jl-n', root);
  /**
   * مربع الكتابة ثابت تحت، فلازم المحتوى ياخد padding سفلي بقيمته بالظبط
   * (المقاس الحقيقي مش تخمين)، وإلا آخر رسالة تختفي تحته.
   */
  const composer = qs('#chat-form', root);
  function syncComposer() {
    if (!composer) return;
    const h = Math.ceil(composer.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty('--composer-h', h + 'px');
  }
  syncComposer();
  window.addEventListener('resize', syncComposer);
  if (window.requestAnimationFrame) requestAnimationFrame(syncComposer);
  const pending = [];        // الرسايل اللي لسه بتتأكد عند السيرفر
  // أسماء الأعضاء جاهزة عندنا، فبنستخدمها لأي رسالة جديدة بدل ما نعمل كويري لكل رسالة
  let lastUid = null;        // آخر مرسل، عشان نجمّع رسايل نفس الشخص
  const names = {};
  (ctx.members || []).forEach(function (m) {
    if (m.profiles && m.profiles.full_name) names[m.user_id] = m.profiles.full_name;
  });
  let unseen = 0;

  /**
   * السكرول كله جوه حاوية الشات (#chat-box) — مفيش أي لمس للـwindow.
   * ده اللي بيمنع إن الصفحة تنزل لتحت لوحدها مع أي إعادة رسم.
   */
  const SCROLL_KEY = 'sesh.chat.scroll:' + sessionId;
  if (firstMount) {
    firstMount = false;
    try { sessionStorage.removeItem(SCROLL_KEY); } catch (e) {}
  }

  /** هل المستخدم واقف على آخر الشات؟ (بهامش 80px جوه الحاوية) */
  function nearBottom() {
    return box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  }

  /** نزّل لآخر رسالة جوه الحاوية بس */
  function toBottom() {
    box.scrollTop = box.scrollHeight;
    unseen = 0;
    if (jumpN) jumpN.textContent = '';
    if (jump) jump.hidden = true;
  }

  /** نحفظ مكان السكرول عشان يفضل زي ما هو بعد أي إعادة رسم */
  function saveScroll() {
    try { sessionStorage.setItem(SCROLL_KEY, String(Math.round(box.scrollTop))); } catch (e) {}
  }

  /** نرجّع المكان المحفوظ (لو المستخدم كان فوق)، وإلا ننزل لآخر مرة واحدة */
  function restoreScroll() {
    let saved = '';
    try { saved = sessionStorage.getItem(SCROLL_KEY) || ''; } catch (e) {}
    if (saved && Number(saved) > 0 && !nearBottom()) {
      box.scrollTop = Number(saved);
      return true;
    }
    return false;
  }

  /** بعد إضافة رسالة: ننزل لو احنا في الآخر، وإلا نعدّ ونظهر الزرار */
  function afterAppend(wasAtBottom) {
    if (wasAtBottom) { toBottom(); return; }
    unseen += 1;
    if (unseen < 1) return;
    if (jumpN) jumpN.textContent = String(unseen);
    if (jump) jump.hidden = false;
  }

  /** وقت الرسالة «2:32 م» (12 ساعة، أرقام لاتينية) */
  function clockTxt(iso) {
    return t12(iso ? new Date(iso) : new Date());
  }

  /**
   * عنصر رسالة واحدة. لو نفس المرسل اللي قبله: مفيش اسم ومفيش ذيل والمسافة 2px،
   * ولو مرسل جديد: مسافة 12px واسم (لغيرك بس) وذيل.
   */
  function msgEl(m, mine) {
    const div = document.createElement('div');
    const first = m.user_id !== lastUid;
    lastUid = m.user_id;
    div.className = 'msg' + (mine ? ' msg-mine' : '') + (first ? ' msg-first' : ' msg-cont');
    const name = (m.profiles && m.profiles.full_name) || '';
    div.innerHTML = (mine || !first || !name ? '' : '<div class="msg-h">' + esc(name) + '</div>') +
      '<div class="msg-b">' + esc(m.body) +
        '<span class="msg-t">' + esc(clockTxt(m.created_at)) + '</span></div>';
    if (m.id) div.dataset.id = m.id;
    if (m.seq !== undefined && m.seq !== null) div.dataset.seq = String(m.seq);
    div.dataset.ts = m.created_at || '';
    return div;
  }

  /** آخر فقاعة في كل مجموعة هي اللي بتاخد الذيل، والباقي حواف موحّدة */
  function markLast() {
    const all = box.querySelectorAll('.msg');
    for (let i = 0; i < all.length; i++) {
      const el = all[i], next = all[i + 1];
      const same = next && next.classList.contains('msg-cont') &&
        next.classList.contains('msg-mine') === el.classList.contains('msg-mine');
      el.classList.toggle('msg-last', !same);
    }
  }

  /** الرسالة بتتحط في مكانها حسب created_at (والتعادل بالـid)، مش على الآخر بالضرورة */
  function insertSorted(el) {
    const sq = Number(el.dataset.seq || 0);
    const ts = el.dataset.ts || '';
    if (!sq && !ts) { box.appendChild(el); return; }
    // الترتيب الرسمي seq (رتيب من السيرفر). الرسالة اللي لسه بتتبعت ملهاش seq،
    // فبتتحط في الآخر لحد ما السيرفر يرجّع seq بتاعها وبعدها بتتظبط مكانها.
    const t = Date.parse(ts) || 0;
    const kids = box.querySelectorAll('.msg');
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i];
      const ksq = Number(k.dataset.seq || 0);
      const kts = k.dataset.ts || '';
      if (!ksq && !kts) continue;
      const kt = Date.parse(kts) || 0;
      // وقت الإرسال الأول، وseq بيفصل لما الوقتين يتساووا
      const before = kt > t || (kt === t && sq && ksq && ksq > sq);
      if (before) { box.insertBefore(el, k); return; }
    }
    box.appendChild(el);
  }

  /** إضافة رسالة من غير أي مسح للي موجود */
  function append(m) {
    noteSeq(m);
    const k = keyOf(m);
    if (k) shown.add(k);
    const atBottom = nearBottom();
    const ph = box.querySelector('.state-note');
    if (ph) ph.remove();
    const mine = m.user_id === myId;
    const el = msgEl(m, mine);
    insertSorted(el);
    markLast();
    afterAppend(atBottom);
    return el;
  }

  if (jump) jump.addEventListener('click', toBottom);
  // سكرول الحاوية: بنحفظ المكان دايمًا، والزرار بيختفي لو المستخدم نزل لآخره بإيده
  box.addEventListener('scroll', function () {
    saveScroll();
    if (!jump || jump.hidden) return;
    if (nearBottom()) toBottom();
  }, { passive: true });

  // سجل الرسايل: مرة واحدة عند فتح الغرفة
  listMessages(sessionId).then(function (rows) {
    rows.forEach(function (m) { noteSeq(m); });
    if (!rows.length) {
      // جلسة مقفولة: سطر «الشات مقفول بعد نهاية الجلسة» تحت كفاية،
      // و«الشات مفتوح لو حبيت» بيتناقض معاه
      box.innerHTML = ctx.closed ? '' : '<div class="state-note">' + esc(t('d.chatEmpty')) + '</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    rows.forEach(function (m) { const k = keyOf(m); if (k) shown.add(k); frag.appendChild(msgEl(m, m.user_id === myId)); });
    box.appendChild(frag);
    markLast();
    // مرة واحدة عند التركيب: نرجّع مكان المستخدم لو كان فوق، وإلا ننزل لآخر الشات
    if (!restoreScroll()) toBottom();
  }).catch(function (e) { toast(safeMsg(e)); });

  // آخر seq شفناه — عليه بنحسب اللي فاتنا (الترتيب الرسمي للرسايل)
  let lastSeq = 0;
  let lastTsMs = 0;
  function noteSeq(m) {
    const v = Number((m && m.seq) || 0);
    if (v > lastSeq) lastSeq = v;
    const t = Date.parse((m && m.created_at) || '') || 0;
    if (t > lastTsMs) lastTsMs = t;
  }

  // مفاتيح الرسايل اللي اتعرضت فعلًا: seq هو المفتاح الرسمي، والـid احتياطي.
  // ده اللي بيمنع التكرار لما الـrealtime والاستدراك يجيبوا نفس الرسالة.
  const shown = new Set();
  function keyOf(m) {
    if (m && m.seq !== undefined && m.seq !== null && m.seq !== '') return 's' + m.seq;
    if (m && m.id) return 'i' + m.id;
    return '';
  }

  /** رسالة جديدة جاية من قناة الغرفة الموحّدة */
  function onInsert(row) {
    if (!row) return;
    const k = keyOf(row);
    if (k && shown.has(k)) { noteSeq(row); return; }
    if (row.id && box.querySelector('[data-id="' + row.id + '"]')) { noteSeq(row); return; }
    // رسالتنا هي؟ بنأكد الرسالة المتفائلة بدل ما نضيف نسخة تانية
    if (row.user_id === myId) {
      // بنربط الرسالة المتفائلة اللي لسه من غير id — مش بمطابقة النص لرسالة ليها id
      const hit = pending.filter(function (p) { return !p.done && !p.el.dataset.id; })[0];
      if (hit) {
        hit.done = true;
        hit.el.classList.remove('msg-pending');
        if (row.id) hit.el.dataset.id = row.id;
        if (row.seq !== undefined && row.seq !== null) hit.el.dataset.seq = String(row.seq);
        const kk = keyOf(row); if (kk) shown.add(kk);
        if (row.created_at) { hit.el.dataset.ts = row.created_at; }
        noteSeq(row);
        insertSorted(hit.el); markLast();
        return;
      }
    }
    // لازم نمرّر الـid والـseq: من غيرهم الرسالة الجاية من الريل تايم كانت بتتعرض
    // من غير مفتاح، فالاستدراك كان بيضيفها تاني (تكرار على شاشة المستقبل).
    append({ id: row.id, seq: row.seq, user_id: row.user_id, body: row.body,
      created_at: row.created_at,
      profiles: { full_name: names[row.user_id] || '' } });
  }

  /** إرسال مع إعادة محاولة */
  async function push(text, el, tsIso) {
    el.classList.remove('msg-fail');
    el.classList.add('msg-pending');
    const old = el.querySelector('.msg-retry');
    if (old) old.remove();
    const rec = { body: text, el: el, done: false };
    pending.push(rec);
    try {
      const row = await sendMessage(sessionId, text, tsIso);
      rec.done = true;
      el.classList.remove('msg-pending');
      if (row && row.id) el.dataset.id = row.id;
      if (row && row.seq !== undefined && row.seq !== null) el.dataset.seq = String(row.seq);
      if (row && row.created_at) { el.dataset.ts = row.created_at; insertSorted(el); markLast(); }
    } catch (err) {
      el.classList.remove('msg-pending');
      el.classList.add('msg-fail');
      const again = document.createElement('button');
      again.type = 'button';
      again.className = 'msg-retry';
      again.textContent = t('d.resend');
      again.addEventListener('click', function () { push(text, el, tsIso); });
      el.appendChild(again);
      toast(safeMsg(err));
    }
  }

  if (input) { input.addEventListener('input', fitInput); fitInput(); }
  if (form && input) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      const ph = box.querySelector('.state-note');
      if (ph) ph.remove();
      // وقت الإرسال بيتحسب هنا لحظة الضغط، وبيتبعت مع الصف — عشان ترتيب الرسايل
      // يبقى ترتيب اللي المستخدم كتبه حتى لو الطلبات وصلت السيرفر متزامنة.
      let sendTs = Date.now();
      if (lastTsMs && sendTs <= lastTsMs) sendTs = lastTsMs + 1;
      lastTsMs = sendTs;
      const sendIso = new Date(sendTs).toISOString();
      const el = msgEl({ body: text, user_id: myId, created_at: sendIso }, true);
      el.classList.add('msg-pending');
      insertSorted(el);
      markLast();
      // رسالتي أنا: ننزل لآخر الشات مهما كان مكان السكرول
      toBottom();
      input.value = '';          // بتتفضى بعد ما الرسالة ظهرت
      fitInput();
      input.focus();
      // مفيش طابور: كل رسالة بتتبعت فورًا في طلب مستقل. الترتيب مضمون من seq
      // في الداتابيز، والطابور كان بيصفّي الإرسال ويأخّر وصول كل رسالة.
      push(text, el, sendIso);
    });
    input.focus();
  }
  /**
   * الاستدراك: بنجيب أي رسالة اتكتبت بعد آخر رسالة عندنا.
   * القناة اللحظية بتفصل لما التاب ينام أو الشبكة تقطع (وبترجع لوحدها بعدين)،
   * وأي رسالة بتتكتب وهي ميتة كانت بتضيع من الشات لحد ما الشاشة تترسم من جديد.
   * ده بيلف كل 5 ثواني طول ما الشاشة ظاهرة، وفورًا أول ما ترجع أو النت يرجع.
   */
  let catching = false;
  async function catchUp() {
    if (catching || !lastSeq || ctx.closed) return;   // جلسة مقفولة: مفيش رسايل جديدة
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    catching = true;
    try {
      const rows = await listMessagesSince(sessionId, lastSeq);
      (rows || []).forEach(function (r) { onInsert(r); });
    } catch (e) { /* الشبكة لسه مقطوعة: المحاولة الجاية */ }
    catching = false;
  }
  // 5 ثواني (طلب صغير جدًا) عشان أقصى تأخير للرسالة يبقى نص اللي كان،
  // وبيتوقف تمامًا لما التاب يبقى مخفي — جوه الغرفة بس، مش على كل الشاشات.
  const sweep = ctx.closed ? null : setInterval(catchUp, 5000);
  const onVisible = function () { if (document.visibilityState === 'visible') catchUp(); };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', catchUp);
  window.addEventListener('focus', catchUp);

  function destroy() {
    if (sweep) clearInterval(sweep);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', catchUp);
    window.removeEventListener('focus', catchUp);
  }

  return { onInsert: onInsert, catchUp: catchUp, destroy: destroy };
}
