#!/usr/bin/env node
/* Google Merchant Center feed built from the product landing pages themselves (p/*.html), so the feed and the page can never disagree.
 *   node tools/merchant-image-probe.mjs <probe.json>      (checks every image URL once; resumable)
 *   node tools/build-merchant-feed.mjs [probe.json]       ->  feeds/google-merchant.xml, feeds/merchant-report.json, artifacts/merchant-*.json
 * Only real data is written. Brand, GTIN and MPN are not in the catalogue, so they are left out and identifier_exists=no is set,
 * which is the documented way to submit products without identifiers. No ratings or reviews are generated.
 *
 * Images (feed output only, the storefront pages are never touched):
 *   - g:image_link keeps the page's own main photo when it is a real, fetchable JPEG/PNG/WebP with a normal extension and size.
 *   - Otherwise the next genuine photo from the SAME product's gallery is used (never a video, never another product's image, never a placeholder).
 *   - Photos that are real images but in .jfif/.avif are re-encoded to JPEG by tools/merchant-image-rehost.py and served from /feeds/images/.
 *   - Up to 10 further distinct gallery photos go into g:additional_image_link.
 *   - A product with no usable photo is held back from the feed (reason in the report) and returns under the same id once a real photo exists.
 * g:google_product_category comes from tools/merchant-categories.mjs; products whose category cannot be decided are held back and listed.
 * Products that Merchant Center would reject (no image, no price, no title ...) are not written; each one is listed with its reason in the report.
 * The new feed is validated and only then moved over the old one, so a failed run keeps the last good file. */
import fs from 'node:fs'; import path from 'node:path';
import { galleryOf } from './merchant-gallery.mjs';
import { loadTaxonomy, classify } from './merchant-categories.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const SITE = 'https://sastamilaga.com';
/* Google rejects titles over 150 characters. The live feed has always shortened them at a word boundary, which keeps those products listed;
 * set MERCHANT_HOLD_LONG_TITLES=1 to hold them for review instead (the stricter policy of the candidate-stage builder). */
