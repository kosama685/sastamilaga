import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classify,SKIP} from './gsc-public-probe-policy.mjs';
const data=fs.readFileSync('reports/gsc-403-2026-11-16.txt','utf8').split(/\r?\n/).filter(x=>x.startsWith('https://'));
test('owner-provided historical 403 inventory has all 699 unique URLs',()=>{
  assert.equal(data.length,699);
  assert.equal(new Set(data).size,699);
  assert.ok(data.includes('https://sastamilaga.com/'));
  assert.ok(data.every(u=>{const x=new URL(u);return x.protocol==='https:'&&x.hostname==='sastamilaga.com';}));
});
test('shopping mutation URLs remain distinct from indexable pages',()=>{
 const count=data.filter(u=>new URL(u).searchParams.has('add-to-cart')).length;
 assert.equal(count,208);
 const script=fs.readFileSync('tools/audit-gsc-403.mjs','utf8');
 assert.ok(data.filter(u=>new URL(u).searchParams.has('add-to-cart')).every(u=>SKIP.has(classify(u))));
 assert.equal(classify('https://sastamilaga.com/ur/checkout/'),'PRIVATE_COMMERCE_DO_NOT_INDEX');
 assert.match(script,/classify,SKIP,redirectReview/);
 assert.match(script,/NOT_PROBED_INTENTIONALLY/);
 assert.match(script,/redirect:'manual'/);
});

test('robots policy allows product rendering resources and excludes shopping actions',()=>{
 const robots=fs.readFileSync('robots.txt','utf8');
 const sitemaps=robots.split(/\r?\n/).filter(line=>/^\s*sitemap\s*:/i.test(line)).map(line=>line.trim());
 assert.deepEqual(sitemaps,['Sitemap: https://sastamilaga.com/sitemap_index.xml']);
 // Google-Extended is a policy token, not a Google Search crawler.
 const groups=robots.split(/\r?\n\s*\r?\n/);
 const extended=groups.filter(g=>/^User-agent:\s*Google-Extended\s*$/im.test(g));
 assert.equal(extended.length,1);
 assert.match(extended[0],/^Disallow:\s*\/\s*$/im);
 assert.doesNotMatch(extended[0],/^Allow:\s*\/\s*$/im);
 assert.match(robots,/Disallow: \/\*\?add-to-cart=/);
 assert.match(robots,/Disallow: \/checkout\//);
 assert.match(robots,/Disallow: \/wp-login\.php/);
 assert.doesNotMatch(robots,/Disallow: \/wp-json\//);
 assert.doesNotMatch(robots,/Disallow: \/api\//);
});

test('one historical article has an exact published canonical replacement',()=>{
 const m=JSON.parse(fs.readFileSync('data/redirects/blog.json','utf8'));
 const key='best-bakeware-to-buy-in-lahore-practical-shopping-guide';
 assert.equal(m[key],'b/'+key+'.html');
 assert.ok(fs.existsSync(m[key]));
});
