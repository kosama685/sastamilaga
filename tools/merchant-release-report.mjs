#!/usr/bin/env node
/* Writes the reviewable release evidence next to the feed: the 65 appendix ids, every hold, image replacements, category review.
 *   node tools/merchant-release-report.mjs <appendix-ids.txt> */
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const OUT = path.join(ROOT, 'docs/merchant-release-2026-12-10'); fs.mkdirSync(OUT, { recursive: true });
const xml = fs.readFileSync(path.join(ROOT, 'feeds/google-merchant.xml'), 'utf8'); const rep = JSON.parse(fs.readFileSync(path.join(ROOT, 'feeds/merchant-report.json'), 'utf8'));
const un = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const feed = new Map(); for (const r of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) { const g = n => un((r[1].match(new RegExp('<g:' + n + '>([^<]*)</g:' + n + '>')) || [])[1] || ''); feed.set(g('id'), { main: g('image_link'), extras: [...r[1].matchAll(/<g:additional_image_link>([^<]*)</g)].length, cat: g('google_product_category') }); }
const held = new Map(rep.heldFromFeed.map(h => [h.id, h.reason]));
const ids = fs.readFileSync(process.argv[2], 'utf8').trim().split(/\s+/);
const csv = v => '"' + String(v).replace(/"/g, '""') + '"';
const rows = [['id', 'status', 'main_image_or_hold_reason', 'additional_images', 'google_product_category']];
for (const id of ids) { const f = feed.get(id); rows.push(f ? [id, 'in feed', f.main, f.extras, f.cat] : [id, 'held', held.get(id) || 'not on a product page / excluded', '', '']); }
fs.writeFileSync(path.join(OUT, 'appendix-65-ids.csv'), rows.map(r => r.map(csv).join(',')).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'held-from-feed.csv'), [['id', 'reason'], ...rep.heldFromFeed.map(h => [h.id, h.reason])].map(r => r.map(csv).join(',')).join('\n') + '\n');
for (const [src, dst] of [['artifacts/merchant-image-replacements.json', 'image-replacements.json'], ['artifacts/merchant-category-review.json', 'category-broad-review.json'], ['artifacts/merchant-policy-review.json', 'policy-review.json']]) if (fs.existsSync(path.join(ROOT, src))) fs.copyFileSync(path.join(ROOT, src), path.join(OUT, dst));
const inFeed = ids.filter(i => feed.has(i)).length; console.log({ appendix: ids.length, inFeed, held: ids.length - inFeed });
