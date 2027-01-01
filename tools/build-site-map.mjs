#!/usr/bin/env node
/** Writes the list on /sitemap/ from the published XML sitemaps, so every indexable page is at most three clicks from home.
 *  Products are reached through the category pages listed here.   node tools/build-site-map.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {decode} from './build-llms.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = 'https://sastamilaga.com', PAGE = 'sitemap/index.html';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fileOf = p => decodeURIComponent(p.slice(1)) + (p.endsWith('/') ? 'index.html' : '');
const MAPS = ['sitemap-pages.xml', 'sitemap-categories.xml', 'sitemap-blog.xml', 'sitemap-landing.xml', 'sitemap-campaigns.xml', 'sitemap-visa.xml', 'travel/sitemap.xml', 'sitemap-livetv.xml'];
const paths = new Set(MAPS.filter(f => fs.existsSync(path.join(ROOT, f))).flatMap(f => [...read(f).matchAll(/<loc>\s*https:\/\/sastamilaga\.com(\/[^<\s]*)/g)].map(m => m[1])));
for (const f of fs.readdirSync(path.join(ROOT, 'c'))) if (f.endsWith('.html')) paths.add('/c/' + f);

const info = p => {
  const html = read(fileOf(p));
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) return null;
  const raw = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || p;
  return {p, name: decode(raw.replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s*\|\s*Sasta Milaga$/, '').replace(/\s+/g, ' ').trim(), lang: (html.match(/<html[^>]+lang="([^"]+)"/i) || [])[1] || 'en'};
};
const page = p => +((p.match(/-(\d+)\.html$/) || p.match(/\/page[-/](\d+)(?:\.html|\/)$/) || [])[1] || 0);
const GROUPS = [
  ['Shop by category', p => p.startsWith('/c/') && !p.startsWith('/c/global/')],
  ['Countries, offers and special days', p => /^\/(shipping-to|pakistan|christmas|new-year|ur\/pakistan)\//.test(p)],
  ['Visa guides', p => p.startsWith('/visa/')],
  ['Travel', p => p.startsWith('/travel/')],
  ['Blog and buying guides', p => p.startsWith('/b/')],
  ['Live TV', p => p.startsWith('/live-tv/')],
  ['Shop sections, help and policies', p => p !== '/' && p !== '/sitemap/'],
];
const a = (x, label = x.name, aria = '') => `<a href="${x.p}"${x.lang.startsWith('en') ? '' : ` hreflang="${x.lang}" lang="${x.lang}"`}${aria}>${esc(label)}</a>`;
const taken = new Set();
const section = ([title, test]) => {
  const mine = [...paths].filter(p => !taken.has(p) && test(p) && fs.existsSync(path.join(ROOT, fileOf(p))));
  mine.forEach(p => taken.add(p));
  const items = mine.map(info).filter(Boolean).sort((x, y) => x.name.localeCompare(y.name, 'en') || x.p.localeCompare(y.p));
  const bases = new Map(), pages = new Map();
  const baseOf = p => p.startsWith('/c/') ? p.replace(/-\d+\.html$/, '.html') : p.replace(/page[-/]\d+(\.html|\/)$/, '');
  for (const x of items) { const b = baseOf(x.p); if (page(x.p) && b !== x.p && paths.has(b)) (pages.get(b) || pages.set(b, []).get(b)).push(x); else bases.set(x.p, x); }
  const row = x => `<li>${a(x)}${(pages.get(x.p) || []).sort((m, n) => page(m.p) - page(n.p)).map(n => ' ' + a(n, String(page(n.p)), ` aria-label="${esc(x.name)}, page ${page(n.p)}"`)).join('')}</li>`;
  const global = title === 'Shop by category' ? '<li><a href="/c/global/index.html">All global product categories</a></li>' : '';
  return `<section><h2>${title}</h2><ul class="sm-site-map__list">${global}${[...bases.values()].map(row).join('')}</ul></section>`;
};
const list = `<!-- site-map:start --><div class="sm-site-map"><style>.sm-site-map__list{columns:16rem;column-gap:2rem;padding:0;list-style:none}.sm-site-map__list li{break-inside:avoid;padding:.35rem 0}.sm-site-map__list a+a{display:inline-block;min-width:1.5rem;text-align:center}</style>${GROUPS.map(section).join('')}</div><!-- site-map:end -->`;
const old = read(PAGE), bare = old.replace(/<!-- site-map:start -->[\s\S]*?<!-- site-map:end -->/, '');
const next = bare.replace(/(All sections, categories and pages of Sasta Milaga\.<\/p><\/header>)/, (m) => m + list);
if (next === bare) throw new Error('site map heading not found');
if (process.argv.includes('--check')) { if (next !== old) { console.error('sitemap/index.html is out of date; run node tools/build-site-map.mjs'); process.exit(1); } } else if (next !== old) fs.writeFileSync(path.join(ROOT, PAGE), next);
console.log(JSON.stringify({listed: taken.size, links: (list.match(/<a /g) || []).length, changed: next !== old}));
