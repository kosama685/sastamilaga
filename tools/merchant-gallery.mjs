/* The photo list of one product, taken only from that product's own data:
 *   1. the Product JSON-LD image list on its landing page (p/<slug>.html);
 *   2. the catalogue row of the same SKU (products.csv);
 *   3. the supplier export rows (WooCommerce / Shopify exports in products-csv/) that contain one of the product's own photo URLs,
 *      i.e. the other photos of that same supplier listing.
 * Photos of other products are never added. Videos and site placeholders are dropped by the callers. */
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const LD = /<script type="application\/ld\+json">(.*?)<\/script>/gs;
const IMG_EXT = /\.(jpe?g|png|webp|gif|avif|jfif|bmp|mp4|webm|mov|svg)$/i;

export function parseCsv(file) {
  const s = fs.readFileSync(file, 'utf8').replace(/^﻿/, ''); const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift(); return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}
const splitList = s => String(s || '').split(/,\s*(?=https?:\/\/)/).map(x => x.trim()).filter(Boolean);

let supplement = null;
function loadSupplement() {
  if (supplement) return supplement;
  const bySku = new Map(), siblings = new Map();
  /* A photo URL shared by two unrelated listings would pull in the other product's photos. Lists that contain the same URL are only merged when one
   * is contained in the other (same listing seen in several exports); otherwise the URL is marked ambiguous and contributes no siblings. */
  const link = list => {
    const set = new Set(list);
    for (const u of list) {
      const k = u.toLowerCase(); const cur = siblings.get(k);
      if (!cur) { siblings.set(k, { urls: [...list] }); continue; }
      if (cur.ambiguous) continue;
      const have = new Set(cur.urls); const nested = [...set].every(x => have.has(x)) || cur.urls.every(x => set.has(x));
      if (!nested) { cur.ambiguous = true; cur.urls = []; continue; }
      for (const v of list) if (!have.has(v)) cur.urls.push(v);
    }
  };
  const cat = path.join(ROOT, 'products.csv'); if (fs.existsSync(cat)) for (const r of parseCsv(cat)) { const l = splitList(r.Images); if (r.SKU) bySku.set(r.SKU, l); link(l); }
  const woo = path.join(ROOT, 'products-csv/woocom_products_export (1).csv'); if (fs.existsSync(woo)) for (const r of parseCsv(woo)) link(splitList(r.Images));
  const shp = path.join(ROOT, 'products-csv/shopify_products_export (1).csv'); if (fs.existsSync(shp)) {
    const byHandle = new Map(); for (const r of parseCsv(shp)) { if (!r['Image Src']) continue; const a = byHandle.get(r.Handle) || []; a.push([Number(r['Image Position'] || 99), r['Image Src']]); byHandle.set(r.Handle, a); }
    for (const a of byHandle.values()) link([...new Set(a.sort((x, y) => x[0] - y[0]).map(x => x[1]))]);
  }
  return (supplement = { bySku, siblings });
}

export function galleryOf(file, sku) {
  let raw = [];
  try { const h = fs.readFileSync(file, 'utf8'); for (const m of h.matchAll(LD)) { for (const n of (JSON.parse(m[1])['@graph'] || [])) if (n['@type'] === 'Product') raw = [].concat(n.image || []); } } catch { /* page missing */ }
  /* The supplier export joined image lists with ", " and some admin.yourmart.pk file names themselves contain a comma, so the page data holds
   * "<host>/<path>/NameStart" followed by a host-less "NameEnd.webp". The real asset is NameStart + "," + NameEnd.webp (checked against the CDN:
   * it answers 206 image/webp while the two halves alone answer 404). Re-join those pairs; drop site placeholders such as no-image.svg. */
  const out = [];
  for (const e of raw) {
    if (typeof e !== 'string' || !e) continue;
    if (!/^https?:\/\//i.test(e)) {
      if (/no-image|placeholder|\/assets\/brand\//i.test(e)) continue;
      const last = out[out.length - 1];
      if (last && /^https?:\/\//i.test(last) && !IMG_EXT.test(last.split('?')[0])) out[out.length - 1] = last + ',' + e;
      continue;
    }
    if (/\/assets\/brand\/|no-image/i.test(e)) continue;
    out.push(e);
  }
  const seeds = [...out, ...(sku ? (loadSupplement().bySku.get(sku) || []) : [])].filter(u => /^https:\/\//i.test(u) && !/\/assets\/brand\/|no-image/i.test(u));
  const sup = loadSupplement(); const all = [...seeds];
  for (const u of seeds) { const e = sup.siblings.get(u.toLowerCase()); if (e && !e.ambiguous) for (const v of e.urls) all.push(v); }
  return [...new Set(all.filter(u => !/^https?:\/\/[^/]+\/uploads\/https?:\/\//.test(u)).map(u => { try { return new URL(u).href; } catch { return u; } }))];
}
