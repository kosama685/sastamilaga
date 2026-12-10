#!/usr/bin/env node
/* Probes every product image URL used by the Merchant feed (HTTP status, real MIME, real format from magic bytes, pixel size, byte size).
 *   node tools/merchant-image-probe.mjs <cache.json> [concurrency]
 * Reads only the first 128 KB of each image (Range request). Resumable: finished URLs stay in the cache file. */
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const CACHE = process.argv[2] || path.join(ROOT, 'artifacts/merchant-image-probe.json');
const CONC = Number(process.argv[3] || 40);
const LD = /<script type="application\/ld\+json">(.*?)<\/script>/gs;
import { galleryOf } from './merchant-gallery.mjs';
export { galleryOf };

export function sniff(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return 'png';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (b.length > 6 && b.toString('ascii', 0, 3) === 'GIF') return 'gif';
  if (b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp') return /avif|avis/.test(b.toString('ascii', 8, 16)) ? 'avif' : 'mp4';
  return 'unknown';
}

export function dims(b, kind) {
  try {
    if (kind === 'png') return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (kind === 'gif') return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (kind === 'jpeg') {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
        const len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        i += 2 + len;
      }
    }
    if (kind === 'webp') {
      const t = b.toString('ascii', 12, 16);
      if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
      if (t === 'VP8X') return [(b.readUIntLE(24, 3)) + 1, (b.readUIntLE(27, 3)) + 1];
    }
  } catch { /* fallthrough */ }
  return null;
}

async function probe(url) {
  const out = { url, at: new Date().toISOString() };
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') { out.error = 'not_https'; return out; }
    if ((url.match(/https?:\/\//g) || []).length > 1) { out.error = 'doubled_url'; return out; }
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 30000);
    const r = await fetch(url, { headers: { Range: 'bytes=0-131071', 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot-Image/1.0)' }, signal: ctl.signal, redirect: 'follow' });
    out.status = r.status; out.mime = (r.headers.get('content-type') || '').split(';')[0].trim();
    const cr = r.headers.get('content-range'); out.bytes = cr ? Number(cr.split('/')[1]) : Number(r.headers.get('content-length') || 0);
    if (r.status === 200 || r.status === 206) {
      const buf = Buffer.from(await r.arrayBuffer()).subarray(0, 131072); clearTimeout(to);
      out.kind = sniff(buf); const d = dims(buf, out.kind); if (d) { out.w = d[0]; out.h = d[1]; }
    } else { clearTimeout(to); }
  } catch (e) { out.error = String(e && e.cause && e.cause.code || e.message || e).slice(0, 80); }
  return out;
}

if (import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const urls = new Set(); const pdir = path.join(ROOT, 'p');
  for (const f of fs.readdirSync(pdir).filter(x => x.endsWith('.html')).sort()) {
    let sku = '', first = null;
    try { const h = fs.readFileSync(path.join(pdir, f), 'utf8'); for (const m of h.matchAll(LD)) { for (const n of (JSON.parse(m[1])['@graph'] || [])) if (n['@type'] === 'Product') { sku = String(n.sku || '').trim(); first = [].concat(n.image || [])[0]; } } } catch { /* unreadable page */ }
    if (!sku) continue;
    for (const u of galleryOf(path.join(pdir, f), sku)) urls.add(u);
    if (typeof first === 'string' && /^https:\/\//.test(first)) urls.add(first);
  }
  let cache = {}; if (fs.existsSync(CACHE)) cache = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
  const todo = [...urls].filter(u => !cache[u] || (cache[u].error && !cache[u].retried));
  console.log('unique urls', urls.size, 'to probe', todo.length);
  let i = 0, done = 0; const save = () => fs.writeFileSync(CACHE, JSON.stringify(cache));
  async function worker() { while (i < todo.length) { const u = todo[i++]; const old = cache[u]; const r = await probe(u); if (old && old.error) r.retried = true; cache[u] = r; if (++done % 500 === 0) { save(); console.log(done + '/' + todo.length); } } }
  await Promise.all(Array.from({ length: CONC }, worker)); save();
  const s = {}; for (const u of urls) { const c = cache[u]; const k = c.error ? 'err:' + c.error : c.status + ':' + (c.kind || '-'); s[k] = (s[k] || 0) + 1; }
  console.log('summary', s);
}
