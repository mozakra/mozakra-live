/* ================= Café tab — games wired to the live game_* RPCs ================= */
(function () {
  if (window.__seshCafe) return;
  window.__seshCafe = 1;

  var SUPA = 'https://ogiwkiwrjbdmqmgqfyea.supabase.co';
  var KEY = null, root, toastEl, pollId = null, tickId = null;
  var st = { view: 'home', room: null, state: null, body: '', err: '', busy: false, tick: 0, code: '', chat: { msgs: [], lastId: '', reply: null }, chatBody: '', chatBusy: false, summary: null, floats: [], lastReact: 0, themeOverride: null, quiz: null, draft: { game: 'hit', rounds: 5, players: 8 }, confirm: null };

  /* ---------------- api ---------------- */
  function token() {
    try { return JSON.parse(localStorage.getItem('sb-ogiwkiwrjbdmqmgqfyea-auth-token') || '{}').access_token || ''; }
    catch (e) { return ''; }
  }
  async function ensureKey() {
    if (KEY) return KEY;
    var js = await (await fetch('/mozakra-live/' + (window.__seshVer || '') + '/js/app.js', { cache: 'force-cache' })).text().catch(function () { return ''; });
    var m = js && js.match(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9._-]+/);
    if (m) KEY = m[0];
    if (!KEY) {
      var sc = [].slice.call(document.scripts).map(function (s) { return s.src; }).filter(function (s) { return /app\.js/.test(s); })[0];
      if (sc) {
        var t2 = await (await fetch(sc, { cache: 'force-cache' })).text();
        var m2 = t2.match(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9._-]+/);
        if (m2) KEY = m2[0];
      }
    }
    return KEY;
  }
  async function rpc(name, body) {
    var k = await ensureKey();
    var r = await fetch(SUPA + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: k, Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    var d = null;
    try { d = await r.json(); } catch (e) { d = null; }
    if (!r.ok) {
      var msg = (d && (d.message || d.error || d.hint)) || 'network';
      var e2 = new Error(arabicError(msg)); e2.raw = msg; e2.code = (d && d.code) || ''; throw e2;
    }
    return d;
  }
  function arabicError(m) {
    m = String(m || '');
    var map = [
      [/not a member/i, 'انت مش في الغرفة دي'],
      [/not your room/i, 'مش غرفتك'],
      [/not authenticated/i, 'محتاج تسجل دخول تاني'],
      [/room not found/i, 'الغرفة مش موجودة'],
      [/room is full/i, 'الغرفة اتملت'],
      [/game already started/i, 'اللعبة بدأت خلاص'],
      [/not in writing phase/i, 'مش وقت الكتابة دلوقتي'],
      [/not in voting phase/i, 'مش وقت التصويت دلوقتي'],
      [/cannot vote your own answer/i, 'مش ينفع تصوّت لإجابتك'],
      [/need at least 2 players/i, 'محتاج لاعبين اتنين على الأقل'],
      [/only the host/i, 'الهوست بس اللي يقدر يعمل ده'],
      [/room closed/i, 'الغرفة اتقفلت، مفيش رسايل'],
      [/slow down/i, 'على مهلك، استنى نص ثانية'],
      [/inactive account/i, 'حسابك مش مفعّل'],
      [/permission denied|JWT|unauthor/i, 'محتاج تسجل دخول تاني']
    ];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(m)) return map[i][1];
    return 'حصلت مشكلة، جرب تاني';
  }

  /* ---------------- helpers ---------------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(t) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'cf-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = t; toastEl.classList.add('on');
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }
  function left(iso) {
    if (!iso) return 0;
    return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 1000));
  }
  function mmss(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function pWord(n) {
    n = Number(n) || 0;
    if (n === 0) return 'مفيش لاعبين';
    if (n === 1) return 'لاعب واحد';
    if (n === 2) return 'لاعبين';
    if (n <= 10) return n + ' لاعبين';
    return n + ' لاعب';
  }
  function sessWord(n) {
    n = Number(n) || 0;
    if (n === 1) return 'جلسة واحدة';
    if (n === 2) return 'جلستين';
    if (n <= 10) return n + ' جلسات';
    return n + ' جلسة';
  }

  /* ---------------- views ---------------- */
  function homeHTML() {
    var s = st.state || {};
    var rooms = st.rooms || [];
    return '<div class="cf-wrap">' +
      '<div class="cf-top"><div><div class="cf-title">الكافيه' + streakBadge() + '</div>' +
      '<div class="cf-sub">قعدة خفيفة بين جلسة وجلسة</div></div>' +
      '</div>' +

      '<div class="cf-coffee"><div class="cf-coffee-h"><div class="cf-coffee-t">قهوتك النهاردة</div>' +
      '<div class="cf-coffee-n">' + cups() + ' من 3</div></div>' +
      '<div class="cf-cups">' + cup(0) + cup(1) + cup(2) + '</div>' +
      '<div class="cf-coffee-p">كل جلستين = كوباية. ' +
      (cups() < 3 ? 'فاضل <b>' + sessWord(2 - (rounds() % 2)) + '</b> وتاخد الكوباية الجاية.' : 'وصلت للحد النهاردة، بكرة يبدأ من جديد.') +
      '</div></div>' +

      '<div class="cf-sec">ألعاب</div>' +
      '<div class="cf-games">' +
        '<div class="cf-game a" data-new="hit">' +
          '<div class="cf-game-ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#2E8FE0" stroke-width="1.8" stroke-linecap="round"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg></div>' +
          '<div><div class="cf-game-n">ضربة</div><div class="cf-game-d">سؤال اختيار من متعدد بتايمر، الكل يختار، وبعدين الكشف</div></div>' +
          '<div class="cf-game-go">اعمل غرفة ←</div></div>' +
        '<div class="cf-game b" data-new="truth">' +
          '<div class="cf-game-ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#2E8FE0" stroke-width="1.8" stroke-linecap="round"><path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.7-7 9-7 9z"/></svg></div>' +
          '<div><div class="cf-game-n">صراحة</div><div class="cf-game-d">سؤال شخصي كل دور، وإجابات من غير أسماء</div></div>' +
          '<div class="cf-game-go">اعمل غرفة ←</div></div>' +
      '</div>' +

      '<div class="cf-sec">غرف مفتوحة دلوقتي</div>' + openRoomsHTML() +
      leaderboardHTML() +

      '<div class="cf-sec">غرفك</div>' +
      '<div class="cf-rooms">' + (rooms.length ? rooms.map(function (r) {
        return '<div class="cf-room" data-open="' + esc(r.id) + '">' + avHTML('', r.game) +
          '<div class="cf-room-b"><div class="cf-room-t">' + (gameName(r.game)) + ' · ' + esc(statusAr(r.status)) + '</div>' +
          '<div class="cf-room-s">' + pWord(r.players) + '</div></div>' +
          '<div class="cf-room-go">افتح</div></div>';
      }).join('') : '<div class="cf-empty">مفيش غرف ليك. اعمل واحدة وهتلاقي طلبات انضمام بتيجي عليها.</div>') + '</div>' +

      (st.err ? '<div class="cf-err">' + esc(st.err) + '</div>' : '') +
      '<div class="cf-note">مفيش أسماء على الإجابات، ومفيش رسايل خاصة، ومفيش طريقة توصل لحد من جوه اللعبة. ' +
      'أي حد يقدر يدخل أي غرفة، مش لازم من نفس الكلية.</div>' +
      '</div>';
  }

  function streakBadge() {
    var S = st.summary, n = S && S.me ? (S.me.streak || 0) : 0;
    if (!n) return '';
    return '<span class="cf-streak" title="أيام على التوالي"><i>🔥</i>' + n + '</span>';
  }
  function leaderboardHTML() {
    var S = st.summary;
    if (!S) return '';
    var top = (S.top || []).slice(0, 10), me = S.me || {};
    var emptyTop = !top.length && !(me.points || 0);
    var inTop = !!me.inTop || top.some(function (r) { return !!r.is_me; });
    var rows = top.map(function (r, i) {
      return '<div class="cf-lb-row' + (i === 0 ? ' first' : '') + '"><span class="cf-lb-r">' + (i + 1) + '</span>' +
        '<span class="cf-lb-n">' + esc(r.name) + '</span><span class="cf-lb-p">' + r.points + '</span></div>';
    }).join('');
    var mine = '<div class="cf-lb-row me"><span class="cf-lb-r">' + (me.rank || '-') + '</span>' +
      '<span class="cf-lb-n">انت</span><span class="cf-lb-p">' + (me.points || 0) + '</span></div>';
    return '<div class="cf-sec">متتصدرين الأسبوع</div>' +
      '<div class="cf-lb">' + (emptyTop
        ? '<div class="cf-lb-empty">لسه محدش لعب الأسبوع ده — أول جولة بتفتح الجدول</div>'
        : rows + (inTop ? '' : '<div class="cf-lb-sep"></div>' + mine)) + '</div>' +
      '<div class="cf-lb-note">الأسبوع بيبدأ الاثنين · نقاطك بتتحدث بعد كل جولة</div>';
  }
  function reactionsHTML() {
    if (!st.state || !st.state.room || st.state.room.status === 'finished') return '';
    var EMO = ['😂', '🔥', '👏', '❤️', '😮'];
    return '<div class="cf-react">' + EMO.map(function (e) {
      return '<button class="cf-react-b" data-emoji="' + e + '" aria-label="' + e + '">' + e + '</button>';
    }).join('') + '</div>' +
      '<div class="cf-floats" id="cf-floats">' + (st.floats || []).map(function (f) {
        return '<span class="cf-float" data-fid="' + esc(f.id) + '">' + f.emoji + '</span>';
      }).join('') + '</div>';
  }
  function sendReact(emoji) {
    var now = Date.now();
    if (now - (st.lastReact || 0) < 700) { toast('استنى لحظة بين كل رياكشن'); return; }
    st.lastReact = now;
    st.floats = (st.floats || []).slice(-6);
    st.floats.push({ id: 'f' + now, emoji: emoji });
    paintFloats();
    cafeData.react(st.room, emoji).catch(function () {});
    setTimeout(function () {
      st.floats = (st.floats || []).filter(function (f) { return f.id !== 'f' + now; });
      paintFloats();
    }, 2000);
  }
  function paintFloats() {
    var box = root && root.querySelector('#cf-floats');
    if (!box) return;
    box.innerHTML = (st.floats || []).map(function (f) {
      return '<span class="cf-float" data-fid="' + esc(f.id) + '">' + f.emoji + '</span>';
    }).join('');
  }

  function openRoomsHTML() {
    var list = st.openRooms;
    if (!list) return '<div class="cf-empty">بيتحمّل…</div>';
    if (!list.length) return '<div class="cf-empty">مفيش غرف مفتوحة دلوقتي. اعمل واحدة وهتلاقي طلبات انضمام بتيجي عليها.</div>';
    return '<div class="cf-open">' + list.map(function (r) {
      var stt = r.my_status || 'none';
      var btn = stt === 'host' ? '<button class="cf-ask" data-open="' + esc(r.room_id) + '">افتح</button>'
        : stt === 'member' ? '<button class="cf-ask" data-open="' + esc(r.room_id) + '">ادخل</button>'
        : stt === 'pending' ? '<button class="cf-ask ghost" disabled>الطلب مرفوع</button>'
        : '<button class="cf-ask" data-ask="' + esc(r.room_id) + '">اطلب انضمام</button>';
      return '<div class="cf-open-row">' + avHTML(r.host_name, r.game) + '<div class="cf-open-b">' +
        '<div class="cf-open-t">' + gameName(r.game) + ' · ' + esc(r.host_name || '') + '</div>' +
        '<div class="cf-open-s">' + pWord(r.players) + (r.max_players ? ' من ' + r.max_players : '') +
        (r.round ? ' · جولة ' + r.round : '') + '</div></div>' + btn + '</div>';
    }).join('') + '</div>';
  }
  function reqsHTML() {
    var list = st.reqs || [];
    if (!list.length) return '';
    return '<div class="cf-reqs"><div class="cf-sec">طلبات انضمام</div>' + list.map(function (r) {
      return '<div class="cf-req-row"><div class="cf-req-n">' + esc(r.name || '') + '</div>' +
        '<div class="cf-req-btns"><button class="cf-req-ok" data-acc="' + esc(r.request_id) + '">قبول</button>' +
        '<button class="cf-req-no" data-rej="' + esc(r.request_id) + '">رفض</button></div></div>';
    }).join('') + '</div>';
  }

  function avHTML(name, game) {
    var n = String(name || '').trim();
    var ch = n ? n.charAt(0) : (game === 'truth' ? 'ص' : 'ض');
    var h = 0;
    for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 9973;
    return '<span class="cf-av" data-i="' + (h % 5) + '">' + esc(ch) + '</span>';
  }

  /* احتفال صغير لما اللاعب يجاوب صح: نقط بتطلع وبتختفي في أقل من ثانية */
  function cfCelebrate() {
    try {
      var b = document.createElement('div');
      b.className = 'cf-burst';
      for (var i = 0; i < 10; i++) {
        var d = document.createElement('i');
        d.style.setProperty('--a', (i * 36) + 'deg');
        d.style.setProperty('--d', (34 + (i % 3) * 10) + 'px');
        d.style.setProperty('--dl', (i % 4) * 18 + 'ms');
        b.appendChild(d);
      }
      document.body.appendChild(b);
      setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 900);
    } catch (e) { /* مفيش احتفال، مش مشكلة */ }
  }

  function cfCelebrateCheck() {
    var Q = st.qstate, m = Q && Q.me;
    if (!m || m.is_correct !== true) return;
    var pos = (Q.question && Q.question.position) ||
      (Q.reveal && Q.reveal.last_question && Q.reveal.last_question.position);
    if (pos == null) return;
    if (st.celebratedPos === pos) return;
    st.celebratedPos = pos;
    cfCelebrate();
  }

  function cup(i) { var on = i < cups(); return '<div class="cf-cup' + (on ? ' on' : '') + '"><b>' + (i + 1) + '</b><i></i></div>'; }
  function cups() { return Math.min(3, Math.floor(rounds() / 2) + 2); }
  function rounds() { return st.rounds || 0; }
  function gameName(g) { return (g === 'truth' || g === 'honesty') ? 'صراحة' : 'ضربة'; }
  function statusAr(s) {
    return ({ waiting: 'مستنيين لاعبين', writing: 'بيكتبوا', voting: 'تصويت', reveal: 'كشف', finished: 'خلصت' })[s] || s;
  }

  function roomHTML() {
    var S = st.state;
    if (!S || !S.room) return '<div class="cf-wrap">' + headHTML('الغرفة', 'بيتحمّل…') + '</div>';
    var R = S.room, me = S.me || {}, ph = R.status;
    var out = '<div class="cf-wrap">' + headHTML(gameName(R.game),
      statusAr(ph) + (R.rounds ? ' · جولة ' + (R.current_round || 1) + ' من ' + R.rounds : ''));

    out += '<div class="cf-q"><div class="cf-q-k">' + (ph === 'waiting' ? 'الغرفة' : 'السؤال') + '</div>' +
      '<div class="cf-q-t">' + (S.round && S.round.question ? esc(S.round.question) : (R.is_host ? 'الغرفة جاهزة — مستني طلبات الانضمام' : 'الغرفة جاهزة — مستني صاحب الغرفة يبدأ')) + '</div>' +
      '<div class="cf-q-meta"><span>' + pWord(S.player_count) + '</span>' +
      (S.round && R.phase_ends_at && ph !== 'waiting' && ph !== 'finished'
        ? '<span class="cf-timer"><i></i><span id="cf-clock">' + mmss(left(R.phase_ends_at)) + '</span></span>' : '') +
      '</div></div>';

    if (ph === 'waiting') {
      if (R.is_host) out += reqsHTML();
      out += '<div class="cf-wait"><div class="cf-wait-t">أي حد يفتح الكافيه هيلاقي غرفتك ويبعتلك طلب انضمام. لما يبقوا اتنين على الأقل، ابدأ.</div>' +
        '<div class="cf-players">' + (R.players || []).map(function (p) {
          return '<div class="cf-player' + (p.id === R.host_id ? ' done' : '') + '"><span class="cf-dot">' + (p.id === R.host_id ? '★' : '•') + '</span>' +
            '<span class="who">' + esc(p.name) + '</span><span class="st">' + (p.id === R.host_id ? 'هوست' : '') + '</span></div>';
        }).join('') + '</div></div>' +
        (R.is_host ? '<div style="margin-top:12px"><button class="cf-btn" id="cf-start">ابدأ اللعبة</button></div>'
                   : '<div class="cf-note">مستنيين الهوست يبدأ.</div>');
      if (!R.is_host) out += '<div style="margin-top:10px"><button class="cf-btn ghost" id="cf-leave">سيب الغرفة</button></div>';
    } else if (ph === 'writing') {
      if (me.answer) {
        out += '<div class="cf-wait"><div class="cf-wait-t">إجابتك وصلت. مستنيين الباقي (' + (S.answer_count || 0) + '/' + (S.player_count || 0) + ')</div>' +
          '<div class="cf-players">' + (R.players || []).map(function (p) {
            return '<div class="cf-player"><span class="cf-dot">•</span><span class="who">' + esc(p.name) + '</span><span class="st">' + (p.score || 0) + ' نقطة</span></div>';
          }).join('') + '</div></div>';
      } else {
        out += '<div class="cf-answer"><textarea class="cf-in" id="cf-in" maxlength="140" placeholder="اكتب إجابتك…">' + esc(st.body) + '</textarea>' +
          '<button class="cf-btn" id="cf-send"' + (st.body.trim() ? '' : ' disabled') + '>ابعت إجابتك</button></div>';
      }
    } else if (ph === 'voting') {
      var ans = S.answers || [];
      out += '<div class="cf-sec">إجابات من غير أسماء — صوّت لواحدة</div><div class="cf-cards">' +
        ans.map(function (a) {
          return '<div class="cf-card' + (me.has_voted ? ' voted' : '') + '"><span class="num">•</span><span class="txt">' + esc(a.body) + '</span>' +
            (me.has_voted ? '' : '<button class="vote" data-vote="' + esc(a.id) + '">صوّت</button>') + '</div>';
        }).join('') + '</div>' +
        (me.has_voted ? '<div class="cf-note">صوتك اتسجل. مستنيين الباقي.</div>' : '');
    } else if (ph === 'reveal') {
      var an = S.answers || [];
      out += '<div class="cf-sec">الكشف</div><div class="cf-cards">' +
        an.map(function (a) {
          return '<div class="cf-card reveal"><span class="num">•</span><span class="txt">' + esc(a.body) +
            '<span class="name">' + (a.author ? esc(a.author) + ' · ' : '') + (a.votes || 0) + ' صوت</span></span></div>';
        }).join('') + '</div>' +
        '<div class="cf-score">نقاطك: <b style="color:var(--c-amber2)">' + (me.score || 0) + '</b></div>';
    } else {
      var sorted = (R.players || []).slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
      out += '<div class="cf-sec">النتيجة النهائية</div><div class="cf-players">' +
        sorted.map(function (p, i) {
          return '<div class="cf-player' + (i === 0 ? ' done' : '') + '"><span class="cf-dot">' + (i + 1) + '</span>' +
            '<span class="who">' + esc(p.name) + '</span><span class="st">' + (p.score || 0) + ' نقطة</span></div>';
        }).join('') + '</div>' +
        '<div style="margin-top:14px"><button class="cf-btn" id="cf-home">غرفة تانية</button></div>';
    }

    out += reactionsHTML();
    out += chatHTML();
    out += dangerHTML(R);
    if (st.err) out += '<div class="cf-err">' + esc(st.err) + '</div>';
    return out + '</div>';
  }

  function dangerHTML(R) {
    if (!R || !R.is_host) return '';
    return '<div class="cf-danger"><button class="cf-del" id="cf-del-room">اقفل الغرفة وامسحها</button>' +
      '<div class="cf-danger-n">الغرفة بتتشال خلاص مع اللاعبين والرسايل. النقط اللي في الليدر بورد بتفضل زي ما هي.</div></div>';
  }

  function headHTML(name, sub) {
    return '<div class="cf-head"><button class="cf-back" data-home aria-label="رجوع">→</button>' +
      '<div class="cf-head-t"><div class="cf-head-n">' + esc(name) + '</div>' +
      '<div class="cf-head-s">' + esc(sub) + '</div></div></div>';
  }

  /* ---------------- café data layer: ONE place to wire the real RPCs ----------------
     Nothing here invents a function name. When the DB agent reports the real names and
     shapes, only the three bodies below change; the UI reads the shapes it already uses.
       summary() -> { me:{points,rank,streak,best}, top:[{name,points}] }   (top = up to 10, best first)
       react(room, emoji) -> void
       reactions(room) -> [{id, emoji}]   (rows the UI has not shown yet)
  ------------------------------------------------------------------------------- */
  var cafeData = {
    async summary() { return await rpc('game_stats', {}); },
    async openRooms() { return await rpc('game_open_rooms', {}); },
    async requestJoin(room) { return await rpc('game_request_join', { p_room: room }); },
    async requests(room) { return await rpc('game_room_requests', { p_room: room }); },
    async respond(id, accept) { return await rpc('game_respond_request', { p_request: id, p_accept: !!accept }); }
  };

  /* ---------------- ضربة quiz: data layer + local demo engine ----------------
     Same rule as cafeData: no invented RPC names. When the DB agent reports the real
     functions, only these bodies change; the screens already read these shapes.
       start(room)  -> state
       state(room)  -> state
       submit(room, text) -> state
       next(room)   -> state
     state = { phase:'question'|'submitted'|'closed'|'ranking', index, total,
               prompt, ends_at (ISO), submitted, verdict:'correct'|'wrong'|null,
               points, right_answer, total_points, ranking:[{name,points}] }
  ------------------------------------------------------------------------- */
  var QUIZ_MOCK = [
    { q: 'أكبر عضو في الخلية؟', a: ['النواة', 'نواة', 'nucleus'] },
    { q: 'العملية اللي النبتة بتصنع بيها غذاءها؟', a: ['البناء الضوئي', 'التمثيل الضوئي', 'photosynthesis'] },
    { q: 'وحدة بناء الجهاز العصبي؟', a: ['الخلية العصبية', 'العصبون', 'neuron'] }
  ];
  function normQuiz(v) {
    return String(v || '').trim().toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/\s+/g, ' ');
  }
  var darbaData = {
    start: function (room) { return rpc('quiz_start', { p_room: room }); },
    state: function (room) { return rpc('quiz_state', { p_room: room }); },
    answer: function (room, option) { return rpc('quiz_answer', { p_room: room, p_option: option }); },
    next: function (room) { return rpc('quiz_next_round', { p_room: room }); }
  };
  function quizClockLeft() {
    var Q = st.quiz; if (!Q || !Q.ends_at) return 0;
    return Math.max(0, new Date(Q.ends_at).getTime() - Date.now());
  }
  async function loadQuiz() {
    if (!st.room) return;
    try {
      var s = await darbaData.state(st.room);
      st.qstate = s;
      if (s && s.room && s.room.game) st.game = s.room.game;
      if (s && s.room && s.room.is_host && s.room.status === 'waiting') {
        try { st.reqs = await cafeData.requests(st.room) || []; } catch (e) { st.reqs = []; }
      }
      if (st.view === 'quiz') render();
    } catch (e) {
      st.err = e.message;
      if (/not a member|room not found/i.test(e.raw || '')) { goHome(); loadRooms(); }
      else render();
    }
  }

  function quizHTML() {
    var Q = st.qstate;
    if (!Q || !Q.room) return '<div class="cf-wrap">' + headHTML('ضربة', 'بيتحمّل…') + '</div>';
    var R = Q.room, q = Q.question, me = Q.me || {}, rv = Q.reveal, rk = Q.ranking;
    var out = '<div class="cf-wrap">' + headHTML('ضربة', 'جولة ' + (R.round_no || 1) +
      (q ? ' · سؤال ' + q.position + ' من ' + q.total : '') + ' · نقاطك ' + (me.score || 0));

    if (R.status === 'waiting') {
      out += '<div class="cf-wait"><div class="cf-wait-t">' + pWord(R.player_count) + ' في الغرفة. ' +
        (R.is_host ? 'ابدأ لما يبقوا اتنين على الأقل.' : 'مستنيين الهوست يبدأ.') + '</div></div>';
      if (R.is_host) out += reqsHTML();
      if (R.is_host) out += '<div style="margin-top:12px"><button class="cf-btn" id="cf-qstart">ابدأ الجولة</button></div>';
      out += dangerHTML(R);
      return out + '</div>';
    }

    /* ---- reveal: last question with the right option and everyone's pick ---- */
    if (rv && rv.last_question) {
      var LQ = rv.last_question, opts = LQ.options || [];
      out += '<div class="cf-q"><div class="cf-q-k">الكشف</div><div class="cf-q-t">' + esc(LQ.prompt) + '</div></div>';
      out += '<div class="cf-opts">' + opts.map(function (o, idx) {
        var cls = 'cf-opt';
        if (idx === LQ.correct_index) cls += ' correct';
        else if (me.picked === idx) cls += ' wrong';
        return '<button class="' + cls + '" disabled><span class="k">' + ['أ', 'ب', 'ج', 'د'][idx] + '</span>' +
          '<span class="t">' + esc(o) + '</span>' +
          (idx === LQ.correct_index ? '<span class="mk">✓</span>' : '') +
          (me.picked === idx && idx !== LQ.correct_index ? '<span class="mk no">✕</span>' : '') + '</button>';
      }).join('') + '</div>';
      out += '<div class="cf-sec">مين جاوب إيه</div><div class="cf-players">' + (LQ.picks || []).map(function (pk) {
        return '<div class="cf-player"><span class="cf-dot">' + (pk.is_correct ? '✓' : '✕') + '</span>' +
          '<span class="who">' + esc(pk.name || '') + ' <span class="pk">— ' + esc(opts[pk.picked] || '—') + '</span></span></div>';
      }).join('') + '</div>';
      if (rk && rk.length) {
        out += '<div class="cf-sec">ترتيب الجولة</div><div class="cf-players">' + rk.map(function (r, i2) {
          return '<div class="cf-player' + (i2 === 0 ? ' done' : '') + '"><span class="cf-dot">' + (i2 + 1) + '</span>' +
            '<span class="who">' + esc(r.name || '') + '</span><span class="st">' + (r.score || 0) + ' نقطة</span></div>';
        }).join('') + '</div>';
      }
      if (R.is_host) out += '<div style="margin-top:14px"><button class="cf-btn" id="cf-again">جولة تانية</button></div>';
      else out += '<div class="cf-note">مستنيين الهوست يبدأ جولة تانية.</div>';
      return out + '</div>';
    }

    if (!q) return out + '<div class="cf-note">بيتحمّل السؤال…</div></div>';

    var left = Math.max(0, Math.ceil((new Date(q.ends_at).getTime() - Date.now()) / 1000));
    out += '<div class="cf-q"><div class="cf-q-k">' + esc(q.category || 'السؤال') + '</div>' +
      '<div class="cf-q-t">' + esc(q.prompt) + '</div>' +
      '<div class="cf-q-meta"><span>' + (q.answered || 0) + '/' + (q.players || 0) + ' جاوبوا</span>' +
      '<span class="cf-timer"><i></i><span id="cf-qclock">' + mmss(left) + '</span></span></div></div>';

    var opts2 = q.options || [];
    out += '<div class="cf-opts">' + opts2.map(function (o, idx) {
      var cls = 'cf-opt';
      if (me.picked === idx) cls += ' picked';
      var dis = (me.answered || me.picked !== null && me.picked !== undefined) ? ' disabled' : '';
      return '<button class="' + cls + '" data-opt="' + idx + '"' + dis + '>' +
        '<span class="k">' + ['أ', 'ب', 'ج', 'د'][idx] + '</span><span class="t">' + esc(o) + '</span></button>';
    }).join('') + '</div>';

    if (me.answered) out += '<div class="cf-note">تم اختيارك. مستنيين السؤال يقفل…</div>';
    out += dangerHTML(R);
    if (st.err) out += '<div class="cf-err">' + esc(st.err) + '</div>';
    return out + '</div>';
  }

  /* ---------------- room chat (game_chat_*) ---------------- */
  function bidi(v) {
    var f = window.__seshBidi;
    return f ? f(v) : esc(v);
  }
  /* ===== ريبلاي في شات الكافيه (مرجع reply_to_message_id، مش نص مدمج) ===== */
  function cfReplyOf(m) {
    var r = (m && m.reply) || null;
    var id = m && (m.reply_to_message_id || m.reply_id || (r && r.id) || '');
    if (!id) return null;
    var nm = (r && (r.full_name || r.name)) || m.reply_name || 'رسالة';
    var gone = !!(m && (m.reply_deleted === true || (r && r.deleted === true)));
    var tx = (r && r.body) || m.reply_body || '';
    if (gone || tx == null || tx === '') tx = gone ? 'رسالة اتمسحت' : '…';
    return { id: String(id), name: String(nm), text: String(tx).slice(0, 90), gone: gone };
  }
  function cfMsgHTML(m) {
    if (m && (m.deleted === true || m.deleted_at || m.kind === 'deleted')) {
      return '<div class="cf-msg' + (m.mine ? ' mine' : '') + ' gone" data-mid="' + esc(m.id) + '">' +
        '<div class="cf-msg-n">' + esc(m.name || '') + '</div>' +
        '<div class="cf-msg-b cf-gone">تم حذف الرسالة</div></div>';
    }
    var q = cfReplyOf(m);
    var out = '<div class="cf-msg' + (m.mine ? ' mine' : '') + '" data-mid="' + esc(m.id) + '">';
    if (q) out += '<button type="button" class="cf-rep' + (q.gone ? ' cf-rep-gone' : '') + '" data-goto="' + esc(q.id) + '">' +
      '<span class="cf-rep-b"><span class="cf-rep-n">' + esc(q.name) + '</span>' +
      '<span class="cf-rep-t">' + esc(q.text || 'الرسالة الأصلية') + '</span></span></button>';
    out += '<div class="cf-msg-n">' + esc(m.name || '') + '</div>' +
      '<div class="cf-msg-b">' + bidi(m.body) + '</div>' +
      (m.mine ? '<button class="cf-msg-x" data-del-msg="' + esc(m.id) + '" aria-label="امسح">×</button>' : '') +
      '</div>';
    return out;
  }
  function cfSetReply(m) {
    st.chat.reply = m ? { id: String(m.id), name: String(m.name || 'رسالة'), text: String(m.body || '').slice(0, 90), room: st.room } : null;
    cfPaintBar();
  }
  function cfPaintBar() {
    var bar = root && root.querySelector('#cf-repbar');
    if (!bar) return;
    var r = st.chat.reply;
    if (!r || r.room !== st.room) { bar.hidden = true; return; }
    var n = root.querySelector('#cf-rb-n'), t = root.querySelector('#cf-rb-t');
    if (n) n.textContent = r.name;
    if (t) t.textContent = r.text || '…';
    bar.hidden = false;
  }
  function cfBindBar() {
    var x = root && root.querySelector('#cf-rb-x');
    if (x) x.onclick = function (e) {
      e.preventDefault(); cfSetReply(null);
      var i = root.querySelector('#cf-chat-in'); if (i) { try { i.focus(); } catch (er) {} }
    };
    cfPaintBar();
  }
  function cfMenu(el, m) {
    var old = document.querySelector('.cf-repmenu'); if (old) old.remove();
    var box = document.createElement('div'); box.className = 'cf-repmenu';
    box.innerHTML = '<button type="button" data-cf-act="reply">رد</button>' +
      '<button type="button" data-cf-act="copy">نسخ</button>' +
      (m.mine ? '<button type="button" data-cf-act="del">امسح</button>' : '');
    document.body.appendChild(box);
    var rc = el.getBoundingClientRect(), br = box.getBoundingClientRect();
    var top = Math.max(8, Math.min(rc.top - br.height - 6, innerHeight - br.height - 8));
    var left = Math.max(8, Math.min(rc.left + 8, innerWidth - br.width - 8));
    box.style.top = Math.round(top) + 'px'; box.style.left = Math.round(left) + 'px';
    box.addEventListener('click', function (ev) {
      var act = ev.target && ev.target.getAttribute('data-cf-act');
      if (act === 'reply') cfSetReply(m);
      if (act === 'copy') { try { navigator.clipboard.writeText(String(m.body || '')); } catch (e) {} }
      if (act === 'del') delChat(m.id);
      box.remove();
    });
    setTimeout(function () {
      document.addEventListener('pointerdown', function h(e2) {
        if (!box.contains(e2.target)) { box.remove(); document.removeEventListener('pointerdown', h); }
      });
    }, 10);
  }
  function cfToast(msg) {
    var d = document.createElement('div');
    d.className = 'cf-toast'; d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 1600);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2100);
  }
  function cfBindMsgs() {
    var list = root && root.querySelector('#cf-chat-list');
    if (!list) return;
    var msgs = st.chat.msgs || [];
    [].forEach.call(list.querySelectorAll('.cf-msg'), function (el) {
      if (el._cfw) return; el._cfw = 1;
      var id = el.getAttribute('data-mid'), m = null;
      for (var i = 0; i < msgs.length; i++) if (String(msgs[i].id) === id) { m = msgs[i]; break; }
      if (!m) return;
      var t = null;
      el.addEventListener('pointerdown', function () { t = setTimeout(function () { cfMenu(el, m); }, 450); });
      ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach(function (ev) {
        el.addEventListener(ev, function () { clearTimeout(t); });
      });
      el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); cfMenu(el, m); });
      if (!m.mine && !el.querySelector('.cf-qa')) {
        var qa = document.createElement('button');
        qa.type = 'button'; qa.className = 'cf-qa'; qa.setAttribute('aria-label', 'رد'); qa.title = 'رد'; qa.textContent = '↩';
        qa.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); cfSetReply(m); });
        el.appendChild(qa);
      }
    });
    [].forEach.call(list.querySelectorAll('.cf-rep[data-goto]'), function (q) {
      if (q._cfw) return; q._cfw = 1;
      q.onclick = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var tgt = list.querySelector('[data-mid="' + q.getAttribute('data-goto') + '"]');
        if (!tgt) { cfToast('الرسالة الأصلية مش في آخر 50 رسالة'); return; }
        try { tgt.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        tgt.classList.add('cf-flash');
        setTimeout(function () { tgt.classList.remove('cf-flash'); }, 1200);
      };
    });
  }

  function chatHTML() {
    var S = st.state, R = S && S.room, ph = R && R.status;
    if (!R || ph === 'finished') return '';
    var msgs = st.chat.msgs || [];
    var list = msgs.length ? msgs.map(cfMsgHTML).join('') : '<div class="cf-chat-empty">لسه مفيش كلام. ابدأ انت.</div>';
    return '<div class="cf-chat"><div class="cf-chat-h">الشات</div>' +
      '<div class="cf-chat-list" id="cf-chat-list">' + list + '</div>' +
      '<div class="cf-repbar" id="cf-repbar" hidden><span class="cf-rb-bar"></span>' +
      '<span class="cf-rb-b"><span class="cf-rb-l">بترد على</span><span class="cf-rb-n" id="cf-rb-n"></span>' +
      '<span class="cf-rb-t" id="cf-rb-t"></span></span>' +
      '<button type="button" class="cf-rb-x" id="cf-rb-x" aria-label="إلغاء الرد">إلغاء</button></div>' +
      '<div class="cf-chat-form"><input class="cf-chat-in" id="cf-chat-in" maxlength="500" placeholder="اكتب رسالة…" value="' + esc(st.chatBody || '') + '">' +
      '<button class="cf-chat-send" id="cf-chat-send"' + (st.chatBusy ? ' disabled' : '') + '>إرسال</button></div></div>';
  }
  async function loadChat(force) {
    if (!st.room) return;
    try {
      var d = await rpc('game_chat_page', { p_room: st.room, p_limit: 50 });
      var msgs = (d && d.messages) || [];
      var last = msgs.length ? msgs[msgs.length - 1].id : '';
      if (force || last !== (st.chat.lastId || '') || msgs.length !== (st.chat.msgs || []).length) {
        st.chat.msgs = msgs; st.chat.lastId = last;
        paintChat();
      }
    } catch (e) { /* chat is secondary: never break the game screen */ }
  }
  function paintChat() {
    var list = root && root.querySelector('#cf-chat-list');
    if (!list) return;
    var box = root.querySelector('.cf-chat-list');
    var atBottom = box ? (box.scrollHeight - box.scrollTop - box.clientHeight < 40) : true;
    var msgs = st.chat.msgs || [];
    list.innerHTML = msgs.length ? msgs.map(cfMsgHTML).join('') : '<div class="cf-chat-empty">لسه مفيش كلام. ابدأ انت.</div>';
    if (atBottom) list.scrollTop = list.scrollHeight;
    [].forEach.call(list.querySelectorAll('[data-del-msg]'), function (b) {
      b.onclick = function () { delChat(b.getAttribute('data-del-msg')); };
    });
    cfBindMsgs();
  }
  async function sendChat() {
    var v = (st.chatBody || '').trim();
    if (!v || st.chatBusy) return;
    st.chatBusy = true;
    var rep = (st.chat.reply && st.chat.reply.room === st.room) ? st.chat.reply : null;
    try {
      var payload = { p_room: st.room, p_body: v };
      if (rep && rep.id) payload.p_reply_to = rep.id;
      try {
        await rpc('game_chat_send', payload);
      } catch (e1) {
        /* السيرفر لسه مش بيقبل p_reply_to؟ منسيبش الرسالة تتفشل — تتبعت عادي ونقول للمستخدم */
        var em = String((e1 && (e1.message || e1.details)) || '') + ' ' + String((e1 && e1.code) || '');
        /* الرسالة الأصلية اتمسحت أو مش في الغرفة: نقولها بالعربي بدل نص الداتابيز */
        if (rep && rep.id && /reply target not found|22023/i.test(em)) {
          cfSetReply(null);
          throw new Error('الرسالة الأصلية مش موجودة في الغرفة — جرّب ترد على رسالة تانية');
        }
        if (rep && rep.id && /PGRST202|p_reply_to|schema cache/i.test(em)) {
          await rpc('game_chat_send', { p_room: st.room, p_body: v });
          try { console.warn('[cf chat] reply needs a server update: game_chat_send has no p_reply_to'); } catch (x) {}
          cfToast('الرد محتاج تحديث من السيرفر — الرسالة اتبعتت عادي');
        } else { throw e1; }
      }
      st.chatBody = ''; st.err = '';
      cfSetReply(null);
      await loadChat(true);
      var i = root.querySelector('#cf-chat-in'); if (i) i.value = '';
    } catch (e) { st.err = e.message; render(); }
    st.chatBusy = false;
  }
  async function delChat(id) {
    var ok = window.__seshModal
      ? await window.__seshModal({ title: 'حذف الرسالة', body: 'هتتشال عند الطرفين.', cancel: 'إلغاء', confirm: 'حذف', danger: true })
      : confirm('تحذف الرسالة دي؟ هتتشال عند الطرفين.');
    if (!ok) return;
    try {
      await rpc('game_chat_delete', { p_room: st.room, p_message: id });
      /* لو السيرفر لسه بيحذف الصف نهائيًا: منمسحوش من الشاشة قبل ما نتأكد من الرد */
      var ms = st.chat.msgs || [];
      for (var i = 0; i < ms.length; i++) if (String(ms[i].id) === String(id)) { ms[i].deleted = true; ms[i].body = ''; }
      paintChat();
      await loadChat(true);
    } catch (e) { st.err = e.message; render(); }
  }

  /* ---------------- render + bind ---------------- */
  function render() {
    if (!root) return;
    applyTheme();
    root.innerHTML = st.view === 'home' ? homeHTML() : (st.view === 'new' ? newHTML() : (st.view === 'quiz' ? quizHTML() : roomHTML()));
    if (st.view === 'home') root.scrollTop = 0;
    bind();
    renderSheet();
    cfCelebrateCheck();
  }

  function bind() {
    var el;
    el = root.querySelector('[data-close]'); if (el) el.onclick = close;
    el = root.querySelector('[data-home]'); if (el) el.onclick = goHome;

    var qa = root.querySelector('#cf-again');
    if (qa) qa.onclick = async function () {
      qa.disabled = true;
      try { await darbaData.next(st.room); await loadQuiz(); } catch (e) { st.err = e.message; render(); }
    };
    [].forEach.call(root.querySelectorAll('[data-opt]'), function (b) {
      b.onclick = async function () {
        if (st.busy) return;
        st.busy = true; st.err = '';
        b.disabled = true;
        try { await darbaData.answer(st.room, Number(b.getAttribute('data-opt'))); await loadQuiz(); }
        catch (e) { st.err = e.message; render(); }
        st.busy = false;
      };
    });
    [].forEach.call(root.querySelectorAll('[data-new]'), function (n) {
      n.onclick = function () { openDraft(n.getAttribute('data-new')); };
    });
    [].forEach.call(root.querySelectorAll('[data-dg]'), function (n) {
      n.onclick = function () { st.draft.game = n.getAttribute('data-dg'); render(); };
    });
    [].forEach.call(root.querySelectorAll('[data-dr]'), function (n) {
      n.onclick = function () { st.draft.rounds = Number(n.getAttribute('data-dr')); render(); };
    });
    [].forEach.call(root.querySelectorAll('[data-dp]'), function (n) {
      n.onclick = function () { st.draft.players = Number(n.getAttribute('data-dp')); render(); };
    });
    el = root.querySelector('#cf-make'); if (el) el.onclick = function () { createRoom(st.draft.game, st.draft); };
    el = root.querySelector('#cf-del-room'); if (el) el.onclick = function () { askDelete(); };
    [].forEach.call(root.querySelectorAll('[data-open]'), function (n) {
      n.onclick = function () { openRoom(n.getAttribute('data-open')); };
    });
    var cin = root.querySelector('#cf-chat-in');
    if (cin) {
      cin.oninput = function () { st.chatBody = cin.value; };
      cin.onkeydown = function (ev) {
        /* كيبورد عربي (IME) مايبعتش بالإنتر — زي شات الغرفة */
        if (ev.isComposing || ev.keyCode === 229) return;
        if (ev.key === 'Enter') { ev.preventDefault(); sendChat(); }
      };
    }
    var cs = root.querySelector('#cf-chat-send');
    if (cs) cs.onclick = function () { sendChat(); };
    cfBindBar();
    cfBindMsgs();
    [].forEach.call(root.querySelectorAll('[data-del-msg]'), function (b) {
      b.onclick = function () { delChat(b.getAttribute('data-del-msg')); };
    });
    [].forEach.call(root.querySelectorAll('[data-emoji]'), function (b) {
      b.onclick = function () { sendReact(b.getAttribute('data-emoji')); };
    });
    [].forEach.call(root.querySelectorAll('[data-ask]'), function (b) {
      b.onclick = async function () {
        b.disabled = true;
        try { await cafeData.requestJoin(b.getAttribute('data-ask')); toast('الطلب اتبعت لصاحب الغرفة'); await loadRooms(); }
        catch (e) { st.err = e.message; render(); }
      };
    });
    [].forEach.call(root.querySelectorAll('[data-acc],[data-rej]'), function (b) {
      b.onclick = async function () {
        var acc = b.hasAttribute('data-acc');
        try {
          await cafeData.respond(acc ? b.getAttribute('data-acc') : b.getAttribute('data-rej'), acc);
          var row = b.closest('.cf-req-row'); if (row) row.style.display = 'none';
          toast(acc ? 'اتقبل' : 'اترفض');
        } catch (e) { st.err = e.message; render(); }
      };
    });
    var ci = root.querySelector('#cf-code');
    if (ci) {
      ci.oninput = function () {
        ci.value = ci.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        st.code = ci.value;
        var b = root.querySelector('#cf-join'); if (b) b.disabled = !st.code;
      };
    }
    var cj = root.querySelector('#cf-join'); if (cj) cj.onclick = joinRoom;

    var inp = root.querySelector('#cf-in');
    if (inp) {
      inp.oninput = function () {
        st.body = inp.value;
        var b = root.querySelector('#cf-send'); if (b) b.disabled = !inp.value.trim();
      };
    }
    var snd = root.querySelector('#cf-send'); if (snd) snd.onclick = sendAnswer;
    var stt = root.querySelector('#cf-start'); if (stt) stt.onclick = startGame;
    var lv = root.querySelector('#cf-leave'); if (lv) lv.onclick = leaveRoom;
    [].forEach.call(root.querySelectorAll('[data-vote]'), function (n) {
      n.onclick = function () { vote(n.getAttribute('data-vote')); };
    });
    var hm = root.querySelector('#cf-home'); if (hm) hm.onclick = goHome;
  }

  /* ---------------- room draft (settings) + delete ---------------- */
  function draftGameName(g) { return g === 'truth' ? 'صراحة' : 'ضربة'; }
  function openDraft(game) {
    st.draft = { game: game === 'truth' ? 'truth' : 'hit', rounds: (st.draft && st.draft.rounds) || 5, players: (st.draft && st.draft.players) || 8 };
    st.view = 'new'; st.err = ''; render();
  }
  function chipsHTML(list, cur, attr) {
    return list.map(function (v) {
      return '<button class="cf-chip' + (Number(cur) === v ? ' on' : '') + '" ' + attr + '="' + v + '">' + v + '</button>';
    }).join('');
  }
  function newHTML() {
    var d = st.draft || { game: 'hit', rounds: 5, players: 8 };
    return '<div class="cf-wrap">' + headHTML('غرفة جديدة', draftGameName(d.game)) +
      '<div class="cf-sec">اللعبة</div><div class="cf-chips">' +
        '<button class="cf-chip' + (d.game === 'hit' ? ' on' : '') + '" data-dg="hit">ضربة</button>' +
        '<button class="cf-chip' + (d.game === 'truth' ? ' on' : '') + '" data-dg="truth">صراحة</button>' +
      '</div>' +
      '<div class="cf-sec">عدد الجولات</div><div class="cf-chips">' + chipsHTML([3, 5, 7], d.rounds, 'data-dr') + '</div>' +
      '<div class="cf-sec">أقصى عدد لاعبين</div><div class="cf-chips">' + chipsHTML([2, 4, 6, 8], d.players, 'data-dp') + '</div>' +
      '<div class="cf-sec">مدة الجولة</div><div class="cf-draft-note">مدة السؤال بتتحدد من السيرفر دلوقتي، مش من الشاشة دي.</div>' +
      '<div style="margin-top:18px"><button class="cf-btn" id="cf-make">اعمل الغرفة</button></div>' +
      (st.err ? '<div class="cf-err">' + esc(st.err) + '</div>' : '') +
      '</div>';
  }
  function askDelete() {
    st.confirm = { kind: 'delroom', room: st.room };
    renderSheet();
  }
  function renderSheet() {
    if (!root) return;
    var olds = document.querySelectorAll('.cf-sheet'); [].forEach.call(olds, function (n) { n.remove(); });
    if (!st.confirm) return;
    var d = document.createElement('div');
    d.className = 'cf-sheet cf-' + (root.getAttribute('data-cf') || 'b');
    d.innerHTML = '<div class="cf-sheet-b" role="dialog" aria-modal="true">' +
      '<div class="cf-sheet-t">تمسح الغرفة؟</div>' +
      '<div class="cf-sheet-p">هتتشال خلاص مع اللاعبين والرسايل اللي فيها. النقط اللي اتسجلت في الليدر بورد بتفضل.</div>' +
      '<div class="cf-sheet-btns"><button class="cf-btn ghost" data-sheet-no>إلغاء</button>' +
      '<button class="cf-btn danger" data-sheet-yes>امسح الغرفة</button></div></div>';
    document.body.appendChild(d);
    var no = d.querySelector('[data-sheet-no]'), yes = d.querySelector('[data-sheet-yes]');
    if (no) no.onclick = function () { st.confirm = null; renderSheet(); };
    if (yes) yes.onclick = function () { deleteRoom(); };
  }
  async function deleteRoom() {
    if (st.busy || !st.room) return;
    var id = st.room;
    st.busy = true;
    st.confirm = null; renderSheet();
    try {
      await rpc('game_delete_room', { p_room: id });
      st.busy = false;
      toast('الغرفة اتمسحت');
      goHome();
      return;
    } catch (e) {
      var raw = String(e.raw || ''), code = String(e.code || '');
      if (code === 'P0002' || /room not found/i.test(raw)) { st.busy = false; toast('الغرفة اتشالت خلاص'); goHome(); return; }
      if (code === '28000' || /not authenticated|jwt/i.test(raw)) toast('محتاج تسجل دخول تاني');
      else if (code === '42501' || /not your room/i.test(raw)) toast('مش غرفتك');
      else st.err = e.message;
    }
    st.busy = false; render();
  }

  /* ---------------- actions ---------------- */
  async function loadSummary() {
    try {
      var d = await cafeData.summary() || {};
      var me = d.me || {};
      st.summary = {
        me: { points: me.points_week || 0, rank: me.rank_week || 0, streak: me.streak_current || 0, best: me.streak_longest || 0, inTop: !!me.in_top },
        top: (d.top || []).map(function (r) { return { name: r.name || '', points: r.points || 0, is_me: !!r.is_me }; })
      };
    } catch (e) { st.summary = null; }
    if (st.view === 'home') render();
  }
  async function loadRooms() {
    try { st.rooms = await rpc('game_my_rooms', {}); } catch (e) { st.rooms = []; }
    try { st.openRooms = await cafeData.openRooms(); } catch (e) { st.openRooms = []; }
    if (st.view === 'home') render();
  }
  async function createRoom(game, opts) {
    if (st.busy) return; st.busy = true; st.err = '';
    var rounds = Number(opts && opts.rounds) || 5, players = Number(opts && opts.players) || 8;
    try {
      var apiGame = game === 'truth' ? 'honesty' : (game === 'hit' ? 'quiz' : game);
      var r = await rpc('game_create', { p_game: apiGame, p_max_players: players, p_rounds: rounds });
      st.game = apiGame; st.room = r.room_id; st.state = null; st.qstate = null;
      st.view = apiGame === 'quiz' ? 'quiz' : 'room'; st.err = ''; render();
      toast('الغرفة اتعملت');
      if (apiGame === 'quiz') await loadQuiz(); else await poll();
    } catch (e) {
      st.err = e.message;
      render();
    }
    st.busy = false;
  }
  async function joinRoom() {
    if (st.busy || !st.code) return; st.busy = true; st.err = '';
    try {
      var r = await rpc('game_join', { p_code: st.code });
      st.room = r.room_id; st.view = 'room'; st.state = null; st.err = ''; render();
      await poll();
    } catch (e) { st.err = e.message; render(); }
    st.busy = false;
  }
  async function openRoom(id) { st.room = id; st.view = 'room'; st.err = ''; await poll(); }
  async function startGame() {
    try {
      if (st.game === 'quiz') { await darbaData.start(st.room); await loadQuiz(); }
      else { await rpc('game_start', { p_room: st.room }); await poll(); }
    } catch (e) { st.err = e.message; render(); }
  }
  async function leaveRoom() {
    try { await rpc('game_leave', { p_room: st.room }); } catch (e) {}
    goHome();
  }
  async function sendAnswer() {
    if (st.busy) return; st.busy = true;
    try { await rpc('game_submit_answer', { p_room: st.room, p_body: st.body.trim() }); st.body = ''; await poll(); }
    catch (e) { st.err = e.message; render(); }
    st.busy = false;
  }
  async function vote(id) {
    try { await rpc('game_vote', { p_room: st.room, p_answer: id }); await poll(); }
    catch (e) { st.err = e.message; render(); }
  }
  async function poll() {
    if (!st.room) return;
    if (st.game === 'quiz') return loadQuiz();
    try {
      var s = await rpc('game_state', { p_room: st.room });
      if (s && s.room && s.room.game === 'quiz') { st.game = 'quiz'; st.qstate = s; st.view = 'quiz'; render(); return loadQuiz(); }
      st.state = s;
      if (s && s.room && s.room.status === 'finished') st.rounds = (st.rounds || 0);
      if (st.view === 'room') {
        var __R = s && s.room;
        if (__R && __R.status === 'waiting' && __R.is_host) {
          try { st.reqs = await cafeData.requests(st.room) || []; } catch (e) { st.reqs = []; }
        }
        render(); loadChat();
      }
    } catch (e) {
      st.err = e.message;
      if (/not a member|room not found/i.test(e.raw || '')) { st.view = 'home'; st.room = null; st.state = null; loadRooms(); }
      render();
    }
  }

  function startPolling() {
    stopPolling();
    pollId = setInterval(function () { if (st.room && (st.view === 'room' || st.view === 'quiz')) poll(); }, 2500);
    tickId = setInterval(function () {
      var qc = root && root.querySelector('#cf-qclock');
      var __q = st.qstate && st.qstate.question;
      if (qc && __q && __q.ends_at) qc.textContent = mmss(Math.max(0, Math.ceil((new Date(__q.ends_at).getTime() - Date.now()) / 1000)));
      var el = root && root.querySelector('#cf-clock');
      if (el && st.state && st.state.room && st.state.room.phase_ends_at) el.textContent = mmss(left(st.state.room.phase_ends_at));
    }, 1000);
  }
  function stopPolling() { if (pollId) { clearInterval(pollId); pollId = null; } if (tickId) { clearInterval(tickId); tickId = null; } }

  function goHome() {
    st.view = 'home'; st.room = null; st.state = null; st.err = ''; st.body = ''; st.confirm = null;
    render(); loadRooms();
  }

  /* ---------------- open / close ---------------- */
  function appIsDark() {
    try {
      var bg = getComputedStyle(document.body).backgroundColor || '';
      var m = bg.match(/\d+(\.\d+)?/g);
      if (m && m.length >= 3) {
        var lum = 0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2];
        return lum < 128;
      }
    } catch (e) {}
    return true;
  }
  function applyTheme() {
    if (!root) return;
    var v = st.themeOverride || (appIsDark() ? 'b' : 'a');
    if (root.getAttribute('data-cf') === v) return;
    root.setAttribute('data-cf', v);
    root.classList.remove('cf-a', 'cf-b');
    root.classList.add('cf-' + v);
    document.documentElement.setAttribute('data-cafe', v);
  }
  function open() {
    if (!isCafeUrl()) { var rp = routePath(); prevRoute = (rp === '/cafe' ? '/home' : rp); goRoute('/cafe', false); }
    if (!root) { root = document.createElement('div'); root.id = 'cafe-root'; document.body.appendChild(root); }
    root.classList.add('open');
    startSync();
    applyTheme();
    document.documentElement.setAttribute('data-cafe-on','1');
    /* test hook only: no user-facing switch, the café follows the app theme */
    window.__seshCafeTheme = function (v) { st.themeOverride = v || null; applyTheme(); };
    startPolling();
    /* dev-only: render quiz states from a stubbed shape (no server writes) */
    window.__seshCafeStub = function (kind) {
      var base = {
        room: { id: 'stub', game: 'quiz', status: 'playing', is_host: true, round_no: 1,
                questions_per_round: 5, question_seconds: 20, player_count: 2 },
        me: { answered: false, picked: null, is_correct: null, points: null, score: 10 },
        question: null, reveal: null, ranking: null
      };
      var q = { position: 2, total: 5, prompt: 'العملية اللي النبات بيتصنع بيها غذاءه؟',
                category: 'أحياء', options: ['التنفس', 'البناء الضوئي', 'الانتشار', 'التخمر'],
                ends_at: new Date(Date.now() + 18000).toISOString(), answered: 0, players: 2 };
      if (kind === 'live') { base.question = q; }
      if (kind === 'picked') { base.question = q; base.me = { answered: true, picked: 0, is_correct: null, points: null, score: 10 }; }
      if (kind === 'reveal') {
        base.room.status = 'finished';
        base.me = { answered: true, picked: 0, is_correct: false, points: 0, score: 0 };
        base.reveal = { last_question: { prompt: q.prompt, options: q.options, correct_index: 1,
          picks: [ { user_id: 'u1', name: 'سندس', picked: 1, is_correct: true },
                   { user_id: 'u2', name: 'QA دائم', picked: 0, is_correct: false } ] } };
        base.ranking = [ { user_id: 'u1', name: 'سندس', avatar_path: null, score: 10, round_points: 10 },
                         { user_id: 'u2', name: 'QA دائم', avatar_path: null, score: 0, round_points: 0 } ];
      }
      st.qstate = base; st.room = 'stub'; st.view = 'quiz'; st.err = ''; render();
      return 'stub:' + kind;
    };
    document.documentElement.style.overflow = 'hidden';
    st.view = 'home'; st.err = '';
    render(); loadRooms(); loadSummary(); startPolling(); ensureKey();
  }
  /* مسار الكافيه: عشان الـrefresh والـback يشتغلوا صح */
  /* قاعدة التطبيق بتتقرا من سكربت app.js نفسه (/mozakra-live/v-xxxxxxxx/js/app.js)
     مش من location.pathname: على شاشة جوّه التطبيق زي /dm/<id> كان الـpathname
     بيتحسب قاعدة، فكل التابات كانت بتتعلّم مع بعض. */
  var BASE = (function(){ try {
    var list = [].slice.call(document.scripts || []);
    for (var i = 0; i < list.length; i++) {
      var src = String(list[i].src || '');
      var m = src.match(/^(?:[a-z]+:\/\/[^\/]+)?(.*?)\/v-[0-9a-f]{6,12}\/js\/app\.js/i);
      if (m) return m[1] || '';
    }
    var p = location.pathname.replace(/\/cafe\/?$/, '').replace(/\/index\.html$/, '').replace(/\/$/, '');
    var seg = p.split('/').filter(Boolean);
    if (seg.length > 1) p = '/' + seg[0];
    return p;
  } catch (e) { return ''; } })();
  var TAB_IDS = { home: 1, sessions: 1, chats: 1, cafe: 1, profile: 1, admin: 1, library: 1 };
  var prevRoute = '/home';
  function isCafeUrl() { return /\/cafe\/?$/.test(location.pathname); }
  function routePath() {
    var p = location.pathname;
    if (BASE && p.indexOf(BASE) === 0) p = p.slice(BASE.length);
    return p || '/home';
  }
  function goRoute(path, replace) {
    try { history[replace ? 'replaceState' : 'pushState']({}, '', BASE + path); } catch (e) { return; }
    try { window.dispatchEvent(new Event('mozakra:render')); } catch (e) {}
  }

  /* التاب النشط يتبع الشاشة المفتوحة دايمًا: مزامنة مستقلة عن رندر التطبيق */
  function tabIdOf(a) {
    var h = a.getAttribute('href') || '';
    if (/(^#\/cafe$)|(\/cafe\/?$)/.test(h)) return 'cafe';
    var p = h.replace(/#.*$/, '').replace(/^[a-z]+:\/\/[^\/]+/i, '');
    if (BASE && p.indexOf(BASE) === 0) p = p.slice(BASE.length);
    var id = p.replace(/^\/+/, '').split('/')[0] || 'home';
    return TAB_IDS[id] ? id : 'home';
  }
  /* تاب الأدمن بيعلّم نفسه لما يكون موجود في القائمة (للمشرف بس)،
     وغير كده بيرجع لحسابي زي الأول */
  function hasAdminTab() {
    var n = document.querySelectorAll('.tabbar a, .rail-link');
    for (var i = 0; i < n.length; i++) { if (tabIdOf(n[i]) === 'admin') return true; }
    return false;
  }
  function routeTabId() {
    var p = routePath();
    var id = p.replace(/^\/+/, '').split('/')[0] || 'home';
    if (id === 'new') return 'home';
    if (id === 'file' || id === 'upload') return 'library';
    if (id === 'session' || id === 'room') return 'home';
    if (id === 'admin') return hasAdminTab() ? 'admin' : 'profile';
    return TAB_IDS[id] ? id : 'home';
  }
  function setActiveTab(id) {
    if (!TAB_IDS[id]) id = 'home';
    var nodes = document.querySelectorAll('.tabbar a, .rail-link');
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i], mine = tabIdOf(a) === id;
      if (mine && !a.classList.contains('on')) a.classList.add('on');
      if (!mine && a.classList.contains('on')) a.classList.remove('on');
    }
  }
  var syncTimer = null, tabObserver = null, restoreTimer = null;
  /* المسار هو المصدر الوحيد للحقيقة: الكافيه ياخد التاب بس لما يكون هو الشاشة المفتوحة فعلاً.
     قبل كده كان بيفرض «كافيه» لما الـroot يفضل open بعد الخروج، وده اللي كان بيخلي أكتر من تاب نشط. */
  function isCafeRoute() {
    return routePath().replace(/\/+$/, '') === '/cafe';
  }
  function syncNow() {
    var open = !!(root && root.classList.contains('open'));
    if (open && isCafeRoute()) setActiveTab('cafe');
    else setActiveTab(routeTabId());
  }
  function syncSoon() { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 30); }
  function startSync() {
    syncNow(); syncSoon();
    setTimeout(syncNow, 250); setTimeout(syncNow, 800); setTimeout(syncNow, 1600);
    window.addEventListener('mozakra:render', syncSoon);
    if (!tabObserver && window.MutationObserver) {
      tabObserver = new MutationObserver(function () { syncNow(); });
      tabObserver.observe(document.body, { childList: true, subtree: true });
    }
  }
  function stopSync() {
    window.removeEventListener('mozakra:render', syncSoon);
    if (tabObserver) { tabObserver.disconnect(); tabObserver = null; }
    clearTimeout(syncTimer); clearTimeout(restoreTimer);
    restoreTimer = setTimeout(function () { setActiveTab(routeTabId()); }, 60);
  }

  function closeSilent() {
    if (root) root.classList.remove('open');
    document.documentElement.removeAttribute('data-cafe'); document.documentElement.removeAttribute('data-cafe-on');
    document.documentElement.style.overflow = '';
    stopPolling();
    stopSync();
  }

  function close() {
    var wasCafe = isCafeUrl();
    closeSilent();
    if (wasCafe) goRoute(prevRoute || '/home', true);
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
    if (tab && root && root.classList.contains('open')) {
      var href = String(tab.getAttribute('href') || '');
      closeSilent();
      if (href && href.charAt(0) !== '#') {
        var pp = href.replace(/^[a-z]+:\/\/[^\/]+/i, '');
        if (BASE && pp.indexOf(BASE) === 0) pp = pp.slice(BASE.length);
        if (pp.charAt(0) === '/') goRoute(pp, true);
      }
    }
  }, true);

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && root && root.classList.contains('open')) close();
  });

  window.addEventListener('popstate', function () {
    var openNow = !!(root && root.classList.contains('open'));
    if (openNow && !isCafeUrl()) closeSilent();
    else if (!openNow && isCafeUrl()) open();
  });

  if (/(^|\/)cafe\/?$/.test(location.pathname)) setTimeout(open, 60);
})();

