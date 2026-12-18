/* ================= Café tab (mock data, local only) ================= */
(function () {
  if (window.__seshCafe) return;
  window.__seshCafe = 1;

  var ME = 'انت';
  var MOCK = {
    players: ['نور', 'كريم', 'سلمى', 'زياد'],
    darbeh: {
      q: 'إيه أطول حاجة بتأجلها ومش بتخلصها؟',
      answers: [
        'مذاكرة الفصل الأخير، بقالي شهر بقول بكرة',
        'الرد على رسالة قديمة واكدب عليك',
        'تنظيم ملفات المحاضرات، ومش بفتحهم أصلاً'
      ],
      names: ['نور', 'كريم', 'زياد'],
      votes: [4, 2, 1]
    },
    saraha: {
      q: 'آخر مرة ضحكت من قلبك كانت ليه؟',
      answers: [
        'صاحبي دخل المحاضرة وهو لابس شرابين مختلفين',
        'كنت بذاكر لوحدي بالليل فضحكت من غير سبب',
        'ميم شفته الساعة ٣ الفجر'
      ],
      names: ['سلمى', 'نور', 'كريم']
    },
    rooms: [
      { id: 'r1', game: 'ضربة', title: 'غرفة ضربة — سريعة', n: 4, state: 'بندور على واحد كمان' },
      { id: 'r2', game: 'صراحة', title: 'غرفة صراحة — هادية', n: 3, state: 'مفتوحة' },
      { id: 'r3', game: 'ضربة', title: 'غرفة ضربة — أول جولة', n: 5, state: 'بدأت' }
    ]
  };

  var store = {
    cups: 2, rounds: 0, day: today()
  };
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  try {
    var s = JSON.parse(localStorage.getItem('sesh.cafe') || 'null');
    if (s && s.day === today()) store = s;
    else localStorage.setItem('sesh.cafe', JSON.stringify(store));
  } catch (e) {}
  function saveCups() { try { localStorage.setItem('sesh.cafe', JSON.stringify(store)); } catch (e) {} }

  var st = { view: 'home', phase: 'answer', mine: '', voted: -1, answer: '' };
  var root, toast, timerId = null, secs = 30;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- markup pieces ---------- */
  function cup(i) {
    var on = i < store.cups;
    return '<div class="cf-cup' + (on ? ' on' : '') + '"><b>' + (i + 1) + '</b><i></i></div>';
  }

  function homeHTML() {
    var left = Math.max(0, 3 - store.cups);
    var toNext = store.rounds % 2 === 0 ? 2 : 1;
    return '<div class="cf-wrap">' +
      '<div class="cf-top"><div><div class="cf-title">الكافيه</div>' +
      '<div class="cf-sub">قعدة خفيفة بين جلسة وجلسة</div></div>' +
      '<button class="cf-x" data-close aria-label="اقفل">✕</button></div>' +

      '<div class="cf-coffee"><div class="cf-coffee-h">' +
        '<div class="cf-coffee-t">قهوتك النهاردة</div>' +
        '<div class="cf-coffee-n">' + store.cups + ' من 3</div></div>' +
        '<div class="cf-cups">' + cup(0) + cup(1) + cup(2) + '</div>' +
        '<div class="cf-coffee-p">كل جلستين = كوباية. ' +
        (left > 0 ? 'فاضل <b>' + toNext + '</b> ' + (toNext === 1 ? 'جلسة' : 'جلستين') + ' وتاخد الكوباية الجاية.'
                  : 'وصلت للحد النهاردة، بكرة يبدأ من جديد.') +
        '</div></div>' +

      '<div class="cf-sec">ألعاب</div>' +
      '<div class="cf-games">' +
        '<div class="cf-game a" data-game="darbeh">' +
          '<div class="cf-game-ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F2C079" stroke-width="1.8" stroke-linecap="round"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg></div>' +
          '<div><div class="cf-game-n">ضربة</div><div class="cf-game-d">سؤال سريع بتايمر، الكل يكتب، وبعدين تصويت</div></div>' +
          '<div class="cf-game-go">ابدأ ←</div></div>' +
        '<div class="cf-game b" data-game="saraha">' +
          '<div class="cf-game-ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#E9C8E4" stroke-width="1.8" stroke-linecap="round"><path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.7-7 9-7 9z"/></svg></div>' +
          '<div><div class="cf-game-n">صراحة</div><div class="cf-game-d">سؤال شخصي كل دور، وإجابات من غير أسماء</div></div>' +
          '<div class="cf-game-go">ابدأ ←</div></div>' +
      '</div>' +

      '<div class="cf-sec">غرف مفتوحة</div>' +
      '<div class="cf-rooms">' + MOCK.rooms.map(function (r) {
        var initial = r.title.slice(0, 2);
        return '<div class="cf-room" data-room="' + r.id + '">' +
          '<div class="cf-room-av">' + new Array(r.n).join('<span>•</span>') + '<span>' + esc(initial) + '</span></div>' +
          '<div class="cf-room-b"><div class="cf-room-t">' + esc(r.title) + '</div>' +
          '<div class="cf-room-s">' + esc(r.game) + ' · ' + r.n + ' لاعبين · ' + esc(r.state) + '</div></div>' +
          '<div class="cf-room-go">ادخل</div></div>';
      }).join('') + '</div>' +

      '<div class="cf-note">مفيش أسماء على الإجابات، ومفيش رسايل خاصة، ومفيش طريقة توصل لحد من جوه اللعبة. ' +
      'أي حد يقدر يدخل أي غرفة، مش لازم من نفس الكلية.</div>' +
      '</div>';
  }

  function headHTML(name, sub) {
    return '<div class="cf-head"><button class="cf-back" data-home aria-label="رجوع">→</button>' +
      '<div class="cf-head-t"><div class="cf-head-n">' + esc(name) + '</div>' +
      '<div class="cf-head-s">' + esc(sub) + '</div></div></div>';
  }

  function phaseBar(step) {
    var steps = ['إجابة', 'تصويت', 'كشف'];
    return '<div class="cf-phase">' + steps.map(function (s, i) {
      return '<span' + (i === step ? ' style="color:var(--c-amber2);font-weight:800"' : '') + '>' + s + '</span>' +
        (i < 2 ? '<span style="opacity:.4">·</span>' : '');
    }).join('') + '<span class="bar"><i style="width:' + ((step + 1) / 3 * 100) + '%"></i></span></div>';
  }

  function darbehHTML() {
    var q = MOCK.darbeh;
    var out = '<div class="cf-wrap">' + headHTML('ضربة', '٤ لاعبين · جولة ١') + phaseBar(st.phase === 'answer' ? 0 : st.phase === 'vote' ? 1 : 2);

    out += '<div class="cf-q"><div class="cf-q-k">السؤال</div><div class="cf-q-t">' + esc(q.q) + '</div>' +
      '<div class="cf-q-meta"><span>' + (st.phase === 'answer' ? 'الكل بيكتب دلوقتي' : 'الوقت خلص') + '</span>' +
      '<span class="cf-timer"><i></i><span id="cf-secs">' + (st.phase === 'answer' ? secs : 0) + '</span>ث</span></div></div>';

    if (st.phase === 'answer') {
      out += '<div class="cf-answer">' +
        '<textarea class="cf-in" id="cf-in" maxlength="140" placeholder="اكتب إجابتك بسرعة…">' + esc(st.mine) + '</textarea>' +
        '<button class="cf-btn" id="cf-send"' + (st.mine.trim() ? '' : ' disabled') + '>ابعت إجابتك</button></div>';
      out += playersHTML('مستنيين الباقي');
    } else if (st.phase === 'wait') {
      out += '<div class="cf-wait"><div class="cf-wait-t">إجابتك وصلت. لما الكل يكتب، الإجابات تظهر من غير أسماء والكل يصوّت.</div>' +
        '<div class="cf-players">' + playersRows() + '</div></div>' +
        '<div style="margin-top:12px"><button class="cf-btn" id="cf-tovote">خلاص، وريني التصويت</button></div>';
    } else if (st.phase === 'vote') {
      out += '<div class="cf-cards">' + q.answers.map(function (a, i) {
        return '<div class="cf-card' + (st.voted === i ? ' voted' : '') + '">' +
          '<span class="num">' + (i + 1) + '</span><span class="txt">' + esc(a) + '</span>' +
          '<button class="vote" data-vote="' + i + '">' + (st.voted === i ? 'صوّتت' : 'صوّت') + '</button></div>';
      }).join('') + '</div>' +
      '<div style="margin-top:14px"><button class="cf-btn" id="cf-reveal"' + (st.voted < 0 ? ' disabled' : '') + '>اكشف الأسماء</button></div>';
    } else {
      out += '<div class="cf-cards">' + q.answers.map(function (a, i) {
        return '<div class="cf-card reveal"><span class="num">' + (i + 1) + '</span><span class="txt">' + esc(a) +
          '<span class="name">' + esc(q.names[i]) + ' · ' + q.votes[i] + ' صوت</span></span></div>';
      }).join('') + '</div>' +
      '<div class="cf-score">نقاطك في الجولة: <b style="color:var(--c-amber2)">' + (st.voted >= 0 ? q.votes[st.voted] : 0) + '</b> · ترتيبك: التاني</div>' +
      '<div style="margin-top:14px"><button class="cf-btn" id="cf-again">جولة تانية</button></div>';
    }
    return out + '</div>';
  }

  function playersRows() {
    return MOCK.players.map(function (p, i) {
      var done = i < 3;
      return '<div class="cf-player' + (done ? ' done' : '') + '"><span class="cf-dot">' + (done ? '✓' : '…') + '</span>' +
        '<span class="who">' + esc(p) + '</span><span class="st">' + (done ? 'كتب' : 'بيكتب') + '</span></div>';
    }).join('');
  }
  function playersHTML(t) {
    return '<div class="cf-wait"><div class="cf-wait-t">' + esc(t) + '</div><div class="cf-players">' + playersRows() + '</div></div>';
  }

  function sarahaHTML() {
    var q = MOCK.saraha;
    var out = '<div class="cf-wrap">' + headHTML('صراحة', 'دورك · سؤال شخصي') +
      '<div class="cf-q"><div class="cf-q-k">السؤال</div><div class="cf-q-t">' + esc(q.q) + '</div>' +
      '<div class="cf-q-meta"><span>إجابات الباقي تظهر من غير أسماء</span></div></div>';

    if (st.phase === 'answer') {
      out += '<div class="cf-answer">' +
        '<textarea class="cf-in" id="cf-in" maxlength="220" placeholder="اكتب بصراحة… مفيش أسماء هتظهر">' + esc(st.answer) + '</textarea>' +
        '<button class="cf-btn" id="cf-send-s"' + (st.answer.trim() ? '' : ' disabled') + '>ابعت بصراحة</button></div>';
      out += '<div class="cf-note">محتوى نظيف بس. مفيش إساءة ولا تنمّر ولا مواضيع حساسة.</div>';
    } else {
      out += '<div class="cf-sec">إجابات الباقي — من غير أسماء</div>' +
        '<div class="cf-cards">' + q.answers.map(function (a, i) {
          return '<div class="cf-card"><span class="num">' + (i + 1) + '</span><span class="txt">' + esc(a) + '</span></div>';
        }).join('') + '</div>' +
        '<div class="cf-note">إجابتك انت كمان ظهرت للباقي من غير اسم.</div>' +
        '<div style="margin-top:14px"><button class="cf-btn ghost" id="cf-next">دور حد تاني</button></div>';
    }
    return out + '</div>';
  }

  /* ---------- render ---------- */
  function render() {
    if (!root) return;
    if (st.view === 'home') root.innerHTML = homeHTML();
    else if (st.view === 'darbeh') root.innerHTML = darbehHTML();
    else if (st.view === 'saraha') root.innerHTML = sarahaHTML();
    root.scrollTop = 0;
    bind();
  }

  function toastMsg(t) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'cf-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = t;
    toast.classList.add('on');
    setTimeout(function () { toast.classList.remove('on'); }, 1800);
  }

  function startTimer() {
    stopTimer();
    secs = 30;
    timerId = setInterval(function () {
      secs--;
      var el = document.getElementById('cf-secs');
      if (el) el.textContent = secs;
      if (secs <= 0) { stopTimer(); toastMsg('الوقت خلص'); }
    }, 1000);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function bind() {
    var el;
    el = root.querySelector('[data-close]'); if (el) el.onclick = close;
    el = root.querySelector('[data-home]'); if (el) el.onclick = function () { stopTimer(); st.view = 'home'; st.phase = 'answer'; st.mine = ''; st.answer = ''; st.voted = -1; render(); };
    Array.prototype.forEach.call(root.querySelectorAll('[data-game]'), function (n) {
      n.onclick = function () {
        var g = n.getAttribute('data-game');
        st.view = g; st.phase = 'answer'; st.mine = ''; st.answer = ''; st.voted = -1;
        render();
        if (g === 'darbeh') startTimer();
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-room]'), function (n) {
      n.onclick = function () {
        var id = n.getAttribute('data-room');
        var room = MOCK.rooms.filter(function (r) { return r.id === id; })[0];
        if (!room) return;
        if (room.game === 'صراحة') { st.view = 'saraha'; st.phase = 'answer'; render(); }
        else { st.view = 'darbeh'; st.phase = 'answer'; render(); startTimer(); }
      };
    });
    var inp = root.querySelector('#cf-in');
    if (inp) {
      inp.oninput = function () {
        if (st.view === 'darbeh') st.mine = inp.value; else st.answer = inp.value;
        var b = root.querySelector('#cf-send') || root.querySelector('#cf-send-s');
        if (b) b.disabled = !inp.value.trim();
      };
    }
    var s1 = root.querySelector('#cf-send');
    if (s1) s1.onclick = function () { stopTimer(); st.phase = 'wait'; render(); };
    var s2 = root.querySelector('#cf-send-s');
    if (s2) s2.onclick = function () { st.phase = 'others'; store.rounds++; saveCups(); render(); };
    var tv = root.querySelector('#cf-tovote'); if (tv) tv.onclick = function () { st.phase = 'vote'; render(); };
    Array.prototype.forEach.call(root.querySelectorAll('[data-vote]'), function (n) {
      n.onclick = function () { st.voted = Number(n.getAttribute('data-vote')); render(); };
    });
    var rv = root.querySelector('#cf-reveal'); if (rv) rv.onclick = function () { st.phase = 'reveal'; render(); };
    var ag = root.querySelector('#cf-again'); if (ag) ag.onclick = function () { st.phase = 'answer'; st.mine = ''; st.voted = -1; store.rounds++; saveCups(); render(); startTimer(); };
    var nx = root.querySelector('#cf-next'); if (nx) nx.onclick = function () { st.phase = 'answer'; st.answer = ''; render(); };
  }

  /* ---------- open / close ---------- */
  function open() {
    if (!root) {
      root = document.createElement('div');
      root.id = 'cafe-root';
      document.body.appendChild(root);
    }
    root.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    st.view = 'home'; st.phase = 'answer';
    render();
  }
  function close() {
    stopTimer();
    if (root) root.classList.remove('open');
    document.documentElement.style.overflow = '';
  }

  function cafeLink(el) {
    var a = el && el.closest ? el.closest('a') : null;
    if (!a) return null;
    var h = a.getAttribute('href') || '';
    return /(^#\/cafe$)|(\/cafe\/?$)/.test(h) ? a : null;
  }

  document.addEventListener('click', function (ev) {
    var a = cafeLink(ev.target);
    if (a) { ev.preventDefault(); ev.stopPropagation(); open(); return; }
    var tab = ev.target && ev.target.closest ? ev.target.closest('.tabbar a, .rail-link') : null;
    if (tab && root && root.classList.contains('open')) close();
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    if (/(^|\/)cafe\/?$/.test(location.pathname)) open();
  });
  if (/(^|\/)cafe\/?$/.test(location.pathname)) setTimeout(open, 60);

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && root && root.classList.contains('open')) close();
  });
})();
