// Search-targeted feature pages on journey-hvac.com (for example /ai-receptionist-for-hvac) and /pages-sitemap.xml.
// Pages are written and approved in Journey (Website Articles → Pages). Approving one there makes it live here at once:
// this function reads only PUBLISHED pages through the public site_public_pages function.
// Pages are plain server-made HTML (so Google and AI assistants can read them) with WebPage, FAQ, breadcrumb and
// video structured data. Pages are cached at the edge for 5 minutes.

const SB = 'https://gatndtsmjrxdgxquvydw.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdhdG5kdHNtanJ4ZGd4cXV2eWR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMzMDgzMjMsImV4cCI6MjA5ODg4NDMyM30._JpUIXueoySXdlk_6pNQ_hXzoDlsqsUriNShn5HGVmo';
const SITE = 'journey-hvac.com';
const ORIGIN = 'https://www.journey-hvac.com';

// Videos already hosted on the site (/videos/<key>.mp4 with a .jpg poster).
const VIDEOS = {
  clara: 'Clara, the AI receptionist, answers and books calls',
  'field-app': 'The Journey field app for HVAC technicians',
  'customer-app': "Your company's own customer app",
  estimates: 'Estimates your customers understand',
  'on-call': 'On-call scheduling for HVAC',
};
// Screenshots in /assets/shots (all from the Sunshine Comfort demo company).
const SHOTS = {
  d_calendar: 'Office calendar: a week of jobs by technician',
  d_operations: 'Operations dashboard',
  d_maintenance: 'Maintenance Dashboard: plan status at a glance',
  d_financials: 'Financials: money in, money out',
  f_jobcard: 'Field app job card with on-my-way and time clock',
  f_estimate: 'Field estimate in the Journey field app',
  f_super: 'Field supervisor view',
  portal_home: 'Customer app home screen',
  portal_records: 'Customer app: service records and invoices',
  portal_warranty: 'Customer app: equipment and warranty',
  portal_appts: 'Customer app: appointments',
};