const HOLD_LONG_TITLES = process.env.MERCHANT_HOLD_LONG_TITLES === '1';
const dir = path.join(ROOT, 'p');
const PROBE = process.argv[2] || path.join(ROOT, 'artifacts/merchant-image-probe.json');
const probe = JSON.parse(fs.readFileSync(PROBE, 'utf8'));
const tax = loadTaxonomy(path.join(ROOT, 'data/google-product-taxonomy.en-US.txt'));
const overrides = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/merchant-category-overrides.json'), 'utf8'));
const policyHolds = fs.existsSync(path.join(ROOT, 'data/merchant-policy-holds.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data/merchant-policy-holds.json'), 'utf8')) : {};
const rehostDir = path.join(ROOT, 'feeds/images');
const rehostManifestFile = path.join(ROOT, 'feeds/images/manifest.json');
const rehosted = fs.existsSync(rehostManifestFile) ? JSON.parse(fs.readFileSync(rehostManifestFile, 'utf8')) : {};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const cut = (s, n) => { if (s.length <= n) return s; const c = s.slice(0, n + 1); return c.slice(0, c.lastIndexOf(' ')).replace(/[ ,;:\-–|(]+$/, ''); };
const LD = /<script type="application\/ld\+json">(.*?)<\/script>/gs;
const OK_EXT = /\.(jpe?g|png|webp)$/i, MIME = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const norm = u => { try { return new URL(u).href; } catch { return null; } };
const extOf = u => { try { return (new URL(u).pathname.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase(); } catch { return ''; } };

/* state of one image URL from the probe: 'good' = fetchable JPEG/PNG/WebP with a standard extension, right MIME and sane size */
function judge(u, minSide) {
  const url = norm(u); const p = url && probe[url];
  if (!p || p.error || AI.test(url) || !(p.status === 200 || p.status === 206)) return null;
  if (!OK_EXT.test(new URL(url).pathname)) return null;
  if (!MIME[p.kind]) return null;
  if (!p.w || !p.h) return null;
  if (Math.min(p.w, p.h) < minSide || p.w * p.h > 64e6 || p.bytes > 16e6) return null;
  return { url, p, exactMime: p.mime === MIME[p.kind], sig: p.bytes + ':' + p.w + 'x' + p.h };
}
/* the page's existing main image is kept if it is a fetchable image, even when dimensions could not be read from the header */
function currentMainOk(u) {
  const url = norm(u); const p = url && probe[url];
  if (!p || p.error || !(p.status === 200 || p.status === 206)) return false;
  if (!OK_EXT.test(new URL(url).pathname)) return false;
  if (!MIME[p.kind]) return false;
  if (p.w && (Math.min(p.w, p.h) < 100 || p.w * p.h > 64e6)) return false;
  if (p.bytes > 16e6) return false;
  return true;
}
/* a genuine photo that only needs re-encoding (.jfif/.avif/extension-less/odd extension): real image bytes, readable size */
function convertible(u) {
  const url = norm(u); const p = url && probe[url];
  if (!p || p.error || AI.test(url) || !(p.status === 200 || p.status === 206)) return null;
  if (!['jpeg', 'png', 'webp', 'avif', 'gif'].includes(p.kind)) return null;
  if (p.w && Math.min(p.w, p.h) < 100) return null; // unreadable header size is verified when the file is decoded; oversize originals are scaled down
  return { url, p };
}
/* File names that say the picture was generated by an AI tool are not treated as genuine photos when choosing a replacement or an extra view.
 * A main image that already shipped in the feed is left alone (it is the owner's listing photo). */
const AI = /gemini_generated|chatgpt|midjourney|dall-?e|ai[_-]generated/i;
const safe = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_');

const items = [], rejected = [], held = [], seen = new Set(); let total = 0;
const stats = { keptMain: 0, replacedMain: 0, rehostedMain: 0, withExtras: 0, extraLinks: 0, byPrev: {}, broadCategory: 0, ruleCategory: 0 };
const rehostTodo = {}, categoryReview = [], replacements = [];
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.html')).sort()) {
  total++; const h = fs.readFileSync(path.join(dir, f), 'utf8'); let p = null, crumbs = [];
  for (const m of h.matchAll(LD)) { try { const j = JSON.parse(m[1]); for (const n of (Array.isArray(j) ? j : j['@graph'] || [j])) { if (n['@type'] === 'Product') p = n; if (n['@type'] === 'BreadcrumbList') crumbs = (n.itemListElement || []).map(x => x.name || (x.item && x.item.name)).filter(Boolean); } } catch (e) {} }
  const why = []; if (!p) { rejected.push({ page: f, reasons: ['no Product data on the page'] }); continue; }
  const o = Array.isArray(p.offers) ? p.offers[0] : (p.offers || {});
  const id = String(p.sku || '').trim(), title = text(p.name), desc = text(p.description) || title;
  const rawImgs = [].concat(p.image || []).filter(x => typeof x === 'string');
  const price = Number(o.price), link = `${SITE}/p/${f}`;
  if (!id) why.push('missing id (sku)'); else if (seen.has(id)) why.push('duplicate id ' + id);
  if (!title) why.push('missing title'); if (HOLD_LONG_TITLES && ([...title].length > 150 || /(?:\.{3}|…)\s*$/.test(title))) why.push('title requires review; never drop variant attributes by truncation'); if (!(price > 0)) why.push('missing or zero price'); if (o.priceCurrency !== 'PKR') why.push('currency is not PKR');
  const gallery = galleryOf(path.join(dir, f), id);
  const origMain = rawImgs[0] && /^https:\/\//.test(rawImgs[0]) ? rawImgs[0] : null;
  if (!rawImgs.some(u => /^https?:\/\//.test(u)) || (!origMain && !gallery.length)) why.push('no product image (a Merchant Center requirement)'); // the page itself must show a photo; supplier exports only supply alternatives
  if (why.length) { rejected.push({ page: f, id, reasons: why }); continue; }

  if (policyHolds[id]) { held.push({ id, page: f, reason: policyHolds[id] }); continue; }
  /* ---- main image ---- */
  let main = null, how = 'kept', prev = '';
  if (origMain && currentMainOk(origMain)) { main = norm(origMain); }
  else {
    prev = origMain ? (extOf(origMain) || 'no-extension') : 'none';
    for (const minSide of [500, 100]) { for (const u of gallery) { const j = judge(u, minSide); if (j && j.exactMime) { main = j.url; break; } } if (main) break; }
    if (main) how = 'replaced';
    else { const lm = rehosted[id]; if (lm && lm.main && fs.existsSync(path.join(rehostDir, lm.main))) { main = `${SITE}/feeds/images/${lm.main}`; how = 'rehosted'; } }
  }
  if (!main) {
    const conv = gallery.map(convertible).filter(Boolean).slice(0, 10);
    if (conv.length) { rehostTodo[id] = conv.map(c => c.url); held.push({ id, page: f, reason: 'waiting for re-encoded photo (' + prev + ' main; only .jfif/.avif/odd-format originals exist)', rehost: true }); }
    else held.push({ id, page: f, reason: 'no genuine photo available: main was ' + (prev || 'unusable') + ' and the product gallery has no other usable image' });
    continue;
  }
  /* ---- extra images (distinct, genuine, standard formats) ---- */
  const extras = []; const sigs = new Set(); const mj = judge(main, 1); if (mj) sigs.add(mj.sig);
  for (const u of gallery) {
    if (extras.length >= 10) break; const j = judge(u, 250); if (!j || j.url === main || !j.exactMime || sigs.has(j.sig)) continue;
    sigs.add(j.sig); extras.push(j.url);
  }
  if (how === 'rehosted') { const lm = rehosted[id]; for (const n of (lm.extras || [])) { if (extras.length >= 10) break; if (fs.existsSync(path.join(rehostDir, n))) extras.push(`${SITE}/feeds/images/${n}`); } }
  /* ---- category ---- */
  const top = (crumbs.length > 1 ? crumbs[1] : '') || '';
  const ov = overrides[id];
  if (ov && ov.hold) { held.push({ id, page: f, reason: ov.hold }); continue; }
  const cat = typeof ov === 'string' && tax.byPath.get(ov) ? { id: tax.byPath.get(ov), path: ov, confidence: 'reviewed' } : classify(title, top, tax);
  if (!cat) { held.push({ id, page: f, reason: 'google_product_category cannot be decided from the title and store category (needs review)' }); continue; }
  if (cat.confidence === 'broad') { stats.broadCategory++; categoryReview.push({ id, title: title.slice(0, 120), storeCategory: top, assigned: cat.path, categoryId: cat.id }); } else stats.ruleCategory++;

  const type = text(p.category) || crumbs.slice(1, -1).join(' > ');
  seen.add(id);
  const avail = /InStock/.test(o.availability || '') ? 'in stock' : /PreOrder/.test(o.availability || '') ? 'preorder' : 'out of stock';
  if (how === 'kept') stats.keptMain++; else { stats.replacedMain++; if (how === 'rehosted') stats.rehostedMain++; stats.byPrev[prev] = (stats.byPrev[prev] || 0) + 1; replacements.push({ id, was: origMain || null, now: main, how }); }
  if (extras.length) { stats.withExtras++; stats.extraLinks += extras.length; }
  items.push(`<item><g:id>${esc(id)}</g:id><g:title>${esc(cut(title, 150))}</g:title><g:description>${esc(cut(desc, 5000))}</g:description><g:link>${esc(link)}</g:link><g:image_link>${esc(main)}</g:image_link>${extras.map(u => `<g:additional_image_link>${esc(u)}</g:additional_image_link>`).join('')}<g:availability>${avail}</g:availability><g:price>${price.toFixed(2)} PKR</g:price><g:condition>new</g:condition>${type ? `<g:product_type>${esc(type)}</g:product_type>` : ''}<g:google_product_category>${cat.id}</g:google_product_category><g:identifier_exists>no</g:identifier_exists><g:shipping><g:country>PK</g:country><g:service>Standard</g:service><g:price>${price >= 5000 ? '0.00' : '250.00'} PKR</g:price></g:shipping></item>`);
}

/* ---- validate the whole output before it replaces the live file ---- */
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Sasta Milaga</title><link>${SITE}/</link><description>Sasta Milaga Local products, prices in PKR, cash on delivery in Pakistan</description>\n${items.join('\n')}\n</channel></rss>\n`;
const problems = []; const ids = new Set();
for (const it of items) {
  const g = n => (it.match(new RegExp('<g:' + n + '>([^<]*)</g:' + n + '>')) || [])[1] || '';
  const id = g('id'); if (!id || ids.has(id)) problems.push('duplicate or missing id ' + id); ids.add(id);
  const img = g('image_link').replace(/&amp;/g, '&');
  if (!/^https:\/\//.test(img) || !OK_EXT.test(new URL(img).pathname)) problems.push('bad main image ' + id + ' ' + img);
  if (/\.(mp4|jfif|avif)(\?|$)/i.test(img) || (img.match(/https?:\/\//g) || []).length > 1) problems.push('forbidden main image ' + id);
  if (!/^\d+\.\d\d PKR$/.test(g('price'))) problems.push('bad price ' + id);
  if (!tax.byId.has(Number(g('google_product_category')))) problems.push('bad category ' + id);
  const adds = [...it.matchAll(/<g:additional_image_link>([^<]*)</g)].map(m => m[1]);
  if (adds.length > 10 || new Set(adds).size !== adds.length || adds.some(a => a === g('image_link') || /\.(mp4|jfif|avif)(\?|$)/i.test(a))) problems.push('bad additional images ' + id);
}
if (problems.length) { console.error('Feed NOT written, last good feed kept. Problems:', problems.slice(0, 20)); process.exit(1); }
if (items.length < 10000) { console.error('Feed NOT written: only ' + items.length + ' items, last good feed kept.'); process.exit(1); }

fs.mkdirSync(path.join(ROOT, 'feeds'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'artifacts'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'feeds/google-merchant.xml.tmp'), xml); fs.renameSync(path.join(ROOT, 'feeds/google-merchant.xml.tmp'), path.join(ROOT, 'feeds/google-merchant.xml'));
const reasons = {}; rejected.forEach(r => r.reasons.forEach(x => { reasons[x] = (reasons[x] || 0) + 1; }));
const heldReasons = {}; held.forEach(r => { const k = r.reason.replace(/\(.*$/, '').trim(); heldReasons[k] = (heldReasons[k] || 0) + 1; });
fs.writeFileSync(path.join(ROOT, 'feeds/merchant-report.json'), JSON.stringify({ productPages: total, inFeed: items.length, excluded: rejected.length + held.length, excludedByReason: { ...reasons, ...heldReasons }, images: stats, categories: { fromTitleRule: stats.ruleCategory, broadAncestorNeedsReview: stats.broadCategory }, notIncluded: 'brand, gtin, mpn, ratings and reviews are not in the catalogue and are not invented', heldFromFeed: held, excludedProducts: rejected.slice(0, 2000) }, null, 1));
fs.writeFileSync(path.join(ROOT, 'artifacts/merchant-image-replacements.json'), JSON.stringify(replacements, null, 1));
fs.writeFileSync(path.join(ROOT, 'artifacts/merchant-category-review.json'), JSON.stringify(categoryReview, null, 1));
fs.writeFileSync(path.join(ROOT, 'artifacts/merchant-rehost-todo.json'), JSON.stringify(rehostTodo, null, 1));
console.log(`product pages ${total} | in feed ${items.length} | rejected ${rejected.length} | held ${held.length}`, reasons, heldReasons, stats);
