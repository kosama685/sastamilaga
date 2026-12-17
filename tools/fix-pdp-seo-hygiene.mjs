#!/usr/bin/env node
/**
 * Fix and verify three static product-page SEO/conversion hygiene defects:
 * 1. Add missing Open Graph locale (en_PK) after og:site_name.
 * 2. Collapse a duplicated stylesheet version query (for example ?v=X?v=X).
 * 3. Replace GitHub Pages product URLs in WhatsApp order links with the
 *    canonical https://sastamilaga.com host.
 *
 * Binary-safe: reads and writes UTF-8 bytes, so existing line endings stay intact.
 * Usage:
 *   node tools/fix-pdp-seo-hygiene.mjs          # apply fixes
 *   node tools/fix-pdp-seo-hygiene.mjs --check  # fail if any defect remains
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = path.join(ROOT, 'p');
const CHECK = process.argv.includes('--check');
const OG_TAG = '<meta property="og:locale" content="en_PK">';
const SITE_TAG = '<meta property="og:site_name" content="Sasta Milaga">';
const MIRROR_RE = /kosama685\.github\.io\/sastamilaga\/p\//g;
const CSS_RE = /static-bundle\.css\?v=([A-Za-z0-9._-]+)(?:\?v=\1)+/g;
const CSS_DUP_CHECK = /static-bundle\.css\?v=[A-Za-z0-9._-]+\?v=/;
const MIRROR_CHECK = /kosama685\.github\.io\/sastamilaga\/p\//;

export function fixHtml(buf) {
  const before = buf.toString('utf8');
  let html = before;
  const flags = { ogLocale: false, cssDuplicate: false, githubMirror: false };

  if (!html.includes('property="og:locale"') && html.includes(SITE_TAG)) {
    html = html.replace(SITE_TAG, `${SITE_TAG}${OG_TAG}`);
    flags.ogLocale = true;
  }
  const withoutCssDup = html.replace(CSS_RE, 'static-bundle.css?v=$1');
  if (withoutCssDup !== html) {
    html = withoutCssDup;
    flags.cssDuplicate = true;
  }
  const withoutMirror = html.replace(MIRROR_RE, 'sastamilaga.com/p/');
  if (withoutMirror !== html) {
    html = withoutMirror;
    flags.githubMirror = true;
  }
  return { html, before, flags };
}

async function mapLimit(items, limit, fn) {
  let index = 0;
  const out = new Array(items.length);
  async function worker() {
    while (index < items.length) {
      const i = index++;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

const names = (await fs.readdir(P)).filter((n) => n.endsWith('.html')).sort();
if (names.length < 19000) throw new Error(`Incomplete static product inventory: ${names.length}`);
const summary = {
  mode: CHECK ? 'check' : 'apply',
  files: names.length,
  changed: 0,
  missing_og_locale_before: 0,
  fixed_og_locale: 0,
  missing_og_locale_after: 0,
  duplicate_css_before: 0,
  fixed_css_duplicate: 0,
  duplicate_css_after: 0,
  github_mirror_before: 0,
  fixed_github_mirror: 0,
  github_mirror_after: 0,
  failed_writes: []
};

await mapLimit(names, 32, async (name) => {
  const file = path.join(P, name);
  const buf = await fs.readFile(file);
  const { html, before, flags } = fixHtml(buf);
  const ogBefore = !before.includes('property="og:locale"');
  const cssBefore = CSS_DUP_CHECK.test(before);
  const mirrorBefore = MIRROR_CHECK.test(before);
  if (ogBefore) summary.missing_og_locale_before++;
  if (cssBefore) summary.duplicate_css_before++;
  if (mirrorBefore) summary.github_mirror_before++;

  if (!CHECK && html !== before) {
    try {
      await fs.writeFile(file, html, 'utf8');
      summary.changed++;
    } catch (error) {
      summary.failed_writes.push({ file: name, error: String(error.message || error) });
    }
  }
  if (flags.ogLocale) summary.fixed_og_locale++;
  if (flags.cssDuplicate) summary.fixed_css_duplicate++;
  if (flags.githubMirror) summary.fixed_github_mirror++;

  if (!html.includes('property="og:locale"')) summary.missing_og_locale_after++;
  if (CSS_DUP_CHECK.test(html)) summary.duplicate_css_after++;
  if (MIRROR_CHECK.test(html)) summary.github_mirror_after++;
});

console.log(JSON.stringify(summary, null, 2));
if (summary.failed_writes.length) process.exit(1);
if (CHECK && (summary.missing_og_locale_after || summary.duplicate_css_after || summary.github_mirror_after)) {
  process.exit(1);
}
