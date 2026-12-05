// /api/videos — reads Lloyd's "Website" playlist from the Journey-HVAC YouTube channel
// so the home page carousel and /watch follow whatever is in that playlist.
// YouTube's public playlist feed needs no API key. It returns up to 15 videos.

// Paste the playlist ID here (the part after "list=" in the playlist's link).
const PLAYLISTS = {
  featured: 'PASTE_PLAYLIST_ID_HERE'
};

function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
function tag(xml, name) {
  const m = xml.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>'));
  return m ? decode(m[1]).trim() : '';
}
// "Journey-HVAC: Run Your HVAC Company From Your Phone" -> "Run Your HVAC Company From Your Phone"
// "AI Receptionist for HVAC ... | Clara by Journey-HVAC" -> "AI Receptionist for HVAC ..."
function cleanTitle(t) {
  t = t.replace(/#\w+/g, ' ');
  t = t.split(' | ')[0];
  t = t.replace(/^Journey-HVAC\s*[:—–-]\s*/i, '');
  t = t.replace(/\s*[—–-]\s*$/, '');
  return t.replace(/\s+/g, ' ').trim();
}
// first sentence of the YouTube description, kept short
function firstLine(d) {
  d = d.replace(/https?:\/\/\S+/g, '').replace(/#\w+/g, '').replace(/\s+/g, ' ').trim();
  const m = d.match(/^(.{20,180}?[.!?])(\s|$)/);
  let s = m ? m[1] : d.slice(0, 160);
  if (!m && d.length > 160) s = s.replace(/\s+\S*$/, '') + '…';
  return s;
}
async function withTimeout(p, ms) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await p(c.signal) } finally { clearTimeout(t) }
}
async function lengthOf(id) {
  try {
    const html = await withTimeout(s => fetch('https://www.youtube.com/watch?v=' + id, {
      signal: s, headers: { 'accept-language': 'en-US,en;q=0.9', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' }
    }).then(r => r.text()), 5000);
    const m = html.match(/"lengthSeconds":"(\d+)"/);
    if (!m) return '';
    const s = +m[1]; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  } catch (e) { return '' }
}

module.exports = async function handler(req, res) {
  const key = String((req.query && req.query.row) || 'featured');
  const list = PLAYLISTS[key];
  res.setHeader('content-type', 'application/json; charset=utf-8');
  if (!list || /PASTE/.test(list)) {
    res.setHeader('cache-control', 'no-store');
    return res.status(200).send(JSON.stringify({ ok: false, reason: 'no playlist set' }));
  }
  try {
    const xml = await withTimeout(s => fetch('https://www.youtube.com/feeds/videos.xml?playlist_id=' + encodeURIComponent(list), { signal: s }).then(r => {
      if (!r.ok) throw new Error('feed ' + r.status); return r.text();
    }), 6000);
    const title = tag(xml.split('<entry')[0], 'title');
    const entries = xml.split('<entry').slice(1);
    const items = entries.map(e => ({
      id: tag(e, 'yt:videoId'),
      t: cleanTitle(tag(e, 'media:title') || tag(e, 'title')),
      d: firstLine(tag(e, 'media:description'))
    })).filter(v => /^[\w-]{11}$/.test(v.id));
    const lens = await Promise.all(items.map(v => lengthOf(v.id)));
    items.forEach((v, i) => { v.len = lens[i] });
    // fresh for 15 minutes; if YouTube is slow, keep showing the last good list for up to a day
    res.setHeader('cache-control', 'public, s-maxage=900, stale-while-revalidate=86400');
    return res.status(200).send(JSON.stringify({ ok: items.length > 0, title, items }));
  } catch (e) {
    res.setHeader('cache-control', 'public, s-maxage=60');
    return res.status(200).send(JSON.stringify({ ok: false, reason: String(e.message || e) }));
  }
};