async function rpc(args) {
  const r = await fetch(SB + '/rest/v1/rpc/site_public_pages', {
    method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ p_site: SITE, p_lang: 'en' }, args)),
  });
  if (!r.ok) throw new Error('pages ' + r.status);
  return r.json();
}

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2">$1</a>');
}
// Same rules as Journey's preview: ## / ### headings, paragraphs, - bullets, 1. numbered lists, **bold**, *italic*, links.
function md(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const out = []; let para = [], list = null;
  const fp = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
  const fl = () => { if (list) { out.push('<' + list.tag + '>' + list.items.map((i) => '<li>' + inline(i) + '</li>').join('') + '</' + list.tag + '>'); list = null; } };
  for (const raw of lines) {
    const line = raw.trim(); let m;
    if (!line) { fp(); fl(); continue; }
    if ((m = line.match(/^(#{2,4})\s+(.*)$/))) { fp(); fl(); const n = Math.min(m[1].length, 3); out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>'); continue; }
    if ((m = line.match(/^#\s+(.*)$/))) { fp(); fl(); out.push('<h2>' + inline(m[1]) + '</h2>'); continue; }
    if ((m = line.match(/^[-*•]\s+(.*)$/))) { fp(); if (!list || list.tag !== 'ul') { fl(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { fp(); if (!list || list.tag !== 'ol') { fl(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    fl(); para.push(line);
  }
  fp(); fl();
  return out.join('\n');
}
const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';

function shell({ title, description, canonical, body, jsonld = [], noindex = false, image }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:site_name" content="Journey-HVAC">${image ? `<meta property="og:image" content="${ORIGIN + image}">` : ''}
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect x='4' y='4' width='92' height='92' rx='24' fill='%230C2A47'/><text x='50' y='74' font-size='66' font-weight='800' text-anchor='middle' fill='%2300B0F0' font-family='Arial'>J</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Archivo+Black&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/hub.css">
<style>
  body{background:#F4F7FA}
  .hero{background:linear-gradient(160deg,#163E64,#0a1626);color:#fff;padding:40px 0 44px}
  .hero .in{max-width:1080px;margin:0 auto;padding:0 20px;display:grid;grid-template-columns:1.05fr .95fr;gap:36px;align-items:center}
  .crumbs{font-size:13.5px;color:#9fc3e0;margin-bottom:12px}.crumbs a{color:#cfe3f3;text-decoration:none}
  .kick{display:inline-block;font-size:12.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#00B0F0;margin-bottom:10px}
  .hero h1{font-family:'Archivo Black','Arial Black',Arial,sans-serif;font-weight:400;font-size:clamp(28px,4vw,44px);line-height:1.1}
  .hero p.s{color:#d8e8f5;font-size:18px;line-height:1.6;margin:16px 0 22px}
  .hero .row{display:flex;gap:10px;flex-wrap:wrap}
  .vid{position:relative;border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.35);background:#0a1626;aspect-ratio:16/9}
  .vid img,.vid video{width:100%;height:100%;object-fit:cover;display:block}
  .vid button{position:absolute;inset:0;border:0;background:rgba(10,22,38,.18);cursor:pointer;display:flex;align-items:center;justify-content:center}
  .vid button span{width:74px;height:74px;border-radius:50%;background:#00B0F0;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.35)}
  .vid button span:after{content:'';border-left:24px solid #04121F;border-top:15px solid transparent;border-bottom:15px solid transparent;margin-left:6px}
  .vid figcaption{position:absolute;left:0;right:0;bottom:0;padding:10px 14px;background:linear-gradient(transparent,rgba(4,18,31,.85));font-size:13.5px;color:#cfe3f3}
  .page{max-width:820px;margin:0 auto;padding:34px 20px 20px;color:#1E2A36}
  .answer{background:#fff;border-left:5px solid #00B0F0;border-radius:10px;padding:16px 20px;font-size:18px;line-height:1.6;box-shadow:0 4px 14px rgba(12,42,71,.06)}
  .answer b{display:block;font-size:12.5px;letter-spacing:.1em;text-transform:uppercase;color:#0070C0;margin-bottom:4px}
  .body{font-size:17.5px;line-height:1.7;margin-top:8px}
  .body h2{font-size:26px;line-height:1.25;color:#0C2A47;margin:34px 0 10px}
  .body h3{font-size:20px;color:#163E64;margin:24px 0 8px}
  .body p{margin:0 0 14px}.body ul,.body ol{margin:0 0 16px 24px}.body li{margin:7px 0}.body a{color:#0070C0}
  .shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin:30px 0 6px}
  .shots figure{background:#fff;border:1px solid #D5E1EC;border-radius:12px;overflow:hidden;margin:0}
  .shots img{width:100%;height:220px;object-fit:cover;object-position:top;display:block}
  .shots figcaption{font-size:13.5px;color:#46586c;padding:8px 12px}
  .faq{margin-top:36px}.faq h2{font-size:26px;color:#0C2A47;margin-bottom:12px}
  .faq details{background:#fff;border:1px solid #D5E1EC;border-radius:10px;padding:14px 18px;margin-bottom:10px}
  .faq summary{font-weight:700;cursor:pointer;font-size:17px}.faq details p{margin-top:8px;line-height:1.6}
  .cta{margin:36px 0 10px;background:linear-gradient(160deg,#163E64,#0a1626);color:#fff;border-radius:16px;padding:26px 24px}
  .cta h2{font-family:'Archivo Black',Arial,sans-serif;font-weight:400;font-size:24px}
  .cta p{color:#cfe3f3;margin:8px 0 16px}.cta .row{display:flex;gap:10px;flex-wrap:wrap}
  .more{margin-top:30px}.more h2{font-size:20px;color:#0C2A47;margin-bottom:10px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
  .grid a{display:block;background:#fff;border:1px solid #D5E1EC;border-radius:12px;padding:16px 18px;text-decoration:none;color:#1E2A36}
  .grid a:hover{border-color:#00B0F0}.grid .k{font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#0070C0}
  .grid .t{font-weight:800;font-size:17px;color:#0C2A47;margin-top:4px;line-height:1.3}
  .ft{text-align:center;color:#9fb6cc;font-size:13.5px;padding:28px 16px 36px}.ft a{color:#cfe3f3;margin:0 6px}
  @media (max-width:860px){.hero .in{grid-template-columns:1fr}}
</style>
${jsonld.map(ld).join('\n')}
<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
<script defer src="/_vercel/insights/script.js"></script>
<script defer src="/t.js"></script>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="/"><span class="j">Journey</span><span class="h">-HVAC</span></a>
  <nav class="nav">
    <a class="opt home" href="/">Home</a>
    <a class="opt" href="/why">Why Journey</a>
    <a class="opt on" href="/features">Features</a>
    <a class="opt" href="/signup">Plans &amp; pricing</a>
    <a class="opt" href="/watch">Videos</a>
    <a class="opt" href="/articles">Articles</a>
    <a class="tel" href="tel:+18446251351" aria-label="Call (844) 625-1351"><span class="long">📞 (844) 625-1351</span><span class="short">Call</span></a>
    <a class="cta" href="/start#book">Book a demo</a>
  </nav>
</div></header>
${body}
<footer class="ft">© ${new Date().getFullYear()} Journey-HVAC · <a href="tel:+18446251351">(844) 625-1351</a>·<a href="/">Home</a>·<a href="/features">Features</a>·<a href="/why">Why Journey</a>·<a href="/articles">Articles</a>·<a href="/signup">Plans &amp; pricing</a>·<a href="/privacy.html">Privacy</a>·<a href="/terms.html">Terms</a>·<a href="/support">Support</a></footer>
<script>
document.querySelectorAll('.vid button').forEach(function (b) {
  b.addEventListener('click', function () {
    var f = b.parentNode, v = document.createElement('video');
    v.src = f.dataset.src; v.controls = true; v.autoplay = true; v.playsInline = true; v.poster = f.dataset.poster;
    f.innerHTML = ''; f.appendChild(v); v.play().catch(function () {});
  });
});
</script>
<script src="https://journey-hvac.app/clara-widget.js" data-org="5bb0e0a2-9a0a-4f45-96b9-69e7fe31ba8b" data-label="Talk to Clara" data-color="#00A6D6" async></script>
</body>
</html>`;
}

const CTAS = {
  demo: { h: 'See it on your own kind of jobs', p: "Book a demo and we'll walk you through Journey-HVAC with your kind of work, or start a free 14-day trial. No credit card required.", a: ['/start#book', 'Book a demo'], b: ['/signup', 'Start the free trial'] },
  trial: { h: 'Start your free 14-day trial', p: 'No credit card required. Your customers, pricebook and team are brought in for you on a setup call.', a: ['/signup', 'Start the free trial'], b: ['/start#book', 'Book a demo'] },
};

module.exports = async function handler(req, res) {
  const q = req.query || {};
  try {
    if (q.sitemap) {
      const list = await rpc({});
      const urls = list.map((p) => `<url><loc>${ORIGIN}/${esc(p.slug)}</loc><lastmod>${String(p.updated_at).slice(0, 10)}</lastmod><priority>0.9</priority></url>`);
      res.setHeader('content-type', 'application/xml; charset=utf-8');
      res.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=3600');
      return res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>');
    }

    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=3600');
    const slug = String(q.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const p = slug ? await rpc({ p_slug: slug }) : null;
    if (!p) {
      res.setHeader('cache-control', 'public, s-maxage=60');
      return res.status(404).send(shell({ title: 'Page not found · Journey-HVAC', description: 'This page is not available.', canonical: ORIGIN + '/features', noindex: true,
        body: '<main class="page"><h1>That page isn\'t here</h1><p>It may have moved. <a href="/features">See every feature</a>.</p></main>' }));
    }

    const x = p.extras || {};
    const url = ORIGIN + '/' + p.slug;
    const faq = Array.isArray(p.faq) ? p.faq.filter((f) => f && f.q && f.a) : [];
    const cta = CTAS[x.cta] || CTAS.demo;
    const vkey = VIDEOS[x.video] ? x.video : null;
    const shots = (Array.isArray(x.shots) ? x.shots : []).filter((s) => SHOTS[s]);
    const all = await rpc({}).catch(() => []);
    const rel = (Array.isArray(x.related) ? x.related : []).map((s) => all.find((o) => o.slug === s)).filter(Boolean);
    const others = rel.length ? rel : all.filter((o) => o.slug !== p.slug).slice(0, 3);

    const media = vkey
      ? `<figure class="vid" data-src="/videos/${vkey}.mp4" data-poster="/videos/${vkey}.jpg"><img src="/videos/${vkey}.jpg" alt="${esc(VIDEOS[vkey])}" width="1280" height="720"><button type="button" aria-label="Play video: ${esc(VIDEOS[vkey])}"><span></span></button></figure>`
      : (shots[0] ? `<figure class="vid"><img src="/assets/shots/${shots[0]}.jpg" alt="${esc(SHOTS[shots[0]])}"></figure>` : '');

    const body = `<section class="hero"><div class="in"><div>
<div class="crumbs"><a href="/">Home</a> › <a href="/features">Features</a></div>
${x.kicker ? `<span class="kick">${esc(x.kicker)}</span>` : ''}
<h1>${esc(p.question || p.title)}</h1>
<p class="s">${esc(p.meta_description)}</p>
<div class="row"><a class="btn cyan" href="${cta.a[0]}">${cta.a[1]}</a><a class="btn" href="${cta.b[0]}">${cta.b[1]}</a></div>
</div>${media}</div></section>
<main class="page"><article>
<div class="answer"><b>In short</b>${esc(p.summary)}</div>
<div class="body">${md(p.body_md)}</div>
${shots.length ? '<div class="shots">' + shots.map((s) => `<figure><img src="/assets/shots/${s}.jpg" alt="${esc(SHOTS[s])}" loading="lazy"><figcaption>${esc(SHOTS[s])}</figcaption></figure>`).join('') + '</div>' : ''}
${faq.length ? '<section class="faq"><h2>Questions contractors ask</h2>' + faq.map((f) => '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>').join('') + '</section>' : ''}
</article>
<div class="cta"><h2>${esc(cta.h)}</h2><p>${esc(cta.p)}</p><div class="row"><a class="btn cyan" href="${cta.a[0]}">${cta.a[1]}</a><a class="btn" href="${cta.b[0]}">${cta.b[1]}</a><a class="btn" href="tel:+18446251351">Call (844) 625-1351</a></div></div>
${others.length ? '<section class="more"><h2>More of what Journey does</h2><div class="grid">' + others.map((o) => `<a href="/${esc(o.slug)}"><div class="k">${esc((o.extras || {}).kicker || 'Feature')}</div><div class="t">${esc(o.question || o.title)}</div></a>`).join('') + '<a href="/features"><div class="k">Every feature</div><div class="t">See everything in each plan</div></a></div></section>' : ''}
</main>`;

    const jsonld = [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, description: p.meta_description, url, dateModified: p.updated_at,
        isPartOf: { '@type': 'WebSite', name: 'Journey-HVAC', url: ORIGIN + '/' },
        about: { '@type': 'SoftwareApplication', name: 'Journey-HVAC', applicationCategory: 'BusinessApplication', operatingSystem: 'Web, iOS, Android', url: ORIGIN + '/' } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: 'Features', item: ORIGIN + '/features' },
        { '@type': 'ListItem', position: 3, name: x.kicker || p.title, item: url }] },
    ];
    if (vkey) jsonld.push({ '@context': 'https://schema.org', '@type': 'VideoObject', name: VIDEOS[vkey], description: p.meta_description,
      thumbnailUrl: ORIGIN + '/videos/' + vkey + '.jpg', contentUrl: ORIGIN + '/videos/' + vkey + '.mp4', uploadDate: p.published_at || p.updated_at });
    if (faq.length) jsonld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });

    return res.status(200).send(shell({ title: p.title, description: p.meta_description || p.summary, canonical: url, body, jsonld,
      image: vkey ? '/videos/' + vkey + '.jpg' : (shots[0] ? '/assets/shots/' + shots[0] + '.jpg' : null) }));
  } catch (e) {
    res.setHeader('cache-control', 'no-store');
    return res.status(503).send(shell({ title: 'Journey-HVAC', description: 'This page is temporarily unavailable.', canonical: ORIGIN + '/features', noindex: true,
      body: '<main class="page"><h1>This page is taking a moment</h1><p>Please try again in a minute, or <a href="/features">see every feature</a>.</p></main>' }));
  }
};
