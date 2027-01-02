#!/usr/bin/env node
/**
 * Product counts in the footer category list, taken from the catalogue that the category pages are built from
 * (assets/data/products-lite.js). Links without a catalogue category, such as searches, get no count.
 * Updates the shared footer and every page with a built-in copy. Run it after the catalogue changes.
 *
 *   node tools/build-footer-counts.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['p', 'c', 'live-tv', 'assets', 'data', 'tools', 'docs', 'reports', 'workers', 'edge', 'node_modules']);
const slugOf = name => name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function catalogueCounts(source) {
  const sandbox = {window: {}};
  vm.runInNewContext(source, sandbox);
  const counts = {};
  for (const {m} of sandbox.window.SASTA_PRODUCTS) { const slug = slugOf(m || ''); counts[slug] = (counts[slug] || 0) + 1; }
  return counts;
}

/** Works on HTML and on HTML inside JSON, where quotes are escaped. */
export function setCounts(text, counts) {
  return text.replace(/<ul class=\\?"smf-storefront-categories\\?">[\s\S]*?<\/ul>/g, list =>
    list.replace(/(<li><a href=(\\?")([^"\\]*)\\?"[^>]*>[^<]*<\/a>)[\s\S]*?<\/li>/g, (_, link, quote, href) => {
      const count = counts[(href.match(/(?:^|\/)c\/([a-z0-9-]+)\.html$/) || [])[1]];
      return link + (count ? ` <span class=${quote}smf-category-count${quote}>${count.toLocaleString('en-US')}</span>` : '') + '</li>';
    }));
}

function pages(dir = '', depth = 0) {
  return fs.readdirSync(path.join(ROOT, dir), {withFileTypes: true}).flatMap(e => {
    const rel = dir + e.name;
    if (e.isDirectory()) return depth < 4 && !e.name.startsWith('.') && !(depth === 0 && SKIP.has(e.name)) ? pages(rel + '/', depth + 1) : [];
    return e.name.endsWith('.html') ? [rel] : [];
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const counts = catalogueCounts(fs.readFileSync(path.join(ROOT, 'assets/data/products-lite.js'), 'utf8'));
  const stale = [];
  for (const rel of ['partials/chrome.json', 'partials/chrome-runtime.json', 'live-tv/index.html', ...pages()]) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) continue; // left out of a partial checkout
    const old = fs.readFileSync(file, 'utf8'), next = setCounts(old, counts);
    if (next === old) continue;
    stale.push(rel);
    if (!process.argv.includes('--check')) fs.writeFileSync(file, next);
  }
  console.log(`${stale.length} file(s) ${process.argv.includes('--check') ? 'out of date' : 'updated'}`);
  if (process.argv.includes('--check') && stale.length) { console.error('Run node tools/build-footer-counts.mjs\n' + stale.slice(0, 10).join('\n')); process.exit(1); }
}
