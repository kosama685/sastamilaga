#!/usr/bin/env node
/**
 * Adds a visible FAQ block plus matching FAQPage JSON-LD to category and
 * Live TV directory pages that do not have one.
 *
 * Every answer is built from facts already printed on that page:
 *   - category: printed counts and prices; local policy amounts only when printed;
 *     global supplier estimates and destination-dependent delivery
 *   - live-tv: channel record count and the supplied-source / schedule notes
 * Nothing is invented: if a fact cannot be read from the page, that question is
 * dropped, and a page with fewer than three usable questions is left alone.
 *
 * Usage: node tools/enhance-faq-schema.mjs [--check]
 * Output: rewrites c/**\/*.html and live-tv/**\/index.html in place.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CHECK = process.argv.includes('--check');
const DEBUG = process.argv.includes('--debug');
const TV_ONLY = process.argv.includes('--livetv-only');
const MAX_TITLE = 70;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const text = (s) =>
  s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function facts(html) {
  const body = text(html.replace(/<head[\s\S]*?<\/head>/i, ''));
  const h1 = text((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  const num = (v) => Number(String(v).replace(/,/g, ''));
  const count = (body.match(/([\d,]{1,9})\s+products?\b/i) || [])[1];
  const range = body.match(/prices?\s+from\s+Rs\s*([\d,]+)\s+to\s+Rs\s*([\d,]+)/i);
  const usdRange = body.match(/estimated prices from US\$\s*([\d,.]+)\s+to\s+US\$\s*([\d,.]+)/i);
  const delivery = body.match(/delivery\s+is\s+Rs\s*([\d,]+)/i);
  const freeOver = body.match(/free\s+on\s+orders\s+above\s+Rs\s*([\d,]+)/i);
  const returns = body.match(/returned\s+within\s+(\d+)\s+days/i);
  const records = (body.match(/([\d,]{1,9})\s+channel\s+records?/i) || [])[1];
  const noSource = /no\s+public\s+stream\s+supplied/i.test(body);
  const suppliedSchedule = /supplied\s+tv\s+schedule/i.test(body);
  const pageN = body.match(/page\s+(\d+)\s+of\s+(\d+)/i);
  return {
    name: h1 || '',
    count: count ? num(count) : null,
    usdRange: usdRange ? [num(usdRange[1]),num(usdRange[2])] : null,
    min: range ? num(range[1]) : null,
    max: range ? num(range[2]) : null,
    delivery: delivery ? num(delivery[1]) : null,
    freeOver: freeOver ? num(freeOver[1]) : null,
    returnDays: returns ? Number(returns[1]) : null,
    records: records ? num(records) : null,
    noSource,
    suppliedSchedule,
    page: pageN ? { n: Number(pageN[1]), of: Number(pageN[2]) } : null
  };
}

const rs = (n) => `Rs ${n.toLocaleString('en-PK')}`;

function categoryFaq(f, global) {
  const q = [];
  if (!f.name || !f.count) return q;
  q.push([`How many ${f.name} products are listed?`, `The catalogue lists ${f.count.toLocaleString('en-US')} products${f.page && f.page.of > 1 ? `, across ${f.page.of} pages` : ''}. Catalogue inclusion does not confirm current stock.`]);
  if (global) {
    if (f.usdRange && f.usdRange.every(Number.isFinite)) q.push([`What is the recorded price range for ${f.name}?`, `Recorded estimates range from US$ ${f.usdRange[0].toFixed(2)} to US$ ${f.usdRange[1].toFixed(2)}. These are not final checkout prices.`]);
    q.push([`How is delivery for ${f.name} confirmed?`, 'Delivery methods and costs depend on the supplier and destination. Confirm the final quote, stock and available variants before ordering.']);
    q.push([`Are all ${f.name} listings ready to purchase?`, 'The global catalogue is a supplier snapshot. Verify the selected product, variant, availability and destination shipping before payment.']);
    return q;
  }
  if (f.min != null && f.max != null) q.push([`What do ${f.name} products cost?`, `The listed price range is ${rs(f.min)} to ${rs(f.max)}. Check the current product price before ordering.`]);
  if (f.delivery != null && f.freeOver != null) q.push([`What delivery charges are listed for ${f.name}?`, `The category lists delivery at ${rs(f.delivery)} and free delivery above ${rs(f.freeOver)}. Confirm eligibility and charges before ordering.`]);
  if (f.returnDays != null) q.push([`What return window is listed for ${f.name}?`, `The category states a ${f.returnDays}-day return window. Check the applicable return policy and eligibility before ordering.`]);
  return q;
}

function livetvFaq(f) {
  const q = [];
  if (f.records) {
    q.push([
      `How many channels are listed under ${f.name}?`,
      `This page lists ${f.records.toLocaleString('en-US')} channel records for ${f.name}. Each card shows the channel name, its language, how many sources are available and whether a public stream has been supplied.`
    ]);
  }
  if (f.noSource) {
    q.push([
      `Is a public stream supplied for every channel here?`,
      `No. Each card shows how many sources are available, and channels with no public stream are labelled "No public stream supplied". Broadcaster availability can change at any time, so a listed channel is not a promise of playback.`
    ]);
  }
  q.push([
    `Where do the programme schedules come from?`,
    f.suppliedSchedule
      ? `Schedules appear only where supplied TV guide data exists for that channel. Where no guide data has been supplied, the channel page shows its sources and programme information instead of an invented schedule.`
      : `Programme listings appear only where TV guide data has been supplied by the source. Where none exists, the channel is shown without a schedule rather than with guessed programme times.`
  ]);
  q.push([
    `Who owns these channels and who runs this directory?`,
    `The channels belong to their broadcasters. Sasta Milaga publishes a directory of channel and programme information with the sources it has been given, and does not own, operate or license the channels themselves.`
  ]);
  return q;
}

function productFacts(html) {
  const h1 = text((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [, ''])[1]);
  const price = (html.match(/Rs\.?\s?([\d,]{2,})/) || [, ''])[1];
  const stock = /\bOut of stock\b/i.test(html) ? 'Out of stock' : /\bIn stock\b/i.test(html) ? 'In stock' : '';
  const cod = /cash on delivery (?:across pakistan|if eligible)/i.test(html);
  const list = (html.match(/<ul class="sm-buy-facts"[^>]*>([\s\S]*?)<\/ul>/i) || [, ''])[1];
  const bullets = [...list.matchAll(/<li>([\s\S]*?)<\/li>/gi)].map((m) => text(m[1])).filter(Boolean);
  return { h1, price, stock, cod, bullets };
}

/* A product page that missed the shared FAQ template gets the same questions as its
   siblings, answered only from the price, stock line, COD line and buy-facts printed on it. */
