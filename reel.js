/* Journey-HVAC video reel: one list of videos, shared by the home page carousel and /watch.
   The list and the files live in Journey (Admin → Website Videos).
   Computers play the widescreen (16:9) version in place. Phones open a full-screen, swipe-able
   player with the phone (9:16) version, like TikTok or Shorts. Nothing in either player leads off the site. */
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
    loading = fetch(SB + '/rest/v1/site_videos?select=id,title,blurb,video_path,poster_path,vertical_path,vertical_poster_path,duration_sec&is_active=eq.true&order=sort_order.asc,created_at.asc', { headers: { apikey: KEY } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json() })
      .then(function (rows) {
        var f = function (p) { return p ? (/^https?:/.test(p) ? p : FILES + p) : '' };
        V = rows.map(function (r) {
          return { id: r.id, t: r.title, d: r.blurb || '', len: len(r.duration_sec),
            src: f(r.video_path) || f(r.vertical_path), poster: f(r.poster_path) || f(r.vertical_poster_path),
            vsrc: f(r.vertical_path), vposter: f(r.vertical_poster_path) };
        });
        return { items: V };
      })
      .catch(function () { return { items: [] } });
    return loading;
  }

  /* ---------- our own player: starts on the tap, nothing links away, tells us when it ends ---------- */
  function play(box, v, onEnd) {
    var el = document.createElement('video');
    el.className = 'jr-frame'; el.dataset.title = v.t || ''; el.src = v.src || v.vsrc; if (v.poster) el.poster = v.poster;
    el.controls = true; el.playsInline = true; el.preload = 'auto';
    el.setAttribute('playsinline', ''); el.setAttribute('controlsList', 'nodownload noplaybackrate'); el.disablePictureInPicture = true;
    el.addEventListener('ended', function () { if (onEnd) onEnd() });
    el.addEventListener('contextmenu', function (e) { e.preventDefault() });
    box.innerHTML = ''; box.appendChild(el);
    var p = el.play(); if (p && p.catch) p.catch(function () { });   // called inside the tap, so sound is allowed
    return { stop: function () { try { el.pause(); el.removeAttribute('src'); el.load() } catch (e) { } box.innerHTML = '' } };
  }


  /* ---------- phones: full-screen swipe player ---------- */
  // Is this a phone held upright (or any small touch screen)? Then the full-screen player is used.
  function isPhone() { return matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 600 }
  var vw = null;
  function viewer(list, start, onClose) {
    if (vw) return;
    var ov = document.createElement('div');
    ov.className = 'jv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Journey videos');
    ov.innerHTML =
      '<div class="jv-slide jv-prev"><img alt=""></div><div class="jv-slide jv-cur"><img alt=""></div><div class="jv-slide jv-next"><img alt=""></div>' +
      '<video class="jv-vid" playsinline webkit-playsinline preload="auto" disablepictureinpicture></video>' +
      '<div class="jv-shade"></div>' +
      '<div class="jv-pp" aria-hidden="true">' + PLAY.replace(/26/g, '44') + '</div>' +
      '<div class="jv-top"><span class="jv-count"></span><button type="button" class="jv-snd" aria-label="Sound off"></button><button type="button" class="jv-x" aria-label="Close the videos"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="jv-info"><b></b><span></span><a class="jv-cta" href="/start#book">Book a demo</a></div>' +
      '<div class="jv-hint">Swipe up for the next video</div>' +
      '<div class="jv-bar"><i></i></div>';
    document.body.appendChild(ov);
    var vid = ov.querySelector('.jv-vid'), slides = { prev: ov.querySelector('.jv-prev'), cur: ov.querySelector('.jv-cur'), next: ov.querySelector('.jv-next') },
      tB = ov.querySelector('.jv-info b'), tS = ov.querySelector('.jv-info span'), count = ov.querySelector('.jv-count'),
      bar = ov.querySelector('.jv-bar i'), pp = ov.querySelector('.jv-pp'), snd = ov.querySelector('.jv-snd'), hint = ov.querySelector('.jv-hint');
    var i = start, n = list.length, busy = false, swiped = false;
    var bodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    vw = { ov: ov };

    function srcOf(v) { return v.vsrc || v.src }
    function posterOf(v) { return v.vposter || v.poster }
    function tall(v) { return !!v.vsrc }
    function setSlide(el, v) { var im = el.querySelector('img'); im.src = posterOf(v) || ''; el.classList.toggle('jv-fit', !tall(v)) }
    function fill() { setSlide(slides.cur, list[i]); setSlide(slides.prev, list[(i - 1 + n) % n]); setSlide(slides.next, list[(i + 1) % n]) }
    function start_(k) {   // point the one video element at video k and play it
      i = (k + n) % n;
      tB.textContent = list[i].t; tS.textContent = list[i].d || ''; count.textContent = (i + 1) + ' / ' + n;
      vid.classList.remove('on'); vid.classList.toggle('jv-fit', !tall(list[i])); bar.style.width = '0';
      vid.dataset.title = list[i].t || ''; vid.poster = posterOf(list[i]) || ''; vid.src = srcOf(list[i]);
      playNow();
    }
    function playNow() {
      var p = vid.play();
      if (p && p.then) p.then(function () { ov.classList.remove('paused') }).catch(function () { ov.classList.add('paused') });
    }
    vid.addEventListener('playing', function () { if (!busy) vid.classList.add('on'); ov.classList.remove('paused') });
    vid.addEventListener('pause', function () { if (!vid.ended) ov.classList.add('paused') });
    vid.addEventListener('timeupdate', function () { if (vid.duration) bar.style.width = (vid.currentTime / vid.duration * 100) + '%' });
    vid.addEventListener('ended', function () { go(1, true) });
    vid.addEventListener('contextmenu', function (e) { e.preventDefault() });
    function setSnd() { snd.innerHTML = vid.muted ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16 9l5 5M21 9l-5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'; snd.setAttribute('aria-label', vid.muted ? 'Sound on' : 'Sound off') }
    snd.addEventListener('click', function (e) { e.stopPropagation(); vid.muted = !vid.muted; setSnd() }); setSnd();

    // slide the pictures, and start the new video inside the swipe itself (so phones allow sound)
    function go(dir, auto) {
      if (busy) return; busy = true;
      if (!auto && !swiped) { swiped = true; hint.classList.add('gone') }
      start_(i + dir);
      ov.classList.add('sliding');
      slides.cur.style.transform = 'translate3d(0,' + (-dir * 100) + '%,0)';
      (dir > 0 ? slides.next : slides.prev).style.transform = 'translate3d(0,0,0)';
      (dir > 0 ? slides.prev : slides.next).style.transform = '';
      setTimeout(function () {
        ov.classList.remove('sliding');
        fill();
        ['prev', 'cur', 'next'].forEach(function (s) { slides[s].style.transform = '' });
        busy = false;
        if (!vid.paused && vid.readyState > 2) vid.classList.add('on');
      }, 300);
    }

    // touch: drag up/down to change video, tap to pause/play
    var t0 = null;
    ov.addEventListener('touchstart', function (e) {
      if (e.target.closest('.jv-top,.jv-cta')) return;
      if (busy) return;
      t0 = { y: e.touches[0].clientY, x: e.touches[0].clientX, t: Date.now(), dy: 0 };
      ov.classList.add('dragging');
    }, { passive: true });
    ov.addEventListener('touchmove', function (e) {
      if (!t0) return;
      e.preventDefault();
      var dy = e.touches[0].clientY - t0.y; t0.dy = dy;
      var h = ov.clientHeight, p = dy / h * 100;
      slides.cur.style.transform = 'translate3d(0,' + p + '%,0)';
      slides.next.style.transform = 'translate3d(0,' + (100 + p) + '%,0)';
      slides.prev.style.transform = 'translate3d(0,' + (-100 + p) + '%,0)';
      if (Math.abs(dy) > 12) vid.style.transform = 'translate3d(0,' + p + '%,0)';
    }, { passive: false });
    ov.addEventListener('touchend', function () {
      if (!t0) return;
      var dy = t0.dy, fast = Math.abs(dy) > 40 && Date.now() - t0.t < 300, far = Math.abs(dy) > ov.clientHeight * 0.18;
      ov.classList.remove('dragging'); vid.style.transform = '';
      var was = t0; t0 = null;
      if (far || fast) { go(dy < 0 ? 1 : -1); return }
      ['prev', 'cur', 'next'].forEach(function (s) { slides[s].style.transform = '' });
      if (Math.abs(was.dy) < 10) { if (vid.paused) playNow(); else vid.pause() }   // a tap
    });
    // mouse wheel / keyboard, for a tablet with a keyboard
    ov.addEventListener('wheel', function (e) { if (Math.abs(e.deltaY) > 30) go(e.deltaY > 0 ? 1 : -1) }, { passive: true });
    function onKey(e) { if (e.key === 'Escape') close(); if (e.key === 'ArrowDown') go(1); if (e.key === 'ArrowUp') go(-1) }
    addEventListener('keydown', onKey);

    // the phone's Back button closes the player instead of leaving the page
    var pushed = false;
    try { history.pushState({ jv: 1 }, ''); pushed = true } catch (e) { }
    function onPop() { close(true) }
    addEventListener('popstate', onPop);

    function close(fromPop) {
      if (!vw) return;
      removeEventListener('popstate', onPop); removeEventListener('keydown', onKey);
      try { vid.pause(); vid.removeAttribute('src'); vid.load() } catch (e) { }
      ov.remove(); document.body.style.overflow = bodyOverflow; vw = null;
      if (pushed && !fromPop) { try { history.back() } catch (e) { } }
      if (onClose) onClose(i);
    }
    ov.querySelector('.jv-x').addEventListener('click', function (e) { e.stopPropagation(); close() });
    ov.querySelector('.jv-cta').addEventListener('click', function () { removeEventListener('popstate', onPop) });

    i = start; fill(); start_(start);   // called inside the visitor's tap, so it plays with sound
    if (n < 2) hint.classList.add('gone');
    return { close: close };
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
      if (isPhone()) { root.dispatchEvent(new CustomEvent('jr-play')); playing = { stop: function () { } }; viewer(L, +c.dataset.i, function () { playing = null; last = 0 }); return }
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

  w.JourneyReel = { load: load, viewer: viewer, isPhone: isPhone, channel: CHANNEL, card: card, thumb: thumb, play: play, carousel: carousel, esc: esc };
})(window);
