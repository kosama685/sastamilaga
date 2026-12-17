# Sasta Milaga Technical SEO Audit Evidence

Audit date: 17 December 2026.  
Repository worktree: `D:\sastamilaga\sastamilaga\seo-audit-20261216`.  
Current production remote: `origin/main` at `ef957e42e02c185d92bd54cdabf22c8561445829`.

This companion file records the evidence basis for deliverables `01`–`16`.

## Search Console

Property: `https://sastamilaga.com/` (connected account, read-only).

- 26 Oct–8 Nov 2026: 35 clicks, 946 impressions, CTR 3.70%, average position 23.80.
- 9–22 Nov 2026: 3 clicks, 49 impressions, CTR 6.12%, average position 13.49.
- Daily impressions: 7 Nov 71; 8 Nov 27; 9 Nov 5; 10 Nov 6; 11 Nov 3.
- Page rows with impressions: 8 Nov 25 URLs; 9 Nov 4 URLs; 10 Nov 2 URLs.
- Page-row impressions by section (26 Oct–8 Nov → 9–22 Nov): `/product/` 242→5; `/product-category/` 151→7; `/videos/` 258→44; `/visa/` 182→13; `/blog/` 106→5.
- Country: Pakistan 589→29 impressions; India 97→4.
- Device: mobile 491→14; desktop 450→34.
- GSC sitemap listing: `sitemap_index.xml` 18,577 submitted, 0 errors, 0 warnings; last submitted 30 Nov 2026; last downloaded 15 Dec 2026. Deprecated indexed count 0 is not an actual indexed total.
- URL Inspection: three sampled URLs blocked by 403 access forbidden on last crawl (product 25 Nov, video 28 Nov, blog 19 Nov); homepage submitted and indexed, successful crawl 14 Dec.

## Deployment history

GitHub Actions API for 5–13 Nov 2026:

- No runs on 7–8 Nov in the checked range.
- 9 Nov: 52 runs; 22 successful “Deploy static content to Pages”; 4 failed Pages runs.
- 10 Nov: 36 runs; 11 successful Pages runs; 11 failed Pages runs.
- 11 Nov: 77 runs; 20 successful Pages runs.
- 12 Nov: 53 runs up to 05:29 UTC; many cancelled.

First deployment: 9 Nov 04:24 UTC (8 Nov 20:24 Pacific Time), renaming `index.html` to `old-index.html`.

Key commits/deploys:

- `be5b81b6a` — merge catalog CSV products with SEO metadata (20,063 products).
- `f748d2d8e` — rebuild static site on live theme; `robots.txt` sitemap changed to `https://kosama685.github.io/sastamilaga/sitemap.xml`.
- `380851e45` — add global shop with 451,812 CJ products; GitHub reported 300 changed files and 19,242 changed lines.
- `81809e496` — clean URLs without hash; clean canonicals and sitemap.
- `78b05033f` — global product paths on `/global/p/<category>/<id>`.
- `e7bc99f88` (11 Nov 03:17 UTC) — restore canonical domain `https://sastamilaga.com`; `robots.txt` sitemap restored to `https://sastamilaga.com/sitemap.xml`.
- `b35cd7aa9` — later commit message describes 410 for retired `/product/` slugs.

## Sitemaps and robots

- Earlier live sitemap parse: 212 child files, all HTTP 200, 22,071 unique URLs, 19,887 `/p/` URLs, no duplicate `<loc>`.
- Local snapshot: 212 references, 22,070 URLs, 20,162 static-shard URLs; 20,165 local `/p/` files.
- Generator uses 100 URLs per static shard; no gzip, locks, retries, atomic publication, or daily reconciliation was found in the generator review.
- Historical `robots.txt` at `f748d2d8e` (9 Nov 05:55 UTC) and later commits through 10 Nov pointed to the GitHub Pages sitemap; restored at `e7bc99f88` (11 Nov 03:17 UTC).

## Customer payment fixes and live verification

- Live global product IDs `2111860054303887361` and `2098351610785923073`: WP gpdp 404 `smgp_unavailable`; `/api/cj/variants` 200 with 0 variants, stale false, source `cj_api`.
- Live shipping quote for product `1830116277370114048`, variation `1830116277420445696`: transient 503 `shipping_quote_unavailable` for US/AE/DE; spaced retries returned 200 rates.
- Deployed commits: `0069839d2` (variation fallback and retries) and `ef957e42e` (static product shipping fact/schema alignment).
- 20,157 static product pages updated; 561 free above Rs 5,000; 6 unknown-price pages untouched; audit `--enforce` passed with 0 schema and 0 fact conflicts.
- Live post-deploy checks: global templates/pages serve `global-pdp.js?v=20261216-checkout-resilience1`; Mehran page shows “Delivery charge Rs 250, free on orders above Rs 5,000” and schema `shippingRate` `250`; bridal Gharara page schema `shippingRate` `0`.

## Representative product and catalogue evidence

- Available storefront API is `https://sastamilaga.com/wp-json/wc/store/v1/products`; it returns 14 products and `X-Robots-Tag: noindex`. Authenticated `wc/v3` products/variations returned 401.
- Visible variable products in public API: Portable Bladeless Fan (65438), Pet Supplies (65384), Mommy Bed Backpack (65373); Mild Formula Care Gel (70894) has zero variations and zero price.
- Live Suzuki Mehran and Toyota Corolla cover pages return 200 with self-canonical and index/follow; in `sitemap-static-00195.xml` and `sitemap-static-00200.xml`; both linked from `/c/automotive.html`.
- No Suzuki Alto cover was found in the 205 checked static sitemap shards or public API search.

## Blocked / not available

- Cloudflare integration and historical firewall logs.
- Search Console manual actions, crawl statistics, indexing-reason history.
- Production WordPress database and complete catalogue/variation export.
- Merchant Center diagnostics and active feed; GA4 ecommerce events.
- CrUX/Core Web Vitals and PageSpeed lab data.
- Real customer checkout/payment and live email delivery testing.
- Rich Results Test and Schema.org Validator.