/* sesh: ترتيب الستيكرات حسب استخدام الشخص (لكل حساب على الجهاز) */
(function () {
  'use strict';
  if (window.__StkOrder) return;
  var TOKKEY = 'sb-ogiwkiwrjbdmqmgqfyea-auth-token';
  var MAXMAP = 300;

  function uid() {
    try {
      var o = JSON.parse(localStorage.getItem(TOKKEY) || 'null');
      return (o && o.user && o.user.id) || null;
    } catch (e) { return null; }
  }

  function key() { return 'sesh:stk-use:' + (uid() || 'guest'); }

  function read() {
    try {
      var o = JSON.parse(localStorage.getItem(key()) || 'null');
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }

  function save(m) {
    try {
      var ids = Object.keys(m);
      if (ids.length > MAXMAP) {
        ids.sort(function (a, b) { return (m[b].t || 0) - (m[a].t || 0); });
        var keep = {};
        for (var i = 0; i < MAXMAP; i++) keep[ids[i]] = m[ids[i]];
        m = keep;
      }
      localStorage.setItem(key(), JSON.stringify(m));
    } catch (e) {}
  }

  function bump(id) {
    if (!id) return;
    var m = read(), r = m[id] || { n: 0, t: 0 };
    r.n = (r.n || 0) + 1;
    r.t = Date.now();
    m[id] = r;
    save(m);
  }

  /* الأكثر استخدامًا الأول، واللي اتستخدم في آخر يومين بيطلع فوق */
  function score(r, now) {
    if (!r || !r.n) return 0;
    var s = r.n;
    var age = now - (r.t || 0);
    if (age < 2 * 864e5) s += 5;
    else if (age < 7 * 864e5) s += 2;
    return s;
  }

  function order(list) {
    var m = read(), now = Date.now();
    var top = [], rest = [];
    (list || []).forEach(function (s, i) {
      var id = (typeof s === 'string') ? s : (s && s.id);
      var r = m[id], sc = score(r, now);
      var it = { s: s, i: i, sc: sc, t: (r && r.t) || 0 };
      if (sc > 0) top.push(it); else rest.push(it);
    });
    top.sort(function (a, b) { return (b.sc - a.sc) || (b.t - a.t) || (a.i - b.i); });
    return { top: top.map(function (x) { return x.s; }), rest: rest.map(function (x) { return x.s; }) };
  }

  window.__StkOrder = { key: key, bump: bump, order: order, read: read };
})();

/* sesh: live join-request notifications for the session bell */
(function () {
  'use strict';
  var SB = 'https://ogiwkiwrjbdmqmgqfyea.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9naXdraXdyamJkbXFtZ3FmeWVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTk2NzcsImV4cCI6MjExMjQ5NTY3N30.BZadZWP2Ot3Th3cBJ2bRWfMD9YUKge06eEuSER2EA6s';
  var TOKKEY = 'sb-ogiwkiwrjbdmqmgqfyea-auth-token';
  var POLL = 8000;
  var lastCount = -1;
  var busy = false;

  function token() {
    try {
      var raw = localStorage.getItem(TOKKEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o) return null;
      if (o.access_token) return o.access_token;
      if (o.currentSession && o.currentSession.access_token) return o.currentSession.access_token;
      return null;
    } catch (e) { return null; }
  }

  function sessionId() {
    var h = location.hash || '';
    var m = h.match(/#\/room\/([0-9a-fA-F-]{36})/);
    if (m) return m[1];
    var p = location.pathname.match(/\/(?:session|room)\/([0-9a-fA-F-]{36})/);
    return p ? p[1] : null;
  }

  function bell() { return document.querySelector('[data-reqs-open]'); }
  function badge() { return document.querySelector('[data-reqs-badge]'); }
  function sheet() { return document.getElementById('reqs-sheet'); }

  function setBadge(n) {
    var b = badge();
    if (b) {
      if (n > 0) { b.textContent = String(n); b.hidden = false; }
      else { b.hidden = true; b.textContent = ''; }
    }
    var btn = bell();
    if (btn) btn.classList.toggle('has-reqs', n > 0);
    lastCount = n;
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function headers(t) {
    return { apikey: ANON, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' };
  }

  function fetchReqs() {
    var sid = sessionId();
    var t = token();
    if (!sid || !t) return Promise.resolve(null);
    var q = SB + '/rest/v1/session_requests?select=id,user_id,note,status,created_at,'
      + 'profiles!session_requests_user_id_fkey(full_name,avatar_path)'
      + '&session_id=eq.' + sid + '&status=eq.pending&order=created_at';
    return fetch(q, { headers: headers(t), cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function rowHtml(req) {
    var p = (req && req.profiles) || {};
    var name = (p.full_name || '').trim() || 'طالب انضمام';
    var initial = name.charAt(0);
    var av = '';
    if (p.avatar_path) {
      var url = /^https?:/.test(p.avatar_path)
        ? p.avatar_path
        : SB + '/storage/v1/object/public/avatars/' + encodeURI(p.avatar_path);
      av = '<img src="' + esc(url) + '" alt="" width="32" height="32" loading="lazy">';
    } else {
      av = esc(initial);
    }
    return '<div class="sysbar-row" data-nf-row="' + esc(req.id) + '">'
      + '<span class="sysbar-av">' + av + '</span>'
      + '<span class="sysbar-t"><b>' + esc(name) + '</b> عايز ينضم'
      + (req.note ? '<span class="sysbar-n">' + esc(req.note) + '</span>' : '')
      + '</span>'
      + '<span class="sysbar-a">'
      + '<button type="button" class="chip on" data-nf-a="' + esc(req.id) + '">قبول</button>'
      + '<button type="button" class="chip" data-nf-r="' + esc(req.id) + '">رفض</button>'
      + '</span></div>';
  }

  function renderSheet(reqs) {
    var sh = sheet();
    if (!sh) return;
    var list = sh.querySelector('.msheet-list');
    if (!list) return;
    if (!reqs || !reqs.length) {
      list.innerHTML = '<div class="state-b">مفيش طلبات</div>';
      return;
    }
    list.innerHTML = '<div class="sysbar" style="margin:0">' + reqs.map(rowHtml).join('') + '</div>';
  }

  function rpc(fn, rid) {
    var t = token();
    if (!t) return Promise.resolve(false);
    return fetch(SB + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: headers(t),
      body: JSON.stringify({ rid: rid })
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  function tick(forceRender) {
    if (busy) return;
    if (!badge()) { lastCount = -1; return; }
    busy = true;
    fetchReqs().then(function (rows) {
      busy = false;
      if (!Array.isArray(rows)) return;
      var n = rows.length;
      setBadge(n);
      var sh = sheet();
      if (sh && (!sh.hidden || forceRender)) renderSheet(rows);
      try { window.__nfReqs = rows; } catch (e) {}
    }).catch(function () { busy = false; });
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('[data-nf-a],[data-nf-r]') : null;
    if (el) {
      var id = el.getAttribute('data-nf-a') || el.getAttribute('data-nf-r');
      var fn = el.getAttribute('data-nf-a') ? 'accept_request' : 'reject_request';
      el.disabled = true;
      rpc(fn, id).then(function () {
        setTimeout(function () { tick(true); }, 600);
        setTimeout(function () { tick(true); }, 2500);
      });
      return;
    }
    var open = ev.target && ev.target.closest ? ev.target.closest('[data-reqs-open]') : null;
    if (open) setTimeout(function () { tick(true); }, 60);
  }, true);

  var timer = setInterval(function () { tick(false); }, POLL);
  setInterval(function () { if (!document.querySelector('[data-reqs-badge]')) { lastCount = -1; } }, 3000);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { tick(false); }, 1200); });
  } else {
    setTimeout(function () { tick(false); }, 1200);
  }
  window.addEventListener('hashchange', function () { setTimeout(function () { tick(true); }, 900); });
  window.addEventListener('popstate', function () { setTimeout(function () { tick(true); }, 900); });
  window.__seshNotif = { tick: tick };
})();

/* ===== منع شريط الإدخال التلقائي في كروم على مربعات الشات ===== */
(function () {
  var ATTRS = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'sentences', spellcheck: 'false' };
  function fix(el) {
    if (!el || el.__noAc) return;
    el.__noAc = 1;
    for (var k in ATTRS) { try { el.setAttribute(k, ATTRS[k]) } catch (e) {} }
    try { if (!el.getAttribute('enterkeyhint')) el.setAttribute('enterkeyhint', 'send') } catch (e) {}
    try { if (el.tagName === 'INPUT' && !el.getAttribute('name')) el.setAttribute('name', 'message') } catch (e) {}
    try { el.removeAttribute('data-lpignore') } catch (e) {}
  }
  function sweep() {
    var a = document.querySelectorAll('#dm-inp, #chat-form textarea, #chat-in, .dm-inp');
    for (var i = 0; i < a.length; i++) fix(a[i]);
  }
  sweep();
  try {
    new MutationObserver(function () { sweep() }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  window.addEventListener('hashchange', function () { setTimeout(sweep, 400) });
  window.addEventListener('popstate', function () { setTimeout(sweep, 400) });
})();

/* sesh: session chat stickers (composer button + panel + REST send) */
(function () {
  'use strict';
  var SB = 'https://ogiwkiwrjbdmqmgqfyea.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9naXdraXdyamJkbXFtZ3FmeWVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTk2NzcsImV4cCI6MjExMjQ5NTY3N30.BZadZWP2Ot3Th3cBJ2bRWfMD9YUKge06eEuSER2EA6s';
  var TOKKEY = 'sb-ogiwkiwrjbdmqmgqfyea-auth-token';
  var stk = null;
  var loading = false;

  function base() {
    var s = document.querySelector('script[src*="/js/app.js"]');
    if (!s) return null;
    return s.getAttribute('src').replace(/js\/app\.js.*$/, '');
  }

  function token() {
    try {
      var o = JSON.parse(localStorage.getItem(TOKKEY) || 'null');
      if (!o) return null;
      return o.access_token || (o.currentSession && o.currentSession.access_token) || null;
    } catch (e) { return null; }
  }

  function uid() {
    try {
      var o = JSON.parse(localStorage.getItem(TOKKEY) || 'null');
      return (o && o.user && o.user.id) || null;
    } catch (e) { return null; }
  }

  function sid() {
    var m = location.pathname.match(/\/(?:session|room)\/([0-9a-fA-F-]{36})/);
    if (m) return m[1];
    var h = (location.hash || '').match(/#\/room\/([0-9a-fA-F-]{36})/);
    return h ? h[1] : null;
  }

  function stkUrl(id) { return SB + '/storage/v1/object/public/stickers/' + encodeURIComponent(String(id)) + '.webp'; }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function panel() { return document.getElementById('sesh-stkpanel'); }

  function buildPanel() {
    var p = document.createElement('div');
    p.className = 'stk-panel';
    p.id = 'sesh-stkpanel';
    p.hidden = true;
    p.innerHTML = '<div class="stk-panel-h"><span>ستيكرات</span>'
      + '<button type="button" class="stk-x" id="sesh-stk-x" aria-label="قفل">&#215;</button></div>'
      + '<div class="stk-grid" id="sesh-stk-grid"></div>';
    document.body.appendChild(p);
    p.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('#sesh-stk-x')) { p.hidden = true; return; }
      var b = t && t.closest ? t.closest('[data-stk]') : null;
      if (b) send(b.getAttribute('data-stk'));
    });
    return p;
  }

  function loadStickers() {
    if (stk || loading) return;
    loading = true;
    var b = base();
    if (!b) { loading = false; return; }
    fetch(b + 'stickers.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        loading = false;
        if (!Array.isArray(j) || !j.length) return;
        stk = j;
        fillGrid();
      })
      .catch(function () { loading = false; });
  }

  function itemHtml(s) {
    return '<button type="button" data-stk="' + esc(s.id) + '" title="' + esc(s.name || '') + '">'
      + '<img src="' + esc(stkUrl(s.id)) + '" alt="' + esc(s.name || '') + '" loading="lazy" decoding="async"></button>';
  }

  /* الترتيب حسب استخدام الشخص: الأكثر استخدامًا فوق، والباقي بترتيبه الأصلي */
  function gridHtml(list) {
    var ord = window.__StkOrder ? window.__StkOrder.order(list) : { top: [], rest: list };
    var out = '';
    if (ord.top.length) {
      out += '<div class="stk-sec">الأكثر استخدامًا</div>' + ord.top.map(itemHtml).join('')
        + '<div class="stk-sec">كل الستيكرات</div>';
    }
    out += ord.rest.map(itemHtml).join('');
    return out;
  }

  function fillGrid(force) {
    var g = document.getElementById('sesh-stk-grid');
    if (!g || !stk) return;
    if (g.dataset.done === '1' && !force) return;
    g.innerHTML = gridHtml(stk);
    g.dataset.done = '1';
  }

  function send(id) {
    var t = token(), u = uid(), s = sid();
    if (!t || !u || !s || !id) return;
    try { if (window.__StkOrder) window.__StkOrder.bump(id); } catch (e) {}
    var p = panel();
    if (p) p.hidden = true;
    fetch(SB + '/rest/v1/chat_messages', {
      method: 'POST',
      headers: {
        apikey: ANON,
        Authorization: 'Bearer ' + t,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ session_id: s, user_id: u, body: '', type: 'sticker', sticker_id: String(id) })
    }).catch(function () {});
  }

  function ensure() {
    var form = document.getElementById('chat-form');
    if (!form) {
      var p0 = panel();
      if (p0) p0.hidden = true;
      return;
    }
    if (!form.querySelector('#sesh-stk-open')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stk-open';
      btn.id = 'sesh-stk-open';
      btn.setAttribute('aria-label', 'ستيكرات');
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.2c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2"/><path d="M9 9.5h.01M15 9.5h.01"/></svg>';
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        var p = panel() || buildPanel();
        p.hidden = !p.hidden;
        if (!p.hidden) { loadStickers(); fillGrid(true); }
      });
      var send = form.querySelector('.send');
      if (send && send.parentNode === form) form.insertBefore(btn, send);
      else form.appendChild(btn);
    }
    if (!panel()) buildPanel();
  }

  document.addEventListener('mozakra:render', function () { setTimeout(ensure, 30); });
  window.addEventListener('hashchange', function () { setTimeout(ensure, 60); });
  window.addEventListener('popstate', function () { setTimeout(ensure, 60); });
  setInterval(ensure, 2500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(ensure, 800); });
  else setTimeout(ensure, 800);
})();

