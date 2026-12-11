// /articles, /articles/<slug> and /articles-sitemap.xml on journey-hvac.com.
// Articles are written and approved in Journey (Website Articles). Publishing there makes them live here at
// once: this function reads only PUBLISHED articles through the public site_public_articles function.
// Pages are plain server-made HTML (so Google and AI assistants can read them) with Article, FAQ and
// breadcrumb structured data. Pages are cached at the edge for 5 minutes.

const SB = 'https://gatndtsmjrxdgxquvydw.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdhdG5kdHNtanJ4ZGd4cXV2eWR3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMzMDgzMjMsImV4cCI6MjA5ODg4NDMyM30._JpUIXueoySXdlk_6pNQ_hXzoDlsqsUriNShn5HGVmo';
const SITE = 'journey-hvac.com';
const ORIGIN = 'https://www.journey-hvac.com';

async function rpc(args) {
  const r = await fetch(SB + '/rest/v1/rpc/site_public_articles', {
    method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ p_site: SITE, p_lang: 'en' }, args)),
  });
  if (!r.ok) throw new Error('articles ' + r.status);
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
const day = (ts) => new Date(ts).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';

function page({ title, description, canonical, body, jsonld = [], noindex = false }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:site_name" content="Journey-HVAC">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect x='4' y='4' width='92' height='92' rx='24' fill='%230C2A47'/><text x='50' y='74' font-size='66' font-weight='800' text-anchor='middle' fill='%2300B0F0' font-family='Arial'>J</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Archivo+Black&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/hub.css">
<style>
  body{background:#F4F7FA}
  .art{max-width:780px;margin:0 auto;padding:34px 20px 20px;color:#1E2A36}
  .crumbs{font-size:13.5px;color:#5C6B7A;margin-bottom:14px}.crumbs a{color:#0070C0;text-decoration:none}
  .art h1{font-family:'Archivo Black','Arial Black',Arial,sans-serif;font-weight:400;font-size:clamp(28px,4.4vw,42px);line-height:1.1;color:#0C2A47}
  .meta{font-size:13.5px;color:#5C6B7A;margin:10px 0 20px}
  .answer{background:#fff;border-left:5px solid #00B0F0;border-radius:10px;padding:16px 20px;font-size:18px;line-height:1.6;box-shadow:0 4px 14px rgba(12,42,71,.06)}
  .answer b{display:block;font-size:12.5px;letter-spacing:.1em;text-transform:uppercase;color:#0070C0;margin-bottom:4px}
  .body{font-size:17.5px;line-height:1.7;margin-top:8px}
  .body h2{font-size:25px;line-height:1.25;color:#0C2A47;margin:34px 0 10px}
  .body h3{font-size:20px;color:#163E64;margin:24px 0 8px}
  .body p{margin:0 0 14px}.body ul,.body ol{margin:0 0 16px 24px}.body li{margin:6px 0}
  .body a{color:#0070C0}
  .faq{margin-top:36px}.faq h2{font-size:25px;color:#0C2A47;margin-bottom:12px}
  .faq details{background:#fff;border:1px solid #D5E1EC;border-radius:10px;padding:14px 18px;margin-bottom:10px}
  .faq summary{font-weight:700;cursor:pointer;font-size:17px}.faq details p{margin-top:8px;line-height:1.6}
  .cta{margin:36px 0 10px;background:linear-gradient(160deg,#163E64,#0a1626);color:#fff;border-radius:16px;padding:26px 24px}
  .cta h2{font-family:'Archivo Black',Arial,sans-serif;font-weight:400;font-size:24px}
  .cta p{color:#cfe3f3;margin:8px 0 16px}
  .cta .row{display:flex;gap:10px;flex-wrap:wrap}
  .more{margin-top:30px}.more h2{font-size:20px;color:#0C2A47;margin-bottom:10px}
  .list a.item{display:block;background:#fff;border:1px solid #D5E1EC;border-radius:12px;padding:16px 18px;margin-bottom:12px;text-decoration:none;color:#1E2A36}
  .list a.item:hover{border-color:#00B0F0}
  .list .t{font-weight:800;font-size:18px;color:#0C2A47}.list .s{color:#46586c;margin-top:4px;line-height:1.5}
  .ft{text-align:center;color:#9fb6cc;font-size:13.5px;padding:28px 16px 36px}.ft a{color:#cfe3f3;margin:0 6px}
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
    <a class="opt" href="/features">Features</a>
    <a class="opt" href="/signup">Plans &amp; pricing</a>
    <a class="opt" href="/watch">Videos</a>
    <a class="opt on" href="/articles">Articles</a>
    <a class="tel" href="tel:+18446251351" aria-label="Call (844) 625-1351"><span class="long">📞 (844) 625-1351</span><span class="short">Call</span></a>
    <a class="cta" href="/start#book">Book a demo</a>
  </nav>
</div></header>
${body}
<footer class="ft">© ${new Date().getFullYear()} Journey-HVAC · <a href="tel:+18446251351">(844) 625-1351</a>·<a href="/">Home</a>·<a href="/why">Why Journey</a>·<a href="/articles">Articles</a>·<a href="/signup">Plans &amp; pricing</a>·<a href="/privacy.html">Privacy</a>·<a href="/terms.html">Terms</a>·<a href="/support">Support</a></footer>
<script src="https://journey-hvac.app/clara-widget.js" data-org="5bb0e0a2-9a0a-4f45-96b9-69e7fe31ba8b" data-label="Talk to Clara" data-color="#00A6D6" async></script>
</body>
</html>`;
}

const CTA = `<div class="cta"><h2>See Journey-HVAC in action</h2><p>One app for the phone, the schedule, the invoices and your customers, built by someone who ran HVAC companies for 35 years.</p>
<div class="row"><a class="btn cyan" href="/start#book">Book a demo</a><a class="btn" href="/watch">Watch the videos</a><a class="btn" href="/signup">Start the Free Trial</a></div></div>`;

module.exports = async function handler(req, res) {
  const q = req.query || {};
  try {
    // Sitemap of every published article (listed in robots.txt).
    if (q.sitemap) {
      const list = await rpc({});
      const urls = [`<url><loc>${ORIGIN}/articles</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`]
        .concat(list.map((a) => `<url><loc>${ORIGIN}/articles/${esc(a.slug)}</loc><lastmod>${String(a.updated_at).slice(0, 10)}</lastmod><priority>0.7</priority></url>`));
      res.setHeader('content-type', 'application/xml; charset=utf-8');
      res.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=3600');
      return res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>');
    }

    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=3600');
    const slug = String(q.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');

    // The list of articles.
    if (!slug) {
      const list = await rpc({});
      const items = list.length
        ? list.map((a) => `<a class="item" href="/articles/${esc(a.slug)}"><div class="t">${esc(a.title)}</div><div class="s">${esc(a.meta_description || a.summary)}</div></a>`).join('')
        : '<p>Articles are on the way. In the meantime, <a href="/watch">watch the videos</a>.</p>';
      return res.status(200).send(page({
        title: 'Articles for HVAC contractors · Journey-HVAC',
        description: 'Straight answers for HVAC and duct cleaning contractors: running the phones, the schedule, estimates, maintenance plans and the office.',
        canonical: ORIGIN + '/articles',
        body: `<main class="art"><div class="crumbs"><a href="/">Home</a> › Articles</div><h1>Articles for HVAC contractors</h1><p class="meta">Straight answers about running an HVAC company: the phones, the schedule, estimates, maintenance plans and the office.</p><div class="list">${items}</div>${CTA}</main>`,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Articles for HVAC contractors', url: ORIGIN + '/articles' }],
      }));
    }

    // One article.
    const a = await rpc({ p_slug: slug });
    if (!a) {
      res.setHeader('cache-control', 'public, s-maxage=60');
      return res.status(404).send(page({ title: 'Article not found · Journey-HVAC', description: 'This article is not available.', canonical: ORIGIN + '/articles', noindex: true,
        body: '<main class="art"><h1>That article isn\'t here</h1><p class="meta">It may have moved. <a href="/articles">See all articles</a>.</p></main>' }));
    }
    const url = ORIGIN + '/articles/' + a.slug;
    const faq = Array.isArray(a.faq) ? a.faq.filter((x) => x && x.q && x.a) : [];
    const others = (await rpc({}).catch(() => [])).filter((x) => x.slug !== a.slug).slice(0, 4);
    const updated = a.updated_at && a.published_at && new Date(a.updated_at) - new Date(a.published_at) > 86400000;
    const body = `<main class="art"><article>
<div class="crumbs"><a href="/">Home</a> › <a href="/articles">Articles</a></div>
<h1>${esc(a.title)}</h1>
<p class="meta">Journey-HVAC · ${updated ? 'Updated ' + day(a.updated_at) : day(a.published_at)}</p>
<div class="answer"><b>Short answer</b>${esc(a.summary)}</div>
<div class="body">${md(a.body_md)}</div>
${faq.length ? '<section class="faq"><h2>Questions people also ask</h2>' + faq.map((x) => '<details><summary>' + esc(x.q) + '</summary><p>' + esc(x.a) + '</p></details>').join('') + '</section>' : ''}
</article>
${CTA}
${others.length ? '<section class="more list"><h2>More articles</h2>' + others.map((o) => '<a class="item" href="/articles/' + esc(o.slug) + '"><div class="t">' + esc(o.title) + '</div></a>').join('') + '</section>' : ''}
</main>`;
    const jsonld = [
      { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.meta_description || a.summary, datePublished: a.published_at, dateModified: a.updated_at,
        mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Journey-HVAC', url: ORIGIN }, publisher: { '@type': 'Organization', name: 'Journey-HVAC', url: ORIGIN } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: 'Articles', item: ORIGIN + '/articles' },
        { '@type': 'ListItem', position: 3, name: a.title, item: url }] },
    ];
    if (faq.length) jsonld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) });
    return res.status(200).send(page({ title: a.title + ' · Journey-HVAC', description: a.meta_description || a.summary, canonical: url, body, jsonld }));
  } catch (e) {
    res.setHeader('cache-control', 'no-store');
    return res.status(503).send(page({ title: 'Articles · Journey-HVAC', description: 'Articles are temporarily unavailable.', canonical: ORIGIN + '/articles', noindex: true,
      body: '<main class="art"><h1>Articles are taking a moment</h1><p class="meta">Please try again in a minute, or <a href="/">go back home</a>.</p></main>' }));
  }
};
