/* Journey-HVAC video reel: one list of videos, shared by the home page carousel and /watch.
   Videos play from the Journey-HVAC YouTube channel, only when someone clicks one. */
(function (w) {
  // The list lives in Journey (Admin → Website Videos). Visitors get the videos switched ON, in order.
  var SB = 'https://gatndtsmjrxdgxquvydw.supabase.co';
  var KEY = 'sb_publishable_n9IwxZ46elew_qnLNYFNcA_z0SWP70y';
  var FILES = SB + '/storage/v1/object/public/site-videos/';
  var CHANNEL = 'https://www.youtube.com/channel/UC9WlViNw6Xqgj4KrNIvx7dQ';
  var V = [];
  function len(s) { s = Math.round(s || 0); return s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '' }

  function thumb(v) { return v.poster || '' }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var PLAY = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';

  function card(v, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'jr-card'; b.dataset.i = i;
    b.setAttribute('aria-label', 'Play: ' + v.t + (v.len ? ' (' + v.len + ')' : ''));
    b.innerHTML = '<span class="jr-thumb">' + (v.poster ? '<img src="' + esc(v.poster) + '" alt="" draggable="false">' : '') +
      (v.len ? '<span class="jr-len">' + v.len + '</span>' : '') + '<span class="jr-pb">' + PLAY + '</span></span>' +
      '<span class="jr-cap"><b>' + esc(v.t) + '</b></span>';
    return b;
  }

  /* ---------- the list, from Journey ---------- */
  var loading = null;
  function load() {
    if (loading) return loading;
    loading = fetch(SB + '/rest/v1/site_videos?select=id,title,blurb,video_path,poster_path,duration_sec&is_active=eq.true&order=sort_order.asc,created_at.asc', { headers: { apikey: KEY } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json() })
      .then(function (rows) {
        V = rows.map(function (r) { return { id: r.id, t: r.title, d: r.blurb || '', src: FILES + r.video_path, poster: r.poster_path ? FILES + r.poster_path : '', len: len(r.duration_sec) } });
        return { items: V };
      })
      .catch(function () { return { items: [] } });
    return loading;
  }

  /* ---------- our own player: starts on the tap, nothing links away, tells us when it ends ---------- */
  function play(box, v, onEnd) {
    var el = document.createElement('video');
    el.className = 'jr-frame'; el.src = v.src; if (v.poster) el.poster = v.poster;
    el.controls = true; el.playsInline = true; el.preload = 'auto';
    el.setAttribute('playsinline', ''); el.setAttribute('controlsList', 'nodownload noplaybackrate'); el.disablePictureInPicture = true;
    el.addEventListener('ended', function () { if (onEnd) onEnd() });
    el.addEventListener('contextmenu', function (e) { e.preventDefault() });
    box.innerHTML = ''; box.appendChild(el);
    var p = el.play(); if (p && p.catch) p.catch(function () { });   // called inside the tap, so sound is allowed
    return { stop: function () { try { el.pause(); el.removeAttribute('src'); el.load() } catch (e) { } box.innerHTML = '' } };
  }

  /* ---------- Home page carousel ---------- */
  function carousel(root) {
    var view = root.querySelector('.jr-view'), track = root.querySelector('.jr-track'),
      stage = root.querySelector('.jr-stage'), screen = root.querySelector('.jr-screen'),
      sTitle = root.querySelector('.jr-now b'), sDesc = root.querySelector('.jr-now span'),
      bPause = root.querySelector('.jr-pause'), bPrev = root.querySelector('.jr-prev'), bNext = root.querySelector('.jr-next'),
      bBack = root.querySelector('.jr-back');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var L = [];
    function build(list) {
      L = list; track.innerHTML = '';
      // two copies of the list so the loop never shows a gap
      for (var r = 0; r < 2; r++) L.forEach(function (v, i) { var c = card(v, i); if (r) { c.tabIndex = -1; c.setAttribute('aria-hidden', 'true') } track.appendChild(c) });
      x = 0;
    }

    var x = 0, speed = 26, last = 0, userPaused = reduce, hover = false, onScreen = true, playing = null, nudge = null, drag = null;
    function setW() { return track.scrollWidth / 2 }
    function step() { var c = track.children[0]; if (!c) return 300; return c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 20) }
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
    load().then(function (d) { if (!d.items.length) { root.hidden = true; return } build(d.items) });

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

    // pause while a MOUSE rests on the row (a finger tap on a phone must never leave it paused)
    view.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true });
    view.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false });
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
      if (moved > 12) { x = drag.from + dx; track.classList.add('jr-dragging') }
    });
    function endDrag() { if (drag) { drag = null; setTimeout(function () { track.classList.remove('jr-dragging') }, 0) } }
    addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

    track.addEventListener('click', function (e) {
      var c = e.target.closest('.jr-card'); if (!c || moved > 12) return; moved = 0;
      open(L[+c.dataset.i]);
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

  w.JourneyReel = { load: load, channel: CHANNEL, card: card, thumb: thumb, play: play, carousel: carousel, esc: esc };
})(window);