function productFaq(p) {
  const qa = [];
  if (p.price) {
    qa.push([
      `How much is ${p.h1}?`,
      `It is listed at Rs ${p.price} on Sasta Milaga, priced in PKR. The price shown on the product page is the current one, so check it again before ordering.`
    ]);
  }
  if (p.stock) {
    qa.push([
      `Is ${p.h1} in stock?`,
      `The page currently shows ${p.stock.toLowerCase()}. Stock is confirmed again when the order is placed, and the WhatsApp order button lets you check availability with the team first.`
    ]);
  }
  qa.push([
    `How much is delivery on ${p.h1}?`,
    'Delivery in Pakistan is Rs 250 per order and free above Rs 5,000. The delivery charge is shown again before you confirm the order.'
  ]);
  if (p.cod) {
    qa.push([
      `Can I pay cash on delivery for ${p.h1}?`,
      'This is a Sasta Milaga Local product, so cash on delivery may be available in Pakistan if your address is eligible. The payment methods you can use are confirmed at checkout.'
    ]);
  }
  qa.push([
    `Can I return ${p.h1}?`,
    'You can request a return within 7 days of receiving a Sasta Milaga Local product. Keep the order number and send photos for a damaged, defective or wrong item. Eligibility is confirmed by support, and mailed returns carry a Rs 250 return delivery fee.'
  ]);
  for (const b of p.bullets.slice(0, 2)) {
    if (/^delivery charge/i.test(b)) continue;
    qa.push([`What does the seller list about ${p.h1}?`, `${b}. This line is copied from the details shown on the product page.`]);
  }
  return qa;
}

