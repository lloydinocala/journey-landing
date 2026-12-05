/* Journey-HVAC video reel: one list of videos, shared by the home page carousel and /watch.
   Videos play from the Journey-HVAC YouTube channel, only when someone clicks one. */
(function (w) {
  var CATS = [
    { k: 'start', t: 'Start here' },
    { k: 'clara', t: 'Clara and after-hours' },
    { k: 'field', t: 'In the field' },
    { k: 'cust', t: "Your customers' app" },
    { k: 'biz', t: 'Running the shop' }
  ];
  var V = [
    { id: 'Ii8oMS_fIzw', cat: 'clara', len: '1:07', t: 'Clara, the AI receptionist', d: 'Answers every call, books real jobs and calls your on-call tech only when it matters.' },
    { id: 'mOGLxAVV6eQ', cat: 'start', len: '1:15', t: 'From Surviving to Thriving', d: 'Big-company tools for the small HVAC contractor, all in one place.' },
    { id: 'QxHAiF15fms', cat: 'field', len: '1:07', t: 'The technician field app', d: 'Real ETAs, automatic start times and step-by-step job cards.' },
    { id: '_JA478bnSMM', cat: 'cust', len: '1:21', t: "Your customers' app", d: "Booking, warranties and an AI helper, all under your company's name." },
    { id: 'zhdXQe9ZHv4', cat: 'field', len: '1:13', t: "Book next year's work today", d: 'Next Visit books the return visit, or a reminder to call, right from the job card.' },
    { id: 'tCFjBP1qx74', cat: 'clara', len: '1:07', t: 'The on-call schedule', d: 'Fair rotations, no coverage gaps, and an on-call tech who gets some sleep.' },
    { id: 'PrHQFMcfzME', cat: 'field', len: '1:07', t: 'Estimates customers understand', d: 'System estimates in plain English, with the readings right beside them.' },
    { id: 'GaD9r6r2k9k', cat: 'start', len: '1:30', t: 'Run your company from your phone', d: 'What the office sees, in your pocket, wherever the day takes you.' },
    { id: 'cmqMRCNF-wI', cat: 'start', len: '1:01', t: 'One platform for the whole company', d: 'Office, field, customers and AI, all working from the same system.' },
    { id: 'T8Mqz5hzP0E', cat: 'biz', len: '1:15', t: 'Small shop, big-company look', d: 'Look like the biggest company in town, without the overhead.' },
    { id: 'NXg_7FpQFUA', cat: 'start', len: '1:15', t: '35 years in HVAC, in one app', d: 'Built by a working contractor, not by a software company.' },
    { id: 'O7Ev1znPzNw', cat: 'biz', len: '1:15', t: "Building an app is easy. Running it isn't.", d: 'What it really takes to keep HVAC software working every single day.' },
    { id: 'Ki2B1bnWKdQ', cat: 'biz', len: '1:15', t: 'One wrong text can cost $500', d: 'Customer opt-in, opt-out and carrier registration come built in.' },
    { id: '3n5ZjiRNUP8', cat: 'cust', len: '1:15', t: "Your company's own customer app", d: 'Only a few HVAC shops in each area get it.' },
    { id: 'AjNhl5mSZzM', cat: 'cust', len: '1:15', t: 'Not every shop will get this app', d: 'A limited number of shops per area. Will yours be one of them?' }
  ];
  var CHANNEL = 'https://www.youtube.com/channel/UC9WlViNw6Xqgj4KrNIvx7dQ';
  var catName = {}; CATS.forEach(function (c) { catName[c.k] = c.t });

  function thumb(v) { return 'https://i.ytimg.com/vi/' + v.id + '/maxresdefault.jpg' }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var PLAY = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';

  function card(v, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'jr-card'; b.dataset.i = i;
    b.setAttribute('aria-label', 'Play: ' + v.t + ' (' + v.len + ')');
    b.innerHTML = '<span class="jr-thumb"><img src="' + thumb(v) + '" alt="" loading="lazy" draggable="false" onerror="this.onerror=null;this.src=\'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg\'">' +
      '<span class="jr-len">' + v.len + '</span><span class="jr-pb">' + PLAY + '</span></span>' +
      '<span class="jr-cap"><b>' + esc(v.t) + '</b><small>' + esc(catName[v.cat]) + '</small></span>';
    return b;
  }

  /* ---------- YouTube player (loaded only on the first click) ---------- */
  var apiWait = null;
  function api() {
    if (w.YT && w.YT.Player) return Promise.resolve();
    if (apiWait) return apiWait;
    apiWait = new Promise(function (res, rej) {
      var prev = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = function () { if (prev) try { prev() } catch (e) {} res() };
      var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = rej;
      document.head.appendChild(s);
      setTimeout(function () { rej(new Error('timeout')) }, 8000);
    });
    return apiWait;
  }
  // Plays video v inside box. onEnd runs when the video finishes.
  function play(box, v, onEnd) {
    box.innerHTML = '<div class="jr-frame"></div>';
    var slot = box.firstChild, player = null, dead = false;
    api().then(function () {
      if (dead) return;
      player = new w.YT.Player(slot, {
        host: 'https://www.youtube-nocookie.com', videoId: v.id,
        playerVars: { autoplay: 1, rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: function (e) { try { e.target.playVideo() } catch (x) {} },
          onStateChange: function (e) { if (e.data === 0 && onEnd) onEnd() }
        }
      });
    }).catch(function () {
      if (dead) return;
      slot.outerHTML = '<iframe class="jr-frame" src="https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="' + esc(v.t) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    });
    return { stop: function () { dead = true; try { player && player.destroy() } catch (e) {} box.innerHTML = '' } };
  }

  /* ---------- Home page carousel ---------- */
  function carousel(root) {
    var view = root.querySelector('.jr-view'), track = root.querySelector('.jr-track'),
      stage = root.querySelector('.jr-stage'), screen = root.querySelector('.jr-screen'),
      sTitle = root.querySelector('.jr-now b'), sDesc = root.querySelector('.jr-now span'),
      bPause = root.querySelector('.jr-pause'), bPrev = root.querySelector('.jr-prev'), bNext = root.querySelector('.jr-next'),
      bBack = root.querySelector('.jr-back');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // two copies of the list so the loop never shows a gap
    for (var r = 0; r < 2; r++) V.forEach(function (v, i) { var c = card(v, i); if (r) { c.tabIndex = -1; c.setAttribute('aria-hidden', 'true') } track.appendChild(c) });

    var x = 0, speed = 26, last = 0, userPaused = reduce, hover = false, onScreen = true, playing = null, nudge = null, drag = null;
    function setW() { return track.scrollWidth / 2 }
    function step() { var c = track.children[0]; return c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 20) }
    function wrap() { var s = setW(); if (s <= 0) return; while (x <= -s) x += s; while (x > 0) x -= s }
    function draw() { track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)' }
    function moving() { return !userPaused && !hover && onScreen && !playing && !drag && !document.hidden }
    function tick(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      if (nudge) {
        var k = Math.min(1, (t - nudge.t0) / 650), e = 1 - Math.pow(1 - k, 3);
        x = nudge.from + (nudge.to - nudge.from) * e;
        if (k >= 1) nudge = null;
      } else if (moving()) x -= speed * dt;
      wrap(); draw();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    function setPaused(p) {
      userPaused = p; root.classList.toggle('is-paused', p);
      bPause.setAttribute('aria-label', p ? 'Start the carousel' : 'Stop the carousel');
      bPause.innerHTML = p ? PLAY.replace('26', '20').replace('26', '20') : '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
    }
    setPaused(userPaused);
    bPause.addEventListener('click', function () { setPaused(!userPaused) });
    function go(dir) {
      var s = step(), from = nudge ? nudge.to : x;
      // land on a card edge so the advance always feels like "one card"
      var to = Math.round((from - dir * s) / s) * s;
      nudge = { from: x, to: to, t0: performance.now() };
    }
    bNext.addEventListener('click', function () { go(1) });
    bPrev.addEventListener('click', function () { go(-1) });

    view.addEventListener('mouseenter', function () { hover = true });
    view.addEventListener('mouseleave', function () { hover = false });
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting }).observe(view);

    // drag / swipe the row; a tiny movement still counts as a click
    var moved = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      drag = { x0: e.clientX, from: x, id: e.pointerId }; moved = 0; nudge = null;
    });
    addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0; moved = Math.max(moved, Math.abs(dx));
      if (moved > 6) { x = drag.from + dx; track.classList.add('jr-dragging') }
    });
    function endDrag() { if (drag) { drag = null; setTimeout(function () { track.classList.remove('jr-dragging') }, 0) } }
    addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

    track.addEventListener('click', function (e) {
      var c = e.target.closest('.jr-card'); if (!c || moved > 6) return;
      open(V[+c.dataset.i]);
    });
    root.addEventListener('keydown', function (e) {
      if (playing) { if (e.key === 'Escape') close(); return }
      if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1);
    });

    function open(v) {
      if (playing) playing.stop();
      root.dispatchEvent(new CustomEvent('jr-play'));
      sTitle.textContent = v.t; sDesc.textContent = v.d;
      root.classList.add('is-playing'); stage.hidden = false;
      playing = play(screen, v, close);
      var r = stage.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      bBack.focus({ preventScroll: true });
    }
    function close() {
      if (!playing) return;
      playing.stop(); playing = null;
      root.classList.remove('is-playing'); stage.hidden = true;
      last = 0;
    }
    bBack.addEventListener('click', close);
    return { open: open, close: close };
  }

  w.JourneyReel = { videos: V, cats: CATS, catName: catName, channel: CHANNEL, card: card, thumb: thumb, play: play, carousel: carousel, esc: esc };
})(window);
