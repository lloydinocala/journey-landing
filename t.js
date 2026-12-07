/* Journey website visitor counter (feeds Journey → Admin → Website Visitors).
   Anonymous: no names, no emails, nothing typed into forms. A random id in this browser lets a
   return visit count as a return visit. To stop counting your own browser, open any page once
   with ?notrack=1 (undo with ?notrack=0). */
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('notrack') === '1') localStorage.setItem('jt_off', '1');
    if (q.get('notrack') === '0') localStorage.removeItem('jt_off');
    if (localStorage.getItem('jt_off') === '1' || navigator.webdriver) { window.jt = function () {}; return; }
  } catch (e) { }

  function rid() { var a = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', s = ''; for (var i = 0; i < 20; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  function store(kind, key, make) { try { var st = window[kind], v = st.getItem(key); if (!v) { v = make(); st.setItem(key, v); } return v; } catch (e) { return make(); } }
  var vid = store('localStorage', 'jt_v', rid), sid = store('sessionStorage', 'jt_s', rid);
  var path = location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  if (path === '/index') path = '/';

  // Campaign tag: ?src=dec-email (or utm_source / utm_campaign), remembered for the rest of the visit.
  var src = '';
  try {
    var qs = new URLSearchParams(location.search);
    src = qs.get('src') || qs.get('utm_campaign') || qs.get('utm_source') || '';
    if (src) sessionStorage.setItem('jt_src', src); else src = sessionStorage.getItem('jt_src') || '';
  } catch (e) { }
  var ref = '';
  try { if (document.referrer) { var rh = new URL(document.referrer).hostname; if (rh !== location.hostname) ref = rh; } } catch (e) { }

  var queue = [], timer = null;
  function send(useBeacon) {
    if (!queue.length) return;
    var body = JSON.stringify({ events: queue.splice(0, 25) });
    if (useBeacon && navigator.sendBeacon) { try { if (navigator.sendBeacon('/api/t', body)) return; } catch (e) { } }
    try { fetch('/api/t', { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(function () { }); } catch (e) { }
  }
  function track(kind, label, value, pct, detail) {
    var e = { vid: vid, sid: sid, kind: kind, path: path };
    if (label) e.label = String(label).slice(0, 120);
    if (value != null) e.value = Math.max(0, Math.round(value));
    if (pct != null) e.pct = Math.max(0, Math.min(100, Math.round(pct)));
    if (detail) e.detail = detail;
    if (kind === 'view') { if (src) e.src = src; if (ref) e.ref = ref; }
    queue.push(e);
    clearTimeout(timer); timer = setTimeout(function () { send(false); }, kind === 'view' ? 50 : 1500);
  }
  window.jt = track;   // the booking and sign-up pages call jt('pick_time'), jt('booked'), jt('signup')

  track('view', document.title);

  // ---- time on page and how far down they scrolled (sent when they leave) ----
  var t0 = Date.now(), hidden = 0, hidAt = 0, maxScroll = 0, left = false;
  function scrollPct() {
    var h = document.documentElement, total = h.scrollHeight - innerHeight;
    var p = total > 0 ? (scrollY / total) * 100 : 100;
    if (p > maxScroll) maxScroll = p;
  }
  addEventListener('scroll', scrollPct, { passive: true }); setTimeout(scrollPct, 800);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { hidAt = Date.now(); flushVideos(); leave(); }
    else if (hidAt) { hidden += Date.now() - hidAt; hidAt = 0; left = false; }
  });
  addEventListener('pagehide', function () { flushVideos(); leave(); });
  function leave() {
    if (left) return; left = true;
    var secs = (Date.now() - t0 - hidden) / 1000;
    t0 = Date.now(); hidden = 0;
    if (secs >= 1) track('leave', null, Math.min(secs, 3600), maxScroll);
    send(true);
  }

  // ---- clicks on buttons and links ----
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a,button') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '', txt = (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim();
    var label;
    if (/^tel:/i.test(href)) label = 'Call: ' + href.replace(/^tel:\+?1?/i, '').replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');
    else if (/^mailto:/i.test(href)) label = 'Email: ' + href.replace(/^mailto:/i, '').split('?')[0];
    else if (a.classList.contains('time') || a.classList.contains('day')) return;   // booking calendar taps are counted as pick_time
    else label = (txt || href).slice(0, 80) + (href && href.charAt(0) !== '#' && !/^javascript/i.test(href) ? ' → ' + href.replace(/^https?:\/\/(www\.)?journey-hvac\.com/i, '').slice(0, 60) : '');
    if (label) track('click', label);
  }, true);

  // ---- videos: which ones get played and how much of each is watched ----
  // Silent looping background films are not counted; only videos someone chose to watch.
  var vids = [];
  function vTitle(v) {
    var t = (v.dataset && v.dataset.title) || v.getAttribute('aria-label') || '';
    if (!t) { var s = (v.currentSrc || v.src || '').split('?')[0].split('/').pop(); t = s.replace(/\.(mp4|webm|mov)$/i, '').replace(/[-_]+/g, ' '); }
    return t.slice(0, 120);
  }
  function vState(v) {
    for (var i = 0; i < vids.length; i++) if (vids[i].el === v) return vids[i];
    var s = { el: v, title: '', max: 0, dur: 0, sent: -1 }; vids.push(s); return s;
  }
  function flush(s) {
    if (!s.title || s.max < 1 || s.max === s.sent) return;
    s.sent = s.max;
    track('video', s.title, s.max, s.dur ? (s.max / s.dur) * 100 : null);
  }
  function flushVideos() { vids.forEach(flush); }
  document.addEventListener('play', function (ev) {
    var v = ev.target; if (!v || v.tagName !== 'VIDEO') return;
    if (v.loop && v.muted) return;
    var s = vState(v), t = vTitle(v);
    if (s.title && s.title !== t) { flush(s); s.max = 0; s.sent = -1; }
    s.title = t;
  }, true);
  document.addEventListener('timeupdate', function (ev) {
    var v = ev.target; if (!v || v.tagName !== 'VIDEO' || (v.loop && v.muted)) return;
    var s = vState(v); if (!s.title) return;
    if (vTitle(v) !== s.title) { flush(s); s.title = vTitle(v); s.max = 0; s.sent = -1; }
    if (v.currentTime > s.max) s.max = Math.floor(v.currentTime);
    if (v.duration && isFinite(v.duration)) s.dur = v.duration;
  }, true);
  ['pause', 'ended'].forEach(function (n) {
    document.addEventListener(n, function (ev) { var v = ev.target; if (v && v.tagName === 'VIDEO') { var s = vState(v); if (n === 'ended' && s.dur) s.max = Math.floor(s.dur); flush(s); } }, true);
  });
})();
