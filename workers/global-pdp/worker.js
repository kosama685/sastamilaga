/* Sasta Milaga global product page, edge-rendered (Cloudflare Worker "sasta-global-pdp-v6", route sastamilaga.com/global-shop/p/*).
 *
 * Replaces the emergency "inquiry-only" page (sasta-global-product-quota-resilient-v5, 2026-11-14) with the SAME design as the local
 * product pages (p/*.html): shared header/footer via chrome.js, the pdp gallery / details / buy-panel layout and static-bundle.css.
 *
 * Server side (no database, no WordPress): name, SKU, category and main photo come from the 1,024 static lookup buckets on GitHub
 * Pages (data/cj/lookup/<fnv1a&1023>.json, built by tools/build-cj-static-lookup.mjs), so the page cannot fail on D1 quota or a slow origin.
 * In the browser, assets/js/global-pdp.js adds the full gallery, description, options with the destination price
 * (GET /wp-json/sm/v1/gpdp/<pid>), a delivery check (/api/cj/shipping) and the real cart (POST /wp-json/gdcs/v1/live/cart).
 * Pages stay "noindex, follow" exactly as before; no Offer markup is published (prices are confirmed per destination).
 */
export const PAGES = 'https://kosama685.github.io/sastamilaga';
export const SITE = 'https://sastamilaga.com';
const WA = '923343582295';
const CLARITY_SCRIPT = "<!-- Microsoft Clarity project zh6iif5boz -->\n<script type=\"text/javascript\">\n    (function(c,l,a,r,i,t,y){\n        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};\n        t=l.createElement(r);t.async=1;t.src=\"https://www.clarity.ms/tag/\"+i;\n        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);\n    })(window, document, \"clarity\", \"script\", \"zh6iif5boz\");\n</script>\n";
function withClarity(html) {
  // The fetched HTML template may already contain Clarity; avoid double loading.
  if (html.includes('clarity.ms/tag/') || html.includes('"zh6iif5boz"')) return html;
  return html.replace(/<head\b[^>]*>/i, head => head + '\n' + CLARITY_SCRIPT);
}
const BLOCKED_CATEGORY = /adult|sex\s*toy|erotic|condom|lubricant/i;   // same catalogue the WordPress side removes (mu-plugins/sm-live-card-actions.php)

export const bucketOf = id => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0; return (h >>> 0) & 1023; };
export const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'product';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const jsonSafe = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

