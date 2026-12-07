// /api/t — receives the website's anonymous visit counts from /t.js, adds the visitor's
// approximate place (country / state / city, from Vercel) and device type, and stores them in
// Journey (site_hit_log). The IP address itself is never stored. Bots and link previews are skipped.
const SB = 'https://gatndtsmjrxdgxquvydw.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdhdG5kdHNtanJ4ZGd4cXV2eWR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMzMDgzMjMsImV4cCI6MjA5ODg4NDMyM30._JpUIXueoySXdlk_6pNQ_hXzoDlsqsUriNShn5HGVmo';
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch|vercel/i;

function device(ua) {
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android/i.test(ua)) return 'phone';
  return 'computer';
}
function browser(ua) {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/samsungbrowser/i.test(ua)) return 'Samsung';
  if (/fban|fbav|instagram/i.test(ua)) return 'Facebook app';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Other';
}
function dec(s) { try { return decodeURIComponent(String(s || '')) } catch (e) { return String(s || '') } }

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  if (!raw) raw = await new Promise((ok) => { let d = ''; req.on('data', (c) => { d += c; if (d.length > 40000) req.destroy() }); req.on('end', () => ok(d)); req.on('error', () => ok('')) });
  try { return JSON.parse(raw) } catch (e) { return null }
}

module.exports = async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOT.test(ua)) return res.status(204).end();
  const body = await readBody(req);
  if (!body || !Array.isArray(body.events) || !body.events.length) return res.status(204).end();
  const p = {
    country: String(req.headers['x-vercel-ip-country'] || '').slice(0, 2),
    region: dec(req.headers['x-vercel-ip-country-region']).slice(0, 40),
    city: dec(req.headers['x-vercel-ip-city']).slice(0, 60),
    device: device(ua), browser: browser(ua),
    events: body.events.slice(0, 25),
  };
  try {
    await fetch(SB + '/rest/v1/rpc/site_hit_log', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify({ p }),
    });
  } catch (e) { /* counting must never break the website */ }
  return res.status(204).end();
};