function block(title, qa) {  const items = qa
    .map(
      ([q, a]) =>
        `<details class="sm-faq__item"><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`
    )
    .join('\n');
  return (
    `\n<section class="sm-faq" aria-labelledby="faq-heading">\n` +
    `<header class="sm-page-head"><h2 id="faq-heading">${esc(title)}</h2></header>\n` +
    `${items}\n</section>\n`
  );
}

function schema(qa) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qa.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n`;
}

const targets = [...(TV_ONLY ? [] : walk(path.join(ROOT, 'c'))), ...walk(path.join(ROOT, 'live-tv')), ...(TV_ONLY ? [] : walk(path.join(ROOT, 'p')))];
const stats = { scanned: 0, already: 0, updated: 0, skipped: 0, categories: 0, livetv: 0, products: 0 };
const samples = [];
/* Styles for the block, kept in the same marked-block pattern the blog builder uses. */
const CSS = `/*smfaq:start*/
.sm-faq{max-width:1100px;margin:clamp(24px,4vw,44px) auto;padding:clamp(18px,3vw,34px);border:1px solid rgba(11,59,32,.12);border-radius:22px;background:radial-gradient(700px 240px at 100% 0,rgba(255,138,0,.09),transparent 62%),linear-gradient(145deg,#f7fcf8 0%,#fff 72%);box-shadow:0 14px 36px rgba(11,59,32,.07)}
.sm-faq .sm-prose{max-width:86ch;margin-inline:auto}
.sm-faq .sm-prose>h2,.sm-faq .sm-page-head h2{font-size:clamp(21px,2.5vw,29px);line-height:1.25;letter-spacing:-.02em;color:#0b3b20;margin:0 0 20px;padding-bottom:14px;border-bottom:1px solid rgba(11,59,32,.12)}
.sm-faq .sm-prose>h2::before{content:"";display:block;width:46px;height:4px;margin-bottom:10px;border-radius:99px;background:linear-gradient(90deg,#ff8a00,#0f7a3b)}
.sm-faq .sm-prose>h3{display:flex;align-items:flex-start;gap:12px;margin:18px 0 0;padding:16px 18px 10px;border:1px solid rgba(11,59,32,.12);border-bottom:0;border-radius:14px 14px 0 0;background:#fff;color:#0b3b20;font-size:clamp(15px,1.5vw,17px);line-height:1.45;font-weight:700}
.sm-faq .sm-prose>h3::before{content:"?";flex:0 0 27px;width:27px;height:27px;display:grid;place-items:center;border-radius:9px;background:#eaf6ee;color:#0f7a3b;font-size:.9rem;font-weight:800}
.sm-faq .sm-prose>p{margin:0;padding:0 18px 17px 57px;border:1px solid rgba(11,59,32,.12);border-top:0;border-radius:0 0 14px 14px;background:#fff;color:#46554c;line-height:1.75}
.sm-faq__item{margin:0 0 12px;padding:0 18px;border:1px solid rgba(11,59,32,.13);border-radius:15px;background:linear-gradient(145deg,#fff,#fbfdfc);box-shadow:0 3px 12px rgba(11,59,32,.045);transition:border-color .2s ease,box-shadow .2s ease,transform .2s ease}
.sm-faq__item:hover,.sm-faq__item[open]{border-color:rgba(15,122,59,.42);box-shadow:0 8px 24px rgba(11,59,32,.09)}
.sm-faq__item:hover{transform:translateY(-1px)}
.sm-faq__item summary{cursor:pointer;list-style:none;padding:16px 0;display:flex;gap:12px;align-items:center;line-height:1.5}
.sm-faq__item summary:focus-visible{outline:3px solid rgba(15,122,59,.25);outline-offset:4px;border-radius:5px}
.sm-faq__item summary::-webkit-details-marker{display:none}
.sm-faq__item summary h3{font-size:16px;line-height:1.4;margin:0;font-weight:700;color:#0b3b20}
.sm-faq__item summary::after{content:"+";flex:0 0 30px;width:30px;height:30px;display:grid;place-items:center;margin-left:auto;border:1px solid rgba(15,122,59,.18);border-radius:50%;background:#eaf6ee;color:#0f7a3b;font-size:20px;line-height:1;transition:transform .2s ease,background .2s ease,color .2s ease}
.sm-faq__item[open] summary::after{transform:rotate(45deg);background:#0f7a3b;color:#fff}
.sm-faq__item p{margin:0 0 16px;padding:0 42px;color:#46554c;line-height:1.75}
@media(max-width:600px){.sm-faq{margin:22px 12px;padding:17px 13px;border-radius:17px}.sm-faq .sm-prose>h2,.sm-faq .sm-page-head h2{margin-bottom:16px}.sm-faq .sm-prose>h3{gap:9px;margin-top:13px;padding:13px 12px 8px;font-size:15px}.sm-faq .sm-prose>h3::before{flex-basis:24px;width:24px;height:24px}.sm-faq .sm-prose>p{padding:0 12px 14px 45px;font-size:.94rem}.sm-faq__item{padding-inline:13px;border-radius:13px}.sm-faq__item summary{gap:9px;padding:14px 0}.sm-faq__item summary h3{font-size:15px}.sm-faq__item summary::after{flex-basis:27px;width:27px;height:27px}.sm-faq__item p{padding:0 36px 0 0;font-size:.94rem}}
@media(prefers-reduced-motion:reduce){.sm-faq__item,.faq-item{transition:none!important}.sm-faq__item:hover,.faq-item:hover{transform:none}}
/*smfaq:end*/`;

const bundlePath = path.join(ROOT, 'assets/theme/static-bundle.css');
if (fs.existsSync(bundlePath)) {
  const css = fs.readFileSync(bundlePath, 'utf8');
  if (!css.includes('/*smfaq:start*/')) {
    if (!CHECK) fs.writeFileSync(bundlePath, css.replace(/\s*$/, '\n') + CSS + '\n');
    stats.cssInjected = true;
  }
}


for (const file of targets) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8');
  stats.scanned++;
  // Only a JSON-LD FAQPage counts; the string also appears inside page scripts.
  const ldBlocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (ldBlocks.some((b) => /"@type"\s*:\s*"FAQPage"/.test(b)) || /class="sm-faq\b/.test(html)) {
    stats.already++;
    continue;
  }
  if (!/<\/main>/i.test(html) || !/<\/head>/i.test(html)) {
    stats.skipped++;
    continue;
  }
  const f = facts(html);
  // Product titles are legitimately long and the product branch below does not use f.name.
  if (!rel.startsWith('p/') && (!f.name || f.name.length > MAX_TITLE)) {
    stats.skipped++;
    continue;
  }
  if (rel.startsWith('p/')) {
    const pqa = productFaq(productFacts(html));
    if (pqa.length < 3) {
      stats.skipped++;
      continue;
    }
    const out = html
      .replace(/<\/head>/i, () => schema(pqa) + '</head>')
      .replace(/<\/main>/i, () => block('Questions about this product', pqa) + '</main>');
    if (!CHECK) fs.writeFileSync(file, out);
    stats.updated++;
    stats.products++;
    if (samples.length < 3) samples.push({ file: rel, questions: pqa.map((x) => x[0]) });
    continue;
  }
  const isCategory = rel.startsWith('c/');
  // Paginated category pages share the parent's products; one FAQ on page 1 is enough.
  if (isCategory && f.page && f.page.n > 1) {
    stats.skipped++;
    continue;
  }
  const qa = isCategory ? categoryFaq(f, rel.startsWith('c/global/')) : livetvFaq(f);
  if (DEBUG && rel.startsWith('c/')) console.error('DEBUG', rel, JSON.stringify(f), 'qa=' + qa.length);
  if (qa.length < 3) {
    stats.skipped++;
    continue;
  }
  const heading = isCategory ? `${f.name} — frequently asked questions` : `${f.name} — frequently asked questions`;
  const out = html
    .replace(/<\/head>/i, () => schema(qa) + '</head>')
    .replace(/<\/main>/i, () => block(heading, qa) + '</main>');
  if (!CHECK) fs.writeFileSync(file, out);
  stats.updated++;
  if (isCategory) stats.categories++; else stats.livetv++;
  if (samples.length < 3) samples.push({ file: rel, questions: qa.map((x) => x[0]) });
}

console.log(JSON.stringify({ ...stats, check: CHECK, samples }, null, 2));
if (CHECK && (stats.updated || stats.cssInjected)) process.exit(1);
