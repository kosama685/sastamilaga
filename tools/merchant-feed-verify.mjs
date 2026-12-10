#!/usr/bin/env node
/* Item-by-item check of a finished Merchant feed against the image probe (or live HTTP for re-hosted files).
 *   node tools/merchant-feed-verify.mjs <feed.xml> <probe.json> [--live]
 * --live additionally fetches every /feeds/images/ file from https://sastamilaga.com and decodes its header. */
import fs from 'node:fs'; import path from 'node:path';
import { sniff, dims } from './merchant-image-probe.mjs';
import { loadTaxonomy } from './merchant-categories.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const [feedFile, probeFile] = process.argv.slice(2); const LIVE = process.argv.includes('--live');
const xml = fs.readFileSync(feedFile, 'utf8'); const probe = JSON.parse(fs.readFileSync(probeFile, 'utf8'));
const tax = loadTaxonomy(path.join(ROOT, 'data/google-product-taxonomy.en-US.txt'));
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => m[1]);
const un = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const c = { items: items.length, uniqueIds: 0, pkrPrice: 0, validCategory: 0, withExtras: 0, extraLinks: 0, mainOk: 0, mp4: 0, jfif: 0, avif: 0, malformed: 0, notHttps: 0, badStatus: 0, wrongKindOrExt: 0, mimeMismatch: 0, under100: 0, over64MP: 0, over16MB: 0, dimsUnreadable: 0, rehostedMain: 0, extraMp4: 0, extraDupOfMain: 0, extraTooMany: 0, extraBadStatus: 0, originalLinkOk: 0 };
const ids = new Set(); const bad = []; const live = [];
const probeOf = u => probe[(() => { try { return new URL(u).href; } catch { return u; } })()];
for (const it of items) {
  const g = n => un((it.match(new RegExp('<g:' + n + '>([^<]*)</g:' + n + '>')) || [])[1] || '');
  const id = g('id'); if (!ids.has(id)) { ids.add(id); c.uniqueIds++; }
  if (/^\d+\.\d\d PKR$/.test(g('price')) && parseFloat(g('price')) > 0) c.pkrPrice++;
  if (tax.byId.has(Number(g('google_product_category')))) c.validCategory++;
  if (/^https:\/\/sastamilaga\.com\/p\/[a-z0-9-]+\.html$/.test(g('link'))) c.originalLinkOk++;
  const img = g('image_link'); let u; try { u = new URL(img); } catch { c.malformed++; bad.push(['malformed', id, img]); continue; }
  if (u.protocol !== 'https:') c.notHttps++;
  if ((img.match(/https?:\/\//g) || []).length > 1) { c.malformed++; bad.push(['doubled', id, img]); }
  const ext = (u.pathname.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
  if (ext === 'mp4') c.mp4++; if (ext === 'jfif') c.jfif++; if (ext === 'avif') c.avif++; if (!ext) { c.malformed++; bad.push(['no-ext', id, img]); }
  if (u.host === 'sastamilaga.com') { c.rehostedMain++; live.push([id, img]); }
  else {
    const p = probeOf(img);
    if (!p || p.error || !(p.status === 200 || p.status === 206)) { c.badStatus++; bad.push(['status', id, img]); continue; }
    if (!['jpeg', 'png', 'webp', 'gif'].includes(p.kind) || !/^(jpe?g|png|webp|gif)$/.test(ext)) { c.wrongKindOrExt++; bad.push(['kind', id, img + ' ' + p.kind]); }
    const mimeKind = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' }[p.kind]; if (p.mime !== mimeKind) c.mimeMismatch++;
    if (!p.w) c.dimsUnreadable++; else { if (Math.min(p.w, p.h) < 100) c.under100++; if (p.w * p.h > 64e6) c.over64MP++; }
    if (p.bytes > 16e6) c.over16MB++;
    if (['jpeg', 'png', 'webp', 'gif'].includes(p.kind) && /^(jpe?g|png|webp|gif)$/.test(ext)) c.mainOk++;
  }
  const adds = [...it.matchAll(/<g:additional_image_link>([^<]*)</g)].map(m => un(m[1]));
  if (adds.length) { c.withExtras++; c.extraLinks += adds.length; } if (adds.length > 10) c.extraTooMany++;
  for (const a of adds) {
    if (a === img) c.extraDupOfMain++; if (/\.mp4(\?|$)/i.test(a)) c.extraMp4++;
    if (new URL(a).host === 'sastamilaga.com') { live.push([id, a]); continue; }
    const p = probeOf(a); if (!p || p.error || !(p.status === 200 || p.status === 206) || !['jpeg', 'png', 'webp'].includes(p.kind)) { c.extraBadStatus++; bad.push(['extra', id, a]); }
  }
}
if (LIVE) {
  let ok = 0, fail = 0; const failures = []; let i = 0;
  async function w() {
    while (i < live.length) {
      const [id, u] = live[i++];
      try {
        const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot-Image/1.0)' } }); const b = Buffer.from(await r.arrayBuffer()); const k = sniff(b); const d = dims(b, k);
        if (r.status === 200 && /^image\/(jpeg|png|webp)$/.test((r.headers.get('content-type') || '').split(';')[0]) && ['jpeg', 'png', 'webp'].includes(k) && d && Math.min(...d) >= 100) ok++; else { fail++; failures.push([id, u, r.status, r.headers.get('content-type'), k]); }
      } catch (e) { fail++; failures.push([id, u, String(e.message)]); }
    }
  }
  await Promise.all(Array.from({ length: 12 }, w)); c.liveRehostedFetched = { ok, fail, failures: failures.slice(0, 10) };
}
console.log(JSON.stringify(c, null, 1)); console.log('problems', bad.length, bad.slice(0, 25));
process.exit(bad.length || c.uniqueIds !== c.items ? 1 : 0);