/* ---- after creating a session from the DM invite flow, send its invite and go back ---- */
(function () {
  'use strict';
  var SB = 'https://ogiwkiwrjbdmqmgqfyea.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9naXdraXdyamJkbXFtZ3FmeWVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTk2NzcsImV4cCI6MjExMjQ5NTY3N30.BZadZWP2Ot3Th3cBJ2bRWfMD9YUKge06eEuSER2EA6s';
  var TOKKEY = 'sb-ogiwkiwrjbdmqmgqfyea-auth-token';
  function token() {
    try { var o = JSON.parse(localStorage.getItem(TOKKEY) || 'null'); return o && (o.access_token || (o.currentSession && o.currentSession.access_token)); } catch (e) { return null; }
  }
  function roomId() {
    var m = location.pathname.match(/\/(?:session|room)\/([0-9a-fA-F-]{36})/);
    if (m) return m[1];
    var h = (location.hash || '').match(/#\/room\/([0-9a-fA-F-]{36})/);
    return h ? h[1] : null;
  }
  function fire() {
    var raw = null, thread = null, oid = null;
    try { raw = sessionStorage.getItem('sesh:inviteAfter') } catch (e) {}
    if (!raw) return;
    try { var j = JSON.parse(raw); thread = j.thread; oid = j.oid; } catch (e) { thread = raw }
    var sid = roomId(), t = token();
    if (!sid || !t) return;
    try { sessionStorage.removeItem('sesh:inviteAfter') } catch (e) {}
    fetch(SB + '/rest/v1/rpc/send_dm', {
      method: 'POST',
      headers: { apikey: ANON, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
      body: JSON.stringify({ thread: thread, message: '', p_kind: 'session_invite', p_session_id: sid })
    }).then(function () {
      var base = location.pathname.replace(/\/(session|room)\/[0-9a-fA-F-]{36}.*$/, '');
      var target = (oid ? (base + '/dm/' + oid) : base);
      history.pushState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }).catch(function () {});
  }
  window.addEventListener('popstate', function () { setTimeout(fire, 1200) });
  document.addEventListener('mozakra:render', function () { setTimeout(fire, 1200) });
})();

/* sesh: friends page paging + counts (المزيد) */
(function () {
  'use strict';
  var SB = 'https://ogiwkiwrjbdmqmgqfyea.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9naXdraXdyamJkbXFtZ3FmeWVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTk2NzcsImV4cCI6MjExMjQ5NTY3N30.BZadZWP2Ot3Th3cBJ2bRWfMD9YUKge06eEuSER2EA6s';
  var TOKKEY = 'sb-ogiwkiwrjbdmqmgqfyea-auth-token';
  var PAGE = 20;
  var st = { fr: { more: false, cursor: null, busy: false }, inb: { more: false, off: 0, busy: false }, outb: { more: false, off: 0, busy: false }, ready: false };

  function token() {
    try { var o = JSON.parse(localStorage.getItem(TOKKEY) || 'null'); return o && (o.access_token || (o.currentSession && o.currentSession.access_token)); } catch (e) { return null; }
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rpc(fn, args) {
    var t = token();
    if (!t) return Promise.reject(new Error('no token'));
    return fetch(SB + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: ANON, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (r) {
      if (!r.ok) throw new Error('rpc ' + fn + ' ' + r.status);
      return r.json();
    });
  }
  function av(p) {
    var id = p.user_id || p.id || '';
    var nm = String(p.full_name || '').trim();
    if (p.avatar_path) {
      var u = /^https?:/.test(p.avatar_path) ? p.avatar_path : SB + '/storage/v1/object/public/avatars/' + encodeURI(p.avatar_path);
      return '<span class="fr-av"><img src="' + esc(u) + '" alt="" loading="lazy"></span>';
    }
    return '<span class="fr-av">' + esc(nm.charAt(0) || '؟') + '</span>';
  }
  function friendRow(f) {
    return '<div class="fr-row">' + av(f) +
      '<span class="fr-name">' + esc(f.full_name || '') + '</span>' +
      '<span class="fr-side"><button type="button" class="btn-line btn-sm" data-fdm="' + esc(f.user_id) + '">شات</button></span></div>';
  }
  function reqRow(r, incoming) {
    var side = incoming
      ? '<span class="fr-side"><button type="button" class="btn-lemon btn-sm" data-facc="' + esc(r.request_id) + '">قبول</button>' +
        '<button type="button" class="btn-line btn-sm" data-frej="' + esc(r.request_id) + '">رفض</button></span>'
      : '<span class="fr-side muted small">' + (r.status === 'pending' ? 'مستنية الرد' : esc(r.status || '')) + '</span>';
    return '<div class="fr-row">' + av(r) + '<span class="fr-name">' + esc(r.full_name || '') + '</span>' + side + '</div>';
  }

  function pageRoot() { return document.getElementById('fr-body'); }

  function sectionOf(title) {
    var root = pageRoot();
    if (!root) return null;
    var nodes = [].slice.call(root.children);
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].classList && nodes[i].classList.contains('section') && (nodes[i].textContent || '').indexOf(title) >= 0) return nodes[i];
    }
    return null;
  }

  function moreBtn(label, handler) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-line btn-sm fr-more';
    b.textContent = label;
    b.style.margin = '10px auto 4px';
    b.style.display = 'block';
    b.addEventListener('click', function () {
      if (b.disabled) return;
      b.disabled = true;
      b.textContent = 'بيحمّل…';
      handler().then(function (stillMore) {
        b.disabled = false;
        b.textContent = stillMore ? label : 'خلص';
        if (!stillMore) setTimeout(function () { b.remove(); }, 900);
      }).catch(function () {
        b.disabled = false;
        b.textContent = 'مش قادر أحمّل. جرّب تاني';
      });
    });
    return b;
  }

  function appendRows(anchorNode, html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    var frag = document.createDocumentFragment();
    while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    if (anchorNode && anchorNode.parentNode) anchorNode.parentNode.insertBefore(frag, anchorNode);
    else pageRoot().appendChild(frag);
  }

  function wireNew(scope) {
    [].forEach.call((scope || document).querySelectorAll('[data-fdm]'), function (b) {
      if (b._w) return; b._w = 1;
      b.addEventListener('click', function () {
        history.pushState({}, '', (b.getAttribute('data-fdm') ? '/mozakra-live/probe/dm/' + b.getAttribute('data-fdm') : '/dm'));
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
    });
    [].forEach.call((scope || document).querySelectorAll('[data-facc]'), function (b) {
      if (b._w) return; b._w = 1;
      b.addEventListener('click', function () {
        b.disabled = true;
        rpc('respond_friend_request', { rid: b.getAttribute('data-facc'), accept: true }).then(function () { window.dispatchEvent(new Event('mozakra:render')); }).catch(function () { b.disabled = false; });
      });
    });
    [].forEach.call((scope || document).querySelectorAll('[data-frej]'), function (b) {
      if (b._w) return; b._w = 1;
      b.addEventListener('click', function () {
        b.disabled = true;
        rpc('respond_friend_request', { rid: b.getAttribute('data-frej'), accept: false }).then(function () { window.dispatchEvent(new Event('mozakra:render')); }).catch(function () { b.disabled = false; });
      });
    });
  }

  function setCountTitle(title, n) {
    var sec = sectionOf(title);
    if (!sec) return;
    var base = title;
    if (typeof n === 'number' && n >= 0) sec.textContent = base + ' (' + n + ')';
    else sec.textContent = base;
  }

  function render() {
    var root = pageRoot();
    if (!root) { st.ready = false; return; }
    var out = window.__seshFriends;
    if (!out) return;

    var fr = out.friends || [];
    var inc = (out.requests && out.requests.incoming) || [];
    var outg = (out.requests && out.requests.outgoing) || [];

    if (!st.ready) {
      st.ready = true;
      st.fr.more = fr.length >= PAGE;
      var last = fr[fr.length - 1];
      st.fr.cursor = last ? { created_at: last.friends_since || last.created_at || null, id: last.friend_id || last.user_id || null } : null;
      st.inb.more = inc.length >= PAGE;
      st.inb.off = inc.length;
      st.outb.more = outg.length >= PAGE;
      st.outb.off = outg.length;

      rpc('friends_count').then(function (n) { setCountTitle('أصدقاؤك', Number(n)); }).catch(function () {});
      rpc('friend_requests_count').then(function (c) {
        if (!c) return;
        setCountTitle('طلبات مستنية منك', Number(c.incoming || 0));
        setCountTitle('طلبات مبعوتة', Number(c.outgoing || 0));
      }).catch(function () {});
    }

    var existing = root.querySelectorAll('.fr-more');
    [].forEach.call(existing, function (b) { b.remove(); });

    if (st.fr.more) {
      var anchor = sectionOf('أصدقاؤك');
      var btn = moreBtn('المزيد', function () {
        var args = { p_limit: PAGE };
        if (st.fr.cursor && st.fr.cursor.created_at) { args.p_after_created = st.fr.cursor.created_at; if (st.fr.cursor.id) args.p_after_id = st.fr.cursor.id; }
        return rpc('list_friends', args).then(function (rows) {
          rows = rows || [];
          if (!rows.length) { st.fr.more = false; return false; }
          appendRows(anchor, rows.map(friendRow).join(''));
          var last = rows[rows.length - 1];
          st.fr.cursor = { created_at: last.friends_since || last.created_at || null, id: last.friend_id || last.user_id || null };
          st.fr.more = rows.length >= PAGE;
          wireNew(anchor && anchor.parentNode ? anchor.parentNode : root);
          return st.fr.more;
        });
      });
      if (anchor && anchor.nextSibling) root.insertBefore(btn, anchor.nextSibling);
      else root.appendChild(btn);
    }

    function reqMore(title, key) {
      var s2 = st[key];
      if (!s2.more) return;
      var sec = sectionOf(title);
      if (!sec) return;
      var b = moreBtn('المزيد', function () {
        return rpc('list_friend_requests', { p_limit: PAGE, p_offset: s2.off }).then(function (res) {
          var list = (key === 'inb' ? (res && res.incoming) : (res && res.outgoing)) || [];
          if (!list.length) { s2.more = false; return false; }
          appendRows(null, list.map(function (r) { return reqRow(r, key === 'inb'); }).join(''));
          s2.off += list.length;
          s2.more = list.length >= PAGE;
          wireNew(root);
          return s2.more;
        });
      });
      var last = sec;
      var sib = sec.nextSibling;
      while (sib && !(sib.classList && sib.classList.contains('section'))) { last = sib; sib = sib.nextSibling; }
      if (last && last.parentNode) last.parentNode.insertBefore(b, last.nextSibling);
    }
    reqMore('طلبات مستنية منك', 'inb');
    reqMore('طلبات مبعوتة', 'outb');

    wireNew(root);
  }

  var t = null;
  function schedule() {
    clearTimeout(t);
    t = setTimeout(function () {
      try { render(); } catch (e) {}
    }, 260);
  }
  document.addEventListener('mozakra:render', schedule);
  window.addEventListener('popstate', schedule);
  window.addEventListener('hashchange', schedule);
  setInterval(function () { if (document.getElementById('fr-body')) render(); }, 4000);
})();

/* ===== إشعارات حقيقية: إذن + اشتراك Web Push + وقت التذكير =====
   الباك إند: push_subscribe / push_unsubscribe / notification_settings_get / notification_settings_set
   المفتاح العام بس اللي بيوصل للمتصفح؛ المفتاح الخاص بيفضل على السيرفر. */
(function () {
  if (window.__SeshPush) return;
  window.__SeshPush = 1;

  var VAPID = 'BKdp03MeX7eGyUQFmQf1pcJNPMxbBt9ddek4nDf8UGDu6Ie_Mdm7JLEQ_vS84OU5v_cseV9-CJgf3qfhKxaiaG0';

  function b64ToU8(base64) {
    var pad = '='.repeat((4 - base64.length % 4) % 4);
    var s = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(s), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function frq(name, body) {
    try { return window.Frq ? window.Frq(name, body || {}) : Promise.reject(new Error('no-rpc')); }
    catch (e) { return Promise.reject(e); }
  }
  function supported() {
    return !!(window.PushManager && navigator.serviceWorker && window.Notification);
  }
  function perm() {
    try { return Notification.permission; } catch (e) { return 'denied'; }
  }
  function swReg() {
    return navigator.serviceWorker.ready.then(function (r) { return r; });
  }
  function currentSub() {
    return swReg().then(function (r) {
      return r.pushManager.getSubscription().then(function (s) { return s; });
    }).catch(function () { return null; });
  }

  var state = { enabled: false, time: '20:00', tz: '', exists: false, busy: false, err: '' };

  function loadSettings() {
    return frq('notification_settings_get').then(function (r) {
      var d = (r && r.data) ? r.data : (r || {});
      if (d && typeof d === 'object') {
        state.enabled = !!d.reminders_enabled;
        if (d.daily_reminder_time) state.time = String(d.daily_reminder_time).slice(0, 5);
        state.tz = d.timezone || '';
        state.exists = !!d.exists;
      }
      return state;
    }).catch(function () { return state; });
  }

  function subscribe() {
    if (!supported()) return Promise.reject(new Error('unsupported'));
    return swReg().then(function (reg) {
      return reg.pushManager.getSubscription().then(function (old) {
        if (old) return old;
        return reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64ToU8(VAPID)
        });
      });
    }).then(function (sub) {
      var j = sub.toJSON ? sub.toJSON() : {};
      var keys = j.keys || {};
      return frq('push_subscribe', {
        p_endpoint: sub.endpoint,
        p_p256dh: keys.p256dh || '',
        p_auth: keys.auth || '',
        p_device_label: (navigator.userAgent || '').slice(0, 60)
      }).then(function () { return sub; });
    });
  }

  function enable() {
    if (state.busy) return Promise.resolve(state);
    state.busy = true; state.err = '';
    var ask = (perm() === 'granted') ? Promise.resolve('granted') : Notification.requestPermission();
    return ask.then(function (p) {
      if (p !== 'granted') { state.busy = false; state.err = (p === 'denied') ? 'blocked' : 'dismissed'; return state; }
      return subscribe().then(function () {
        return frq('notification_settings_set', { p_enabled: true }).then(function (r) {
          var d = (r && r.data) ? r.data : r;
          if (d && d.daily_reminder_time) state.time = String(d.daily_reminder_time).slice(0, 5);
          state.enabled = true; state.busy = false; state.exists = true;
          return state;
        });
      });
    }).catch(function (e) {
      state.busy = false;
      state.err = String((e && e.message) || e || 'error');
      return state;
    });
  }

  function disable() {
    if (state.busy) return Promise.resolve(state);
    state.busy = true; state.err = '';
    return currentSub().then(function (sub) {
      var ep = sub && sub.endpoint;
      var unsub = sub ? sub.unsubscribe().catch(function () {}) : Promise.resolve();
      return unsub.then(function () {
        return ep ? frq('push_unsubscribe', { p_endpoint: ep }).catch(function () {}) : null;
      }).then(function () {
        return frq('notification_settings_set', { p_enabled: false });
      }).then(function () {
        state.enabled = false; state.busy = false;
        return state;
      });
    }).catch(function (e) {
      state.busy = false; state.err = String((e && e.message) || e || 'error');
      return state;
    });
  }

  function setTime(hhmm) {
    if (!/^\d{2}:\d{2}$/.test(String(hhmm || ''))) return Promise.resolve(state);
    return frq('notification_settings_set', { p_time: hhmm }).then(function (r) {
      var d = (r && r.data) ? r.data : r;
      if (d && d.daily_reminder_time) state.time = String(d.daily_reminder_time).slice(0, 5);
      else state.time = hhmm;
      return state;
    }).catch(function (e) { state.err = String((e && e.message) || e); return state; });
  }

  /* ---------- الواجهة: صف الإشعارات في الإعدادات ---------- */
  function label() {
    if (!supported()) return 'مش متاح على المتصفح ده';
    if (perm() === 'denied') return 'مقفولة من المتصفح';
    if (state.busy) return 'لحظة…';
    if (state.enabled) return 'شغالة';
    return 'مقفولة';
  }
  function paint() {
    var btn = document.querySelector('[data-notify]');
    if (!btn) return;
    btn.textContent = label();
    btn.setAttribute('data-push-state', state.enabled ? 'on' : 'off');
    var row = btn.closest('.drow') || btn.parentNode;
    var old = document.getElementById('sesh-push-extra');
    if (old) old.remove();
    if (!state.enabled) return;
    var wrap = document.createElement('div');
    wrap.id = 'sesh-push-extra';
    wrap.className = 'drow push-extra';
    wrap.innerHTML = '<span class="drow-b"><span class="drow-t">وقت التذكير اليومي</span></span>' +
      '<input type="time" class="inp push-time" id="sesh-push-time" value="' + state.time + '" step="300" style="width:146px;flex:0 0 146px">';
    if (row && row.parentNode) row.parentNode.insertBefore(wrap, row.nextSibling);
    var inp = document.getElementById('sesh-push-time');
    if (inp) {
      inp.addEventListener('change', function () {
        setTime(inp.value).then(function () { paint(); });
      });
    }
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-notify]') : null;
    if (!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (!supported()) return;
    if (perm() === 'denied') { state.err = 'blocked'; paint(); return; }
    (state.enabled ? disable() : enable()).then(function () { paint(); });
  }, true);

  function boot() {
    if (!document.querySelector('[data-notify]')) return;
    loadSettings().then(function () {
      return currentSub().then(function (sub) {
        /* لو الإذن ممنوح والاشتراك موجود، التذكير شغال حتى لو العلم لسه مش متزامن */
        if (sub && perm() === 'granted') state.enabled = true;
        paint();
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('mozakra:render', function () { setTimeout(boot, 60); });

  window.__seshPushApi = { state: state, enable: enable, disable: disable, setTime: setTime, reload: loadSettings, paint: paint };
})();

/* ===== إصلاح الستريك: كارت بيظهر بس لما الباك إند يقول repairable ===== */
(function () {
  if (window.__SeshStreak) return;
  window.__SeshStreak = 1;
  var lastCheck = 0, busy = false;

  function frq(name, body) {
    try { return window.Frq ? window.Frq(name, body || {}) : Promise.reject(new Error('no-rpc')); }
    catch (e) { return Promise.reject(e); }
  }
  function toast(msg) {
    try {
      var t = document.getElementById('toast');
      if (!t) return;
      t.textContent = msg; t.hidden = false; t.classList.add('on');
      clearTimeout(t.__st); t.__st = setTimeout(function () { t.classList.remove('on'); t.hidden = true; }, 3200);
    } catch (e) {}
  }
  function card() { return document.getElementById('sesh-repair'); }
  function removeCard() { var c = card(); if (c && c.parentNode) c.parentNode.removeChild(c); }

  function paint(st) {
    var home = document.querySelector('.page.home');
    if (!home) { removeCard(); return; }
    if (!st || st.reason !== 'repairable' || st.available !== true) { removeCard(); return; }
    if (card()) return;
    var days = Number(st.streak_days || 0);
    var el = document.createElement('div');
    el.className = 'setup-card'; el.id = 'sesh-repair';
    el.innerHTML =
      '<div class="setup-t">ستريكك وقف' + (days > 0 ? ' عند ' + days + ' يوم' : '') + '</div>' +
      '<div class="setup-b">عندك فرصة ترجّعه — مرة واحدة في الشهر. لو رجّعته، السلسلة تكمّل من آخر يوم ذاكرت فيه.</div>' +
      '<button type="button" class="btn-lemon setup-cta" data-repair="1">أصلح الستريك</button>';
    home.insertBefore(el, home.firstChild);
    var btn = el.querySelector('[data-repair]');
    if (btn) {
      btn.addEventListener('click', function () {
        if (busy) return;
        busy = true; btn.disabled = true;
        frq('streak_repair_use').then(function (r) {
          var d = (r && r.data) ? r.data : (r || {});
          var n = Number(d.streak_days || 0);
          toast(n > 0 ? ('رجّعنا الستريك — بقى ' + n + ' يوم') : 'تم إصلاح الستريك');
          removeCard();
          busy = false;
          try { window.dispatchEvent(new Event('mozakra:render')); } catch (e) {}
        }).catch(function (e) {
          busy = false; btn.disabled = false;
          var m = String((e && (e.message || e.details)) || e || '');
          if (/already|بالفعل|used/i.test(m)) { toast('استخدمت الإصلاح الشهر ده'); removeCard(); }
          else if (/studied|ذاكرت/i.test(m)) { toast('انت ذاكرت النهاردة — الستريك شغال'); removeCard(); }
          else toast('مش قادر أصلح الستريك دلوقتي');
        });
      });
    }
  }

  function check(force) {
    if (!document.querySelector('.page.home')) return;
    var now = Date.now();
    if (!force && now - lastCheck < 20000) return;
    lastCheck = now;
    frq('streak_repair_status').then(paint).catch(function () {});
  }

  var t = null;
  function soon(force) { clearTimeout(t); t = setTimeout(function () { check(force); }, 120); }
  window.addEventListener('mozakra:render', function () { soon(true); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { soon(true); });
  else soon(true);
  window.__seshStreak = { check: check };
})();

/* ===== الفيد التحفيزي على الرئيسية: feed_next هي المصدر، والملف المحلي احتياطي ===== */
(function () {
  if (window.__SeshFeed) return;
  window.__SeshFeed = 1;

  var PER_LOAD = 3;
  var SEEN_KEY = 'sesh:feed-seen';

  function scenery(a, b, c) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs>' +
      '<rect width="800" height="500" fill="url(#g)"/>' +
      '<circle cx="615" cy="118" r="44" fill="#ffffff" opacity="0.55"/>' +
      '<path d="M0 372 L170 208 L292 316 L414 186 L556 328 L694 226 L800 328 L800 500 L0 500Z" fill="' + c + '" opacity="0.8"/>' +
      '<path d="M0 428 L138 330 L276 418 L428 300 L598 420 L758 340 L800 368 L800 500 L0 500Z" fill="' + c + '"/>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }
  var PAL = [['#cfe4f7', '#eef6ff', '#9db8d4'], ['#d7e9e2', '#f2faf6', '#8fb3a4'],
             ['#dcdcf5', '#f3f2fc', '#a6a4cf'], ['#d9e6f2', '#f7fbfe', '#8aa9c4'],
             ['#e4e7d8', '#f7f8ef', '#a9b18f'], ['#cfd9e8', '#eef2f8', '#93a3bb']];
  var TYPE_AR = { hadith: 'حديث', hadith_qudsi: 'حديث قدسي', sahaba: 'قول صحابي', story: 'قصة', fact: 'معلومة', plan: 'خطة', win: 'مكسب', video: 'فيديو',
                  landscape: 'صورة', progress: 'تقدمك', identity: 'هوية', energy: 'طاقة', quote: 'اقتباس', tiktok: 'تيك توك' };

  /* العنوان من title، والهوك مكانه بس لو مفيش title */
  function hookOf(it) {
    var t = String(it.title || '').trim(), h = String(it.hook || '').trim();
    return t || h;
  }

  function norm(it, i) {
    if (!it) return null;
    var type = it.type || '';
    var img = it.video_thumbnail || it.image_url || it.image_thumbnail || '';
    if (!img && it.video_id && (type === 'video' || type === 'energy')) {
      img = 'https://i.ytimg.com/vi/' + it.video_id + '/hqdefault.jpg';
    }
    return {
      id: it.id, type: type, label: TYPE_AR[type] || '',
      hook: hookOf(it), title: it.title || '', body: it.body || it.fallback_body || '',
      proof: it.proof || '', action: it.action_if_then || it.action || '',
      src: it.source_name || '', srcUrl: it.source_url || '',
      img: img, credit: it.image_credit || '', lic: it.image_license || '',
      note: it.image_note || '', fallbackBody: it.fallback_body || '',
      render: it.render || '', bg: it.background_color || '', scrim: (typeof it.text_scrim === 'number' ? it.text_scrim : null),
      embed: it.embed_url || '', author: it.author_handle || '',
      video: it.video_id || '', videoUrl: it.video_url || '',
      requiresData: !!it.requires_data, i: i || 0,
      feed_version: (it.feed_version != null ? String(it.feed_version) : null)
    };
  }

  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); } catch (e) { return {}; } }
  function markSeen(id) {
    var s = seen(); var now = Date.now();
    var r = s[id] || { n: 0, t: 0 }; r.n++; r.t = now; s[id] = r;
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) {}
  }

  /* احتياطي محلي: نفس قواعد الدوران بشكل مبسّط */
  var local = null, localPrev = '';
  function pickLocal() {
    if (!local) return Promise.resolve(null);
    var s = seen(), now = Date.now(), out = null;
    for (var k = 0; k < local.length; k++) {
      var c = local[k];
      if (c.requiresData) continue;
      var r = s[c.id];
      if (r && (now - r.t < 21 * 86400000 || r.n >= 2)) continue;
      if (c.type === localPrev) continue;
      out = c; break;
    }
    if (!out) for (var j = 0; j < local.length; j++) { if (!local[j].requiresData) { out = local[j]; break; } }
    if (out) { localPrev = out.type; markSeen(out.id); }
    return Promise.resolve(out);
  }

  /* لو الخادم ما ردّش في وقت معقول، مانسيبش سكيليتون بيلف: بنعتبرها فشل ونكمل */
  var TIMEOUT = { timeout: true };
  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (res) { setTimeout(function () { res(TIMEOUT); }, ms); })]);
  }

  /* ===== أول كارت بيتطلب بدري، قبل ما الصفحة ترسم، عشان الفيد يظهر من أول فتحة ===== */
  var EARLY = { card: null, started: false, ok: false, waits: 0, fails: 0 };
  var FIRST_OK = false;
  var MOUNTED_BEFORE = false;

  /* هل المتصفح فيه جلسة محفوظة؟ (الجلسة بتتقرا من التخزين بشكل غير متزامن) */
  function tokenPresent() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k.indexOf('-auth-token') >= 0) return true;
      }
    } catch (e) {}
    return false;
  }

  /* ===== كاش الفيد: الريفريش بيرجّع نفس الكروت بنفس الترتيب ===== */
  /* v2: أي قايمة محفوظة من النسخة القديمة بتتشال أول ما التطبيق يفتح */
  var CACHE_KEY = 'sesh:feed:v2';
  var CACHE_TTL = 30 * 60 * 1000;

  /* الكاش مربوط بصاحب الحساب، عشان حساب تاني على نفس المتصفح ما يشوفش كروت غيره */
  function cacheKey() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k.indexOf('-auth-token') < 0) continue;
        var v = localStorage.getItem(k);
        if (!v) continue;
        var o = JSON.parse(v);
        var uid = (o && o.user && o.user.id) || (o && o.currentSession && o.currentSession.user && o.currentSession.user.id) || '';
        if (uid) return CACHE_KEY + ':' + uid;
      }
    } catch (e) {}
    return CACHE_KEY + ':anon';
  }

  /* تنظيف أي كاش قديم من النسخ السابقة */
  function purgeOldCaches() {
    try {
      var dead = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k.indexOf('sesh:feed:v1') === 0) dead.push(k);
      }
      dead.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    } catch (e) {}
  }
  purgeOldCaches();

  function readCache() {
    try {
      var raw = localStorage.getItem(cacheKey());
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.cards || !o.cards.length) return null;
      if (o.ts && (Date.now() - o.ts) > CACHE_TTL) { localStorage.removeItem(cacheKey()); return null; }
      return o.cards;
    } catch (e) { return null; }
  }

  /* نسخة المحتوى: لو الخادم رجّع رقم نسخة مختلف، الكاش القديم يتشال فورًا */
  var CONTENT_VERSION = null;

  function checkContentVersion(cards) {
    if (CONTENT_VERSION === null) return;
    var stored = null;
    try { stored = localStorage.getItem(cacheKey() + ':cv'); } catch (e) {}
    if (stored && stored !== String(CONTENT_VERSION)) {
      try { localStorage.removeItem(cacheKey()); } catch (e) {}
      SESSION.cards.length = 0;
      SESSION.ids = {};
      SESSION.done = false;
      try { window.dispatchEvent(new Event('mozakra:render')); } catch (e) {}
    }
    try { localStorage.setItem(cacheKey() + ':cv', String(CONTENT_VERSION)); } catch (e) {}
  }

  function writeCache(cards) {
    try {
      if (!cards || !cards.length) return;
      var fv = null;
      for (var i = cards.length - 1; i >= 0; i--) {
        if (cards[i] && cards[i].feed_version != null) { fv = String(cards[i].feed_version); break; }
      }
      localStorage.setItem(cacheKey(), JSON.stringify({ ts: Date.now(), fv: fv, cards: cards.slice(0, 30) }));
    } catch (e) {}
  }

  function cacheFeedVersion() {
    try {
      var raw = localStorage.getItem(cacheKey());
      if (!raw) return null;
      var o = JSON.parse(raw);
      return o && o.fv != null ? String(o.fv) : null;
    } catch (e) { return null; }
  }

  /* نسخة المحتوى: نداء واحد خفيف، ولو اتغيرت القايمة المحفوظة تتشال والفيد يرسم من جديد فورًا */
  function validateCache() {
    if (!window.Frq) return;
    var stored = cacheFeedVersion();
    window.Frq('feed_next', { p_mark_seen: false, p_new_session: false }).then(function (r) {
      var c = Array.isArray(r) ? r[0] : r;
      if (!c || c.feed_version == null) return;
      /* أول مرة: بنسجّل النسخة من غير ما نمسح */
      if (stored === null) {
        try {
          var raw = localStorage.getItem(cacheKey());
          if (raw) {
            var o = JSON.parse(raw);
            o.fv = String(c.feed_version);
            localStorage.setItem(cacheKey(), JSON.stringify(o));
          }
        } catch (e) {}
        return;
      }
      if (String(c.feed_version) === stored) return;
      try { localStorage.removeItem(cacheKey()); } catch (e) {}
      try { localStorage.removeItem(cacheKey() + ':cv'); } catch (e) {}
      SESSION.cards.length = 0;
      SESSION.ids = {};
      SESSION.done = false;
      var oldFeed = document.querySelector('[data-feed]');
      if (oldFeed && oldFeed.parentNode) oldFeed.parentNode.removeChild(oldFeed);
      var oldCta = document.querySelector('.feed-cta');
      if (oldCta && oldCta.parentNode) oldCta.parentNode.removeChild(oldCta);
      try { window.dispatchEvent(new Event('mozakra:render')); } catch (e) {}
    }).catch(function () {});
  }

  function startEarly() {
    if (EARLY.started) return;
    EARLY.started = true;
    /* عندنا قايمة محفوظة: مش بنطلب من الخادم غير لما المستخدم ينزل لآخر الفيد */
    if (readCache()) { NEW_SESSION = false; return; }
    (function attempt() {
      if (EARLY.ok || !window.Frq) { if (!window.Frq) setTimeout(attempt, 120); return; }
      /* بنستنى الجلسة تتقرا من المتصفح الأول — بحد أقصى ٤ ثواني، وبعدها بنجرّب برضه */
      if (!tokenPresent() && EARLY.waits < 40) { EARLY.waits++; setTimeout(attempt, 100); return; }
      var first = NEW_SESSION;
      var args = first ? { p_mark_seen: true, p_new_session: true } : { p_mark_seen: true, p_new_session: false };
      var settled = false;
      var hung = setTimeout(function () {
        /* النداء علّق: بنعتبره فشل ونعيد المحاولة بدل ما الفيد يستنى للأبد */
        if (settled) return;
        settled = true;
        EARLY.fails++;
        if (EARLY.fails < 8) setTimeout(attempt, Math.min(6000, 400 * Math.pow(2, EARLY.fails - 1)));
      }, 8000);
      window.Frq('feed_next', args).then(function (r) {
        if (settled) return;
        settled = true; clearTimeout(hung);
        FIRST_OK = true;
        EARLY.ok = true;
        NEW_SESSION = false;
        var c = Array.isArray(r) ? r[0] : r;
        if (c) {
          EARLY.card = norm(c);
          try { window.dispatchEvent(new Event('mozakra:render')); } catch (e) {}
        }
      }).catch(function () {
        if (settled) return;
        settled = true; clearTimeout(hung);
        EARLY.fails++;
        if (EARLY.fails < 8) setTimeout(attempt, Math.min(6000, 400 * Math.pow(2, EARLY.fails - 1)));
      });
    })();
  }

  function nextCard(useServer) {
    if (useServer && window.Frq) {
      var first = NEW_SESSION;
      var args = first ? { p_mark_seen: true, p_new_session: true } : { p_mark_seen: true, p_new_session: false };
      return withTimeout(Promise.resolve().then(function () {
        return window.Frq('feed_next', args);
      }), 7000).then(function (r) {
        if (r === TIMEOUT) { window.__feedFailed = true; return pickLocal(); }
        var card = Array.isArray(r) ? r[0] : r;
        window.__feedFailed = false;
        FIRST_OK = true;
        NEW_SESSION = false;
        if (card && (card.content_version != null || card.feed_version != null)) {
          CONTENT_VERSION = card.content_version != null ? card.content_version : card.feed_version;
          checkContentVersion();
        }
        return norm(card);
      }).catch(function () {
        /* لو الدالة لسه مش بتقبل بارامتر الجلسة، بنكمل بالشكل القديم بدل ما الفيد يقع */
        if (first) {
          return window.Frq('feed_next', { p_mark_seen: true }).then(function (r) {
            var card = Array.isArray(r) ? r[0] : r;
            window.__feedFailed = false;
            FIRST_OK = true;
            NEW_SESSION = false;
            return norm(card);
          }).catch(function () { window.__feedFailed = true; return pickLocal(); });
        }
        window.__feedFailed = true;
        return pickLocal();
      });
    }
    return pickLocal();
  }

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* كارت اقتباس: أسود صافي، أو صورة مع سكريم. النص أبيض كبير في النص، والكلام بيظهر كلمة كلمة */
  /* درجة لون لكل كارت، بتتغير بالـid عشان الكروت ما تبقاش كلها سودا زي بعض */
  var HUES = [212, 232, 262, 190, 168, 300, 326, 250, 142, 205];
  function hueOf(id) {
    var h = 0, s = String(id || '');
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return HUES[h % HUES.length];
  }
  /* خلفية غامقة بحياة لونية تحت السطح — مفيش برتقالي في البالِت */
  function darkTint(id) {
    var h = hueOf(id);
    var h2 = (h + 34) % 360;
    return 'radial-gradient(135% 105% at 16% 2%, hsl(' + h + ' 66% 22%) 0%, hsl(' + h + ' 52% 12%) 50%, #06070a 100%),' +
           'radial-gradient(95% 75% at 90% 98%, hsla(' + h2 + ', 78%, 46%, .42) 0%, rgba(0,0,0,0) 66%)';
  }

  /* لو الداتا حاطة أسود صريح، بنستخدم التدرّج بتاعنا بدل الأسود المسطح */
  function isPlainBlack(v) {
    var t = String(v || '').trim().toLowerCase().replace(/\s+/g, '');
    return !t || t === '#000' || t === '#000000' || t === 'black' || t === 'rgb(0,0,0)';
  }

  function quoteCard(c) {
    var raw = String(c.body || c.hook || '').trim();
    /* البيت ممكن ييجي بسطرين: السطر الجديد بيتحفظ كسطر جديد مش بيتلخبط في سطر واحد */
    var lines = raw.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) lines = [raw];
    var total = raw.split(/\s+/).filter(Boolean).length;
    var step = Math.min(0.18, 2.4 / Math.max(total, 1));
    var wi = 0;
    var spans = lines.map(function (l) {
      return l.split(/\s+/).filter(Boolean).map(function (w) {
        var i = wi++;
        return '<span class="fcard-qw" style="animation-delay:' + (0.3 + i * step).toFixed(2) + 's">' + esc(w) + '</span>';
      }).join(' ');
    }).join('<br>');
    var IS_HADITH = (c.type === 'hadith' || c.type === 'hadith_qudsi' || c.type === 'sahaba');
    var isPhoto = !IS_HADITH && (c.render === 'photo' || (!c.render && !!c.img)) && !!c.img;
    var qmeta = '';
    if (IS_HADITH) {
      /* source_name = السطر المختصر جاهز من الداتا (مثال: البخاري 6491) — يتعرض زي ما هو، بدون قص أو استخراج */
      var _badge = TYPE_AR[c.type] || '';
      var _src = String(c.src || '').trim();
      qmeta = _src ? (_badge ? _badge + ' \u00b7 ' + _src : _src) : _badge;
    }
    var node = el('<article class="fcard fcard--quote" data-feed-item="' + esc(c.id) + '" data-type="' + esc(c.type || 'quote') + '" data-render="' + (isPhoto ? 'photo' : 'black') + '">' +
      (isPhoto ? '<div class="fcard-qimg"></div><div class="fcard-qscrim"></div>' : '') +
      '<p class="fcard-qline"><span class="fcard-qtext">' + spans + '</span></p>' +
      (isPhoto && c.credit ? '<span class="fcard-qcred">' + esc(c.credit) + '</span>' : '') +
      (qmeta ? '<p class="fcard-qmeta">' + esc(qmeta) + '</p>' : '') +
      '</article>');
    if (!isPhoto) {
      node.style.background = isPlainBlack(c.bg) ? darkTint(c.id) : c.bg;
    } else {
      var layer = node.querySelector('.fcard-qimg');
      layer.style.backgroundImage = 'url("' + c.img.replace(/"/g, '%22') + '")';
      /* قوة السكريم من الداتا (0-100)، والافتراضي متوسط */
      var sc = node.querySelector('.fcard-qscrim');
      var a = (c.scrim === null ? 55 : Math.max(0, Math.min(100, c.scrim))) / 100;
      sc.style.background = 'linear-gradient(180deg, rgba(0,0,0,' + (a * 0.9).toFixed(2) + ') 0%, rgba(0,0,0,' + (a * 0.5).toFixed(2) + ') 45%, rgba(0,0,0,' + (a * 1.05).toFixed(2) + ') 100%)';
      var probe = new Image();
      probe.onerror = function () {
        /* الصورة وقعت: الكارت يرجع أسود صافي بدل ما يبقى فاضي */
        node.setAttribute('data-render', 'black');
        node.style.background = isPlainBlack(c.bg) ? darkTint(c.id) : c.bg;
        if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
        if (sc && sc.parentNode) sc.parentNode.removeChild(sc);
      };
      probe.src = c.img;
    }
    return node;
  }

  /* كارت تيك توك: الكوفر بيظهر الأول، والبلاير بيتركّب بس وقت التشغيل.
     كل الدوسات بتروح لطبقة شفافة فوق البلاير، ومفيش أي حاجة توصل لتيك توك. */
  var TT_ACTIVE = null;               /* البلاير الشغال دلوقتي (واحد بس) */
  function ttStop() {
    if (!TT_ACTIVE) return;
    try { TT_ACTIVE.stop(); } catch (e) {}
    TT_ACTIVE = null;
  }

  /* فك كتم بلاير تيك توك: الرسالة الرسمية اللي البلاير بيسمعها */
  function ttUnmute(ifr) {
    try {
      var w = (ifr && ifr.contentWindow) || null;
      if (!w) return;
      w.postMessage({ type: 'unMute', value: null, 'x-tiktok-player': true }, '*');
    } catch (e) {}
  }

  function tiktokCard(c) {
    var node = el('<article class="fcard fcard--tiktok" data-feed-item="' + esc(c.id) + '" data-type="tiktok">' +
      '<div class="fcard-tt-stage">' +
        '<div class="fcard-tt-frame">' +
          '<div class="fcard-tt-mask fcard-tt-mask-r"></div>' +
          '<div class="fcard-tt-mask fcard-tt-mask-b"></div>' +
          '<div class="fcard-tt-mask fcard-tt-mask-tr"></div>' +
          '<div class="fcard-tt-mark" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' +
          '</div>' +
        '</div>' +
        '<div class="fcard-tt-fb"><span>' + esc(c.title || '') + '</span></div>' +
      '</div>' +
      '<div class="fcard-tt-veil"></div>' +
      (c.author ? '<span class="fcard-tt-author">' + esc(c.author) + '</span>' : '') +
      '</article>');

    var stage = node.querySelector('.fcard-tt-stage');
    var frame = node.querySelector('.fcard-tt-frame');
    var veil = node.querySelector('.fcard-tt-veil');

    /* نسبة الفيديو: الفيديو معروض كامل في نص الكارت، والخلفية حواليه سودة سادة */
    var ar = Number(c.ratio || c.aspect || 0);
    if (!ar || ar <= 0) ar = 16 / 9;
    /* ارتفاع الكارت نفسه بيتبع نسبة الفيديو، فمفيش سواد حواليه */
    node.style.aspectRatio = String(ar);
    frame.style.aspectRatio = String(ar);

    var ifr = null, playing = false, started = false, armTimer = null;

    function onMsg(e) {
      if (!ifr || e.source !== ifr.contentWindow) return;
      var d = e.data || {};
      if (!d || !d['x-tiktok-player']) return;
      if (d.type === 'onStateChange' && d.value === 1) {
        started = true;
        node.classList.remove('tt-arming');
      }
    }

    function unmount() {
      playing = false;
      started = false;
      if (armTimer) { clearTimeout(armTimer); armTimer = null; }
      window.removeEventListener('message', onMsg);
      node.classList.remove('is-playing');
      node.classList.remove('tt-arming');
      if (ifr && ifr.parentNode) ifr.parentNode.removeChild(ifr);
      ifr = null;
      if (TT_ACTIVE && TT_ACTIVE.node === node) TT_ACTIVE = null;
    }

    function mount() {
      if (playing) return;
      ttStop();
      var base = c.embed || ('https://www.tiktok.com/player/v1/' + encodeURIComponent(c.video));
      var params = 'autoplay=1&loop=1&controls=0&progress_bar=0&play_button=0&volume_control=0' +
        '&fullscreen_button=0&timestamp=0&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0' +
        '&muted=0&force_muted=0';
      ifr = document.createElement('iframe');
      ifr.src = base + (base.indexOf('?') >= 0 ? '&' : '?') + params;
      ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      ifr.setAttribute('allowfullscreen', '');
      ifr.setAttribute('frameborder', '0');
      ifr.setAttribute('scrolling', 'no');
      ifr.className = 'fcard-tt-ifr';
      ifr.title = 'فيديو';
      ifr.addEventListener('load', function () { ttUnmute(ifr); });
      frame.insertBefore(ifr, frame.firstChild);
      playing = true;
      started = false;
      node.classList.add('is-playing');
      window.addEventListener('message', onMsg);
      [300, 900, 1800, 3000].forEach(function (ms) {
        setTimeout(function () { if (playing && ifr) ttUnmute(ifr); }, ms);
      });
      armTimer = setTimeout(function () {
        armTimer = null;
        if (playing && !started) {
          node.classList.add('tt-arming');
          setTimeout(function () { node.classList.remove('tt-arming'); }, 4000);
        }
      }, 2500);
      TT_ACTIVE = { node: node, stop: unmount };
    }

    /* دوسة = تشغيل، دوسة = وقف، وهكذا كل مرة */
    function toggle(ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      if (playing) unmount();
      else mount();
    }
    node.addEventListener('click', toggle);
    veil.addEventListener('click', toggle);

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting && playing) unmount(); });
      }, { threshold: 0, rootMargin: '0px' });
      io.observe(node);
    }
    return node;
  }

  function card(c) {
    if (c.type === 'quote' || c.type === 'hadith' || c.type === 'hadith_qudsi' || c.type === 'sahaba') return quoteCard(c);
    if (c.type === 'tiktok') return tiktokCard(c);
    if (c.requiresData) {
      /* الأرقام الحقيقية مش متاحة في الواجهة لسه: بنستخدم النص البديل الصادق، ومفيش نص بديل = الكارت يتشال */
      if (!c.fallbackBody) return null;
      c.body = c.fallbackBody;
      /* لو الهوك نفسه فيه أرقام، منعرضهوش فاضي أو مقطوع — الكارت يبقى نص بديل + مصدر */
      if (/\{\{/.test(String(c.hook || ''))) c.hook = '';
      c.body = String(c.body).replace(/\{\{[^}]*\}\}/g, '').replace(/\s{2,}/g, ' ').trim();
    }
    /* العنوان ما يتكررش في أول سطر من النص */
    (function () {
      var h = String(c.hook || '').trim(), b = String(c.body || '').trim();
      if (h && b.indexOf(h) === 0) {
        b = b.slice(h.length).replace(/^[\s،.:؛\-–—]+/, '');
        c.body = b;
      }
    })();
    var pal = PAL[c.i % PAL.length];
    var fallback = scenery(pal[0], pal[1], pal[2]);
    var img = c.img || fallback;
    var isVid = (c.type === 'video' || c.type === 'energy') && (c.video || c.videoUrl);
    /* بوستر يوتيوب بيوصل بأشرطة سودا على الجانبين، بنقصّه للنص مهما كان نوع الكارت */
    var ytPoster = /i\.ytimg\.com/.test(String(c.img || ''));
    var shorts = (c.type === 'energy' || c.type === 'video') && (!!c.video || ytPoster);
    var node = el('<article class="fcard' + (shorts ? ' fcard--shorts' : '') + '" data-feed-item="' + esc(c.id) + '" data-type="' + esc(c.type) + '">' +
      '<div class="fcard-img">' +
        (c.label ? '<span class="fcard-type">' + esc(c.label) + '</span>' : '') +
        (isVid ? '<button type="button" class="fcard-play" aria-label="تشغيل"><i>' +
          '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></i></button>' : '') +
      '</div>' +
      '<div class="fcard-b">' +
        '<h3 class="fcard-hook">' + esc(c.hook) + '</h3>' +
        '<p class="fcard-body">' + esc(c.body) + '</p>' +
        (c.proof ? '<p class="fcard-proof">' + esc(c.proof) + '</p>' : '') +
        (c.action ? '<p class="fcard-act">' + esc(c.action) + '</p>' : '') +
        '<div class="fcard-src">' +
          (c.src ? (c.srcUrl ? '<a class="fcard-srcn" href="' + esc(c.srcUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(c.src) + '</a>'
                              : '<span class="fcard-srcn">' + esc(c.src) + '</span>') : '<span></span>') +
          (c.credit ? '<span class="fcard-cred">صورة: ' + esc(c.credit) + '</span>' : '') +
        '</div>' +
      '</div></article>');
    var imgEl = node.querySelector('.fcard-img');
    if (imgEl) {
      imgEl.style.backgroundImage = 'url("' + img.replace(/"/g, '%22') + '")';
      if (c.img) {
        var probe = new Image();
        probe.onerror = function () { imgEl.style.backgroundImage = 'url("' + fallback + '")'; };
        probe.src = c.img;
      }
    }
    if (isVid) {
      var btn = node.querySelector('.fcard-play');
      btn.addEventListener('click', function () {
        var holder = node.querySelector('.fcard-img');
        if (!holder) return;
        var box = el('<div class="fcard-embed"></div>');
        var failed = function () {
          var fb = el('<div class="fcard-vid">' + esc(c.fallbackBody || c.body || '') + '</div>');
          if (box.parentNode) box.parentNode.replaceChild(fb, box);
        };
        if (c.videoUrl) {
          var v = document.createElement('video');
          v.src = c.videoUrl;
          v.controls = true;
          v.playsInline = true;
          v.setAttribute('playsinline', '');
          v.setAttribute('preload', 'metadata');
          if (c.img) v.poster = c.img;
          v.addEventListener('error', failed);
          box.appendChild(v);
        } else {
          var ifr = document.createElement('iframe');
          ifr.src = 'https://www.youtube-nocookie.com/embed/' + c.video + '?autoplay=1&rel=0&playsinline=1';
          ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
          ifr.setAttribute('allowfullscreen', '');
          ifr.setAttribute('frameborder', '0');
          ifr.title = c.hook || 'فيديو';
          ifr.addEventListener('error', failed);
          box.appendChild(ifr);
        }
        holder.parentNode.replaceChild(box, holder);
      });
    }
    return node;
  }

  function skeletonCard() {
    return el('<article class="fcard fcard-skel" aria-busy="true">' +
      '<div class="fcard-img"></div><div class="fcard-b">' +
      '<div class="skl-line skl-line-t"></div><div class="skl-line skl-line-m"></div>' +
      '<div class="skl-line skl-line-m"></div></div></article>');
  }

  var PER_LOAD = 8, PER_MORE = 4, MAX_TOTAL = 40;
  var SESSION = { cards: [], done: false, busy: false, ids: {} };
  /* رقم الجيل: كل mount بياخده، وأي دفعة من جيل قديم بتوقف نفسها */
  var FEED_GEN = 0;
  /* أول نداء feed_next في كل فتح للفيد بيقول للخادم إن دي جلسة جديدة (كارت الدحيح يطلع أول واحد) */
  var NEW_SESSION = true;

  var mountTries = 0;
  function mount() {
    var page = document.querySelector('.page.home');
    /* الصفحة ممكن تكون لسه بترسم: بنعيد المحاولة بدل ما الفيد يختفي خالص */
    if (!page) { if (mountTries++ < 60) setTimeout(mount, 150); return; }
    mountTries = 0;
    if (page.querySelector('[data-feed]')) return;
    /* أول فتحة: العلامة بتتحسب في startEarly؛ فتحة تانية للفيد = جلسة جديدة */
    if (MOUNTED_BEFORE) NEW_SESSION = true;
    MOUNTED_BEFORE = true;

    var feed = document.createElement('section');
    feed.className = 'feed';
    feed.setAttribute('data-feed', '1');
    /* الكارت بيتركّب في الصفحة الأول، وبعده زرار «ابدأ جلسة» بيتحط فوقه في مسار الصفحة */
    var anchor = page.querySelector('.streakrow');
    if (anchor && anchor.parentNode === page) page.insertBefore(feed, anchor);
    else page.appendChild(feed);

    try {
      var fixedBar = document.querySelector('.ctabar');
      /* لو الشريط الثابت ظاهر في الرئيسية، مش بنعمل نسخة تانية في مسار الصفحة */
      var barShown = false;
      try { barShown = !!(fixedBar && window.getComputedStyle && window.getComputedStyle(fixedBar).display !== 'none'); } catch (e) { barShown = false; }
      var src = fixedBar && fixedBar.querySelector('a');
      if (!barShown) {
      var ctaWrap = document.createElement('div');
      ctaWrap.className = 'feed-cta';
      var ctaA = document.createElement('a');
      ctaA.className = 'cta-btn';
      ctaA.setAttribute('href', src ? src.getAttribute('href') : '/mozakra-live/new');
      ctaA.textContent = src ? src.textContent : 'ابدأ جلسة';
      ctaWrap.appendChild(ctaA);
      if (feed.parentNode) feed.parentNode.insertBefore(ctaWrap, feed);
      }
    } catch (e) {}

    /* القايمة المحفوظة بتترسم الأول، من غير أي طلب للخادم */
    if (!SESSION.cards.length) {
      var cached = readCache();
      if (cached && cached.length) {
        cached.forEach(function (c) {
          if (c && c.id && !SESSION.ids[c.id]) { SESSION.ids[c.id] = 1; SESSION.cards.push(c); }
        });
        if (SESSION.cards.length) { NEW_SESSION = false; validateCache(); }
      }
    }

    /* الكروت اللي اتجابت في الجلسة دي بتترسم تاني من غير ما نطلبها من الخادم، عشان الظهور ما يتسجّلش مرتين */
    SESSION.cards.forEach(function (c) { feed.appendChild(card(c)); });

    /* الكارت اللي اتطلب بدري بيرسم على طول من غير أي انتظار */
    if (EARLY.card && !SESSION.ids[EARLY.card.id]) {
      var earlyNode = card(EARLY.card);
      if (earlyNode) {
        SESSION.ids[EARLY.card.id] = 1;
        SESSION.cards.push(EARLY.card);
        feed.appendChild(earlyNode);
      }
      EARLY.card = null;
    }

    var sentinel = document.createElement('div');
    sentinel.className = 'feed-more';
    sentinel.setAttribute('aria-hidden', 'true');
    feed.appendChild(sentinel);

    var retries = 0;
    /* كل mount بياخد رقم جيل. الدفعة اللي بدأت في جيل قديم (قبل ما الصفحة تترسم من جديد)
       كانت بتكمل تكتب في شجرة اتشالت من الصفحة، فالكروت كانت بتتحمّل ومتظهرش */
    var gen = ++FEED_GEN;

    /* الفيد الظاهر دلوقتي في الصفحة — مش الفيد اللي الـmount ده اتبنى بيه */
    function liveFeed() {
      var p = document.querySelector('.page.home');
      return p ? p.querySelector('[data-feed]') : null;
    }
    function removeSkel(f) { var box = f || liveFeed() || feed; var k = box.querySelector('.fcard-skel'); if (k) k.parentNode.removeChild(k); }
    function finish() {
      var f = liveFeed() || feed;
      removeSkel(f);
      var real = f.querySelectorAll('.fcard:not(.fcard-skel)').length;
      var confirmed = FIRST_OK || EARLY.ok;
      if (real || confirmed) {
        /* الرد وصل فعلاً (وفاضي) — دي حالة فاضية حقيقية */
        SESSION.done = true;
        var sen0 = f.querySelector('.feed-more');
        if (sen0 && sen0.parentNode) sen0.parentNode.removeChild(sen0);
        if (!real && !f.querySelector('.feed-empty')) {
          f.appendChild(el('<div class="feed-empty">مفيش حاجة جديدة دلوقتي — جرب تاني بعد شوية</div>'));
        }
        return;
      }
      /* لسه مفيش رد ناجح: منقفلش الفيد ومنسيبش الشاشة فاضية، بنعيد المحاولة */
      SESSION.done = false;
      if (!f.querySelector('.fcard') && !f.querySelector('.fcard-skel')) f.appendChild(skeletonCard());
      retries++;
      if (retries <= 8) {
        setTimeout(function () { SESSION.busy = false; loadMore(PER_LOAD); }, Math.min(8000, 500 * Math.pow(2, retries - 1)));
      }
    }
    function loadMore(n) {
      if (SESSION.busy || SESSION.done) return;
      if (SESSION.cards.length >= MAX_TOTAL) { finish(); return; }
      SESSION.busy = true;
      var got = 0, guard = 0;
      (function step() {
        /* رندر جديد للصفحة خد المسؤولية: الدفعة القديمة تقف بدل ما تكمل في الشجرة القديمة */
        if (gen !== FEED_GEN) { SESSION.busy = false; return; }
        if (got >= n || SESSION.done) { SESSION.busy = false; return; }
        if (++guard > n * 4) { SESSION.busy = false; return; }
        nextCard(true).then(function (c) {
          var f = liveFeed();
          if (!f) { SESSION.busy = false; return; }
          if (!c) {
            if (window.__feedFailed && retries < 6) {
              retries++;
              setTimeout(function () { SESSION.busy = false; loadMore(n); }, Math.min(6000, 400 * Math.pow(2, retries - 1)));
              return;
            }
            finish(); SESSION.busy = false; return;
          }
          if (SESSION.ids[c.id]) { step(); return; }
          var node = card(c);
          if (!node) { step(); return; }
          SESSION.ids[c.id] = 1;
          SESSION.cards.push(c);
          got++;
          removeSkel(f);
          var sen1 = f.querySelector('.feed-more');
          f.insertBefore(node, sen1 || null);
          writeCache(SESSION.cards);
          step();
        }).catch(function () { SESSION.busy = false; });
      })();
    }

    if (!SESSION.cards.length) feed.appendChild(skeletonCard());
    /* الحالة الفاضية مش نهائية: أي رندر جديد بيعيد المحاولة */
    if (SESSION.done && !SESSION.cards.length) SESSION.done = false;
    if (SESSION.done) {
      if (!SESSION.cards.length) {
        removeSkel();
        if (!feed.querySelector('.feed-empty')) feed.appendChild(el('<div class="feed-empty">مفيش حاجة جديدة دلوقتي — جرب تاني بعد شوية</div>'));
      }
      return;
    }

    /* مش بس لما الفيد فاضي: أي إعادة رسم للصفحة بتعمل mount جديد،
       ولو الكروت اللي في الجلسة أقل من دفعة كاملة بنكمّلها بدل ما نستنى مراقب مش هيطلق تاني */
    if (!SESSION.done && SESSION.cards.length < PER_LOAD) loadMore(PER_LOAD - SESSION.cards.length);

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          if (SESSION.busy) {
            /* الدفعة اللي قبلها لسه شغالة: المراقب بيطلق مرة واحدة بس، فبنعيد المحاولة بعد شوية */
            setTimeout(function () { if (!SESSION.busy && !SESSION.done) loadMore(PER_MORE); }, 600);
            return;
          }
          loadMore(PER_MORE);
        });
      }, { rootMargin: '700px 0px' });
      io.observe(sentinel);
      window.addEventListener('mozakra:render', function () { setTimeout(function () { if (!sentinel.parentNode) io.disconnect(); }, 4000); });
    } else {
      window.addEventListener('scroll', function () {
        if (SESSION.busy || SESSION.done) return;
        if (window.innerHeight + window.scrollY > document.body.scrollHeight - 900) loadMore(PER_MORE);
      }, { passive: true });
    }

    /* شبكة أمان: إعادة رسم الصفحة وسط تحميل الدفعة كانت بتسيب الفيد على كارت واحد
       لأن المراقب بيراقب عنصر اتشال. بنكمّل بهدوء لحد ما الدفعة تكتمل */
    var topTries = 0;
    (function topUp() {
      if (SESSION.done || SESSION.cards.length >= PER_LOAD) return;
      if (!feed.parentNode) return;
      if (SESSION.busy) { if (topTries++ < 15) setTimeout(topUp, 700); return; }
      loadMore(PER_LOAD - SESSION.cards.length);
      if (topTries++ < 15) setTimeout(topUp, 900);
    })();
  }

  /* مسار النسخة المحلية الاحتياطية: بيتحسب من مسار app.js عشان يشتغل على أي أصل */
  function basePath() {
    try {
      var el = document.querySelector('script[src*="js/app.js"]');
      if (el) {
        var u = new URL(el.getAttribute('src'), location.href).pathname;
        var m = u.match(/^(.*)\/v-[0-9a-f]{8}\//);
        if (m) return m[1] || '';
      }
    } catch (e) {}
    return '';
  }

  function boot() {
    startEarly();
    fetch((basePath() || '') + '/feed.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (arr) { local = (arr || []).map(norm); })
      .catch(function () { local = null; })
      .then(function () { setTimeout(mount, 60); });
  }

  /* الطلب الأول بيبدأ فورًا مع تحميل السكربت، قبل ما الصفحة تخلص رسم */
  startEarly();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('mozakra:render', function () { setTimeout(mount, 60); });
  window.addEventListener('hashchange', function () { setTimeout(mount, 60); });
})();