async function getJSON(fetcher, url, ttl) {
  let last;
  for(let attempt=0;attempt<2;attempt++){
    // A failed upstream response must never be cached as catalog data. The
    // second key also escapes error entries cached by the previous policy.
    const source=attempt?url.replace(PAGES,SITE)+'?catalog_recovery=20261123':url;
    try{
      const r=await fetcher(source,{signal:AbortSignal.timeout(8000),cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':ttl,'300-599':-1}}});
      if(r.ok)return await r.json();
      last=Object.assign(new Error('upstream '+r.status),{status:r.status});
      await r.body?.cancel();
    }catch(e){last=e;}
  }
  throw last;
}
async function getText(fetcher, url, ttl) {
  const r = await fetcher(url, {cf: {cacheTtl: ttl, cacheEverything: true}});
  if (!r.ok) throw new Error('template ' + r.status);
  return r.text();
}
export async function lookup(fetcher, id) {
  // Snapshot keys are uppercase. Normalize BEFORE hashing, otherwise a shared
  // lowercase UUID reads a different bucket and incorrectly becomes a 404.
  id = String(id).toUpperCase();
  const key = bucketOf(id).toString(16).padStart(3, '0');
  const b = await getJSON(fetcher, `${PAGES}/data/cj/lookup/${key}.json`, 3600);
  const items = b.items || {};
  const hit = items[id] || items[id.toUpperCase()] || items[id.toLowerCase()];
  if (!hit) return null;
  const [sku, name, category, categorySlug, image] = hit;
  return {id: items[id] ? id : (items[id.toUpperCase()] ? id.toUpperCase() : id.toLowerCase()), sku, name, category, categorySlug, image, snapshot: b.snapshot};
}


const TOKEN_STOP = new Set('with for and the pack size set piece inch inches new hot salepcs'.split(' '));
export function titleTokens(name) {
  return new Set(String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length >= 3 && !TOKEN_STOP.has(w)));
}
function priceLabel(lo, hi) {
  const a = Number(lo) || 0, b = Number(hi) || 0;
  if (!(a > 0)) return 'Price on request';
  return b > a ? `US$${(a * 1.2).toFixed(2)} – US$${(b * 1.2).toFixed(2)}` : `US$${(a * 1.2).toFixed(2)}`;
}
/* Same-category related products from the static catalogue shard (data/cj/c/<slug>.js).
   Rows: [pid, sku, name, priceLo, priceHi, image, video]. Scored by shared title words.
   Server-rendered so the links exist for crawlers and AI search even without JavaScript. */
export async function relatedProducts(fetcher, p, limit = 8) {
  try {
    if (!p || !p.categorySlug) return [];
    const text = await getText(fetcher, `${PAGES}/data/cj/c/${encodeURIComponent(p.categorySlug)}.js`, 3600);
    const a = text.indexOf('['), b = text.lastIndexOf(']');
    if (a < 0 || b <= a) return [];
    const rows = JSON.parse(text.slice(a, b + 1));
    if (!Array.isArray(rows)) return [];
    const mine = titleTokens(p.name), selfId = String(p.id).toUpperCase();
    return rows.map(r => {
      if (!Array.isArray(r) || String(r[0]).toUpperCase() === selfId) return null;
      const name = String(r[2] || ''), img = String(r[5] || '');
      if (!name || !/^https:/i.test(img) || BLOCKED_CATEGORY.test(name) || BLOCKED_CATEGORY.test(p.category || '')) return null;
      if (!(Number(r[3]) > 0)) return null;
      let score = 0; titleTokens(name).forEach(t => { if (mine.has(t)) score++; });
      return { pid: String(r[0]), name, image: img, price: priceLabel(r[3], r[4]), score,
        url: `${SITE}/global-shop/p/${encodeURIComponent(String(r[0]))}/${slugify(name).slice(0, 80)}/` };
    }).filter(Boolean).sort((x, y) => y.score - x.score || x.name.localeCompare(y.name)).slice(0, limit);
  } catch { return []; }
}
/* One source for the visible FAQ text and the FAQPage structured data, so they always match. */
export function productFaqs(p) {
  const short = p.name && p.name.length > 80 ? p.name.slice(0, 79) + '…' : (p.name || 'this item');
  return [
    { q: `How much does ${short} cost?`,
      text: `The price shown for ${short} is an estimate in US dollars for your selected option and destination. You see the item price, the delivery cost and the full total before you pay, and the supplier confirms the final total with you before payment is taken.`,
      html: null },
    { q: 'Can you deliver this item to my country?',
      text: 'Delivery depends on your country and the option you choose. Select your delivery country and postcode on this page to see live carrier options. If no carrier returns a rate for your exact option and address, ordering stays paused for that destination and we tell you before anything is added to your cart. See shipping by country for delivery details.',
      html: 'Delivery depends on your country and the option you choose. Select your delivery country and postcode on this page to see live carrier options. If no carrier returns a rate for your exact option and address, ordering stays paused for that destination and we tell you before anything is added to your cart. See <a href="/shipping-to/">shipping by country</a> for delivery details.' },
    { q: 'Can I buy this item in Pakistan?',
      text: 'Yes, if a carrier returns a rate for your address. Global supplier items are prepaid and shipped internationally. For cash on delivery in Pakistan, browse the local products instead.',
      html: 'Yes, if a carrier returns a rate for your address. Global supplier items are prepaid and shipped internationally. For cash on delivery in Pakistan, browse the <a href="/">local products with cash on delivery</a> instead.' },
    { q: 'How do I order this item?',
      text: 'Choose your option and quantity, select your delivery country and postcode, pick a carrier, then add the item to your cart or choose Buy now. You review the full estimated total before you pay.',
      html: null },
    { q: 'Can I pay cash on delivery for this item?',
      text: 'No. Global supplier items are prepaid by secure checkout. Cash on delivery in Pakistan applies only to local products sold in PKR on the Pakistan storefront.',
      html: 'No. Global supplier items are prepaid by secure checkout. Cash on delivery in Pakistan applies only to <a href="/">local products sold in PKR</a> on the Pakistan storefront.' },
    { q: 'Can I return this item?',
      text: 'Yes, under the published returns policy. Damaged, defective or wrong items are replaced or refunded after review. Read the returns policy for the steps and time limits.',
      html: 'Yes, under the published <a href="/returns/">returns policy</a>. Damaged, defective or wrong items are replaced or refunded after review.' },
  ];
}

const FALLBACK_TEMPLATE = `<!doctype html><html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><!--GPDP:HEAD--><link rel="stylesheet" href="/assets/theme/static-bundle.css"><link rel="stylesheet" href="/assets/css/global-pdp.css?v=20261211-related1"></head><body class="sm-static sm-page-static sm-gpdp-page"><div id="sm-chrome-header" data-prefix="/"></div><main id="main" class="sm-main"><div id="app" class="sm-app"><!--GPDP:MAIN--></div></main><div id="sm-chrome-footer"></div><script src="/assets/js/chrome.js" defer></script><script src="/assets/js/config.js?v=limit-20261230b" defer></script><script src="/assets/js/global-pdp.js?v=limit-20261230b" defer></script></body></html>`;

export function headHtml(p, canonical, related = [], faqs = []) {
  const title = `${p.name} | Sasta Milaga Global Shop`;
  const desc = `${p.name}. Global supplier item: choose an option, check delivery to your country and pay securely. Shipping and the full total are confirmed before payment.`.slice(0, 300);
  const graph = [
    {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/'},
      {'@type': 'ListItem', position: 2, name: 'Global Shop', item: SITE + '/c/global/index.html'},
      ...(p.categorySlug ? [{'@type': 'ListItem', position: 3, name: p.category, item: `${SITE}/c/global/${p.categorySlug}.html`}] : []),
      {'@type': 'ListItem', position: p.categorySlug ? 4 : 3, name: p.name, item: canonical}]},
    {'@type': 'Product', '@id': canonical + '#product', name: p.name, sku: p.sku || undefined, category: p.category || undefined, brand: {'@type': 'Brand', name: 'Sasta Milaga'}, image: p.image ? [p.image] : undefined, url: canonical, publisher: {'@type': 'Organization', name: 'Sasta Milaga', url: SITE + '/'}}];
  if (faqs.length) graph.push({'@type': 'FAQPage', mainEntity: faqs.map(f => ({'@type': 'Question', name: f.q, acceptedAnswer: {'@type': 'Answer', text: f.text}}))});
  if (related.length) graph.push({'@type': 'ItemList', name: `Related ${p.category || 'products'}`, itemListElement: related.map((r, i) => ({'@type': 'ListItem', position: i + 1, name: r.name, url: r.url}))});
  const ld = {'@context': 'https://schema.org', '@graph': graph};
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="product"><meta property="og:site_name" content="Sasta Milaga">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">${p.image ? `<meta property="og:image" content="${esc(p.image)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">${p.image ? `<meta name="twitter:image" content="${esc(p.image)}">` : ''}
<meta property="og:locale" content="en_PK">
<script type="application/ld+json">${jsonSafe(ld)}</script>`;
}

export function mainHtml(p, canonical, related = [], faqs = null) {
  const waText = `Assalam o Alaikum! I want to order:\n${p.name}\nProduct reference: ${p.id}\nQuantity: 1\n${canonical}`;
  const wa = `https://wa.me/${WA}?text=${encodeURIComponent(waText)}`;
  const data = {pid: p.id, sku: p.sku, name: p.name, category: p.category, categorySlug: p.categorySlug || '', image: p.image, url: canonical, wa: WA};
  const faqList = faqs && faqs.length ? faqs : productFaqs(p);
  const cat = p.categorySlug ? `<a href="/c/global/${encodeURIComponent(p.categorySlug)}.html">${esc(p.category)}</a> <span aria-hidden="true">/</span> ` : '';
  return `<nav class="sm-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/c/global/index.html">Global Shop</a> <span aria-hidden="true">/</span> ${cat}<span aria-current="page">${esc(p.name.length > 70 ? p.name.slice(0, 69) + '…' : p.name)}</span></nav>
<section class="pdp gpdp" aria-label="Product detail" data-gpdp>
 <div>
  <div class="gallery-panel"><div class="gallery-main" data-gpdp-main>${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" width="800" height="800" fetchpriority="high" decoding="async">` : ''}</div><div class="gallery-thumbs sm-static-thumbs" data-gpdp-thumbs></div></div>
  <div class="detail-panel"><h2>Product details</h2><div data-gpdp-desc><p class="gpdp-muted">Loading the supplier's product details…</p></div><p class="product-meta">SKU: <code>${esc(p.sku || p.id)}</code> · Product reference: <code>${esc(p.id)}</code></p></div>
 </div>
 <aside class="buy-panel" aria-label="Purchase options">
  <span class="eyebrow">${esc(p.category || 'Global collection')}</span>
  <h1>${esc(p.name)}</h1>
  <p class="product-meta" data-gpdp-dest>Global supplier item · prepaid · shipping confirmed before you pay</p>
  <div class="gpdp-price-row"><span class="big-price" data-gpdp-price>Price for your destination…</span></div>
  <div class="gpdp-options" data-gpdp-options hidden></div>
  <div class="gpdp-qty" data-gpdp-qty-wrap hidden><span id="gpdp-qty-l">Quantity</span><div class="gpdp-qty__ctl" role="group" aria-labelledby="gpdp-qty-l"><button type="button" data-step="-1" aria-label="Decrease quantity">−</button><input data-gpdp-qty type="number" inputmode="numeric" min="1" max="10" value="1" aria-labelledby="gpdp-qty-l"><button type="button" data-step="1" aria-label="Increase quantity">+</button></div></div>
  <div class="gpdp-delivery" data-gpdp-delivery role="status" aria-live="polite" hidden></div>
  <div class="buy-actions"><button type="button" class="primary-btn" data-gpdp-add disabled>Add to cart</button><button type="button" class="ghost-btn" data-gpdp-buy disabled>Buy now</button></div>
  <p class="gpdp-status" data-gpdp-status role="status" aria-live="polite"></p>
  <a class="sm-wa-btn" data-gpdp-wa href="${esc(wa)}" target="_blank" rel="noopener">Order on WhatsApp</a>
  <ul class="sm-buy-facts" role="list"><li>Prepaid secure checkout; the item, shipping and total are confirmed before you pay</li><li>Delivery options depend on your country and the option you choose</li><li>Taxes and import duties are set by your country and may be due on delivery</li><li><a href="/returns/">Returns</a> follow the published returns policy</li></ul>
 </aside>
</section>
${related.length ? `<section class="section gpdp-related" data-gpdp-related aria-label="Related products"><div class="section-head"><div><h2>More in ${esc(p.category || 'this category')}</h2><p class="gpdp-related-sub">Related ${esc(p.category || 'products')} shoppers also viewed. Prices are US dollar estimates, confirmed before you pay.</p></div>${p.categorySlug ? `<a class="ghost-btn" href="/c/global/${encodeURIComponent(p.categorySlug)}.html">View all ${esc(p.category || '')}</a>` : ''}</div><div class="products-row gpdp-related-row">${related.map(r => `<article class="sm-card gpdp-card"><a class="sm-card__media" href="${esc(r.url)}"><img src="${esc(r.image)}" alt="${esc(r.name)}" width="480" height="480" loading="lazy" decoding="async" referrerpolicy="strict-origin-when-cross-origin"></a><div class="sm-card__body"><h3 class="sm-card__title"><a href="${esc(r.url)}">${esc(r.name)}</a></h3><p class="sm-card__price">${esc(r.price)} <small class="sm-est">est.</small></p><div class="smqb-actions"><a class="smqb-opt sm-btn--ghost" href="${esc(r.url)}"><span>View options</span></a></div></div></article>`).join('')}</div></section>` : `<section class="section gpdp-related" data-gpdp-related aria-label="Related products" hidden></section>`}
<section class="sm-page sm-page--wide sm-faq"><div class="sm-prose"><h2>Questions about this product</h2>
${faqList.map(f => `<h3>${esc(f.q)}</h3><p>${f.html || esc(f.text)}</p>`).join('\n')}
</div></section>
<nav class="gpdp-explore" aria-label="Explore more"><h2>Explore more</h2><ul role="list">
${p.categorySlug ? `<li><a href="/c/global/${encodeURIComponent(p.categorySlug)}.html">Buy ${esc(p.category || 'products')} online</a></li><li><a href="/search/?q=${encodeURIComponent(p.category || '')}">${esc(p.category || 'Products')} prices, delivery and how to order</a></li>` : ''}
<li><a href="/c/global/index.html">Global shop – all categories</a></li>
<li><a href="/">Pakistan local products with cash on delivery</a></li>
<li><a href="/shipping-to/">Shipping by country and delivery times</a></li>
<li><a href="/returns/">Returns and refunds policy</a></li>
<li><a href="/faq/">Help centre and FAQs</a></li>
</ul></nav>
<script type="application/json" id="gpdp-data">${jsonSafe(data)}</script>`;
}

function notFound(template) {
  const head = '<title>Product not available | Sasta Milaga</title><meta name="robots" content="noindex, follow">';
  const main = '<section class="sm-page sm-page--wide"><div class="sm-prose"><h1>This product is not available</h1><p>It may have been removed by the supplier. Browse the <a href="/c/global/index.html">global collection</a> or <a href="/search/">search products</a>.</p></div></section>';
  return new Response(withClarity(template.replace('<!--GPDP:HEAD-->', head).replace('<!--GPDP:MAIN-->', main)), {status: 404, headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Sasta-Renderer': 'global-pdp-v6'}});
}

export async function handle(request, fetcher = fetch) {
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', {status: 405, headers: {Allow: 'GET, HEAD'}});
  const m = url.pathname.match(/^\/global-shop\/p\/([A-Za-z0-9-]{1,100})(?:\/([^/]*))?\/?$/);
  let template = FALLBACK_TEMPLATE;
  try { const t = await getText(fetcher, `${PAGES}/assets/templates/global-pdp.html`, 300); if (t.includes('<!--GPDP:MAIN-->') && t.includes('<!--GPDP:HEAD-->')) template = t; } catch { /* keep the inline fallback */ }
  if (!m) return notFound(template);
  let p;
  try { p = await lookup(fetcher, m[1]); }
  catch (e) { return new Response('Product data is temporarily unavailable. Please retry shortly.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '30'}}); }
  if (!p || BLOCKED_CATEGORY.test(p.category || '')) return notFound(template);
  const slug = slugify(p.name), canonical = `${SITE}/global-shop/p/${p.id}/${slug}/`;
  if (!m[2]) return Response.redirect(canonical + url.search, 301);
  const related = await relatedProducts(fetcher, p);
  const faqs = productFaqs(p);
  const html = withClarity(template.replace('<!--GPDP:HEAD-->', headHtml(p, canonical, related, faqs)).replace('<!--GPDP:MAIN-->', mainHtml(p, canonical, related, faqs)));
  return new Response(request.method === 'HEAD' ? null : html, {status: 200, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=120, s-maxage=600', 'X-Sasta-Renderer': 'global-pdp-v6',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin'}});
}

export default { fetch: request => handle(request) };
