# 90-Day Growth Roadmap

No traffic, ranking, or revenue lift is promised. Priorities follow verified evidence and open blockers.

## Days 1–7: stop indexing and crawl damage

- Verify Googlebot access to product, video, category and blog URLs in Search Console URL Inspection after the 403 crawl record.
- Check Cloudflare firewall/WAF events for 8–10 November and current Googlebot requests; verify the edge does not block verified Googlebot.
- Keep `robots.txt` sitemap pointing to `https://sastamilaga.com/sitemap.xml` (already restored historically on 11 November; verify live).
- Review the 9 November rebuild URL changes, redirects and canonicals for old `/product/` and `/blog/` URLs.
- Compare Search Console sitemap submitted count (18,577) with the live sitemap (22,071) and identify the exact 3,494 missing URLs.
- Check Search Console manual actions and crawl statistics (BLOCKED in this session).

## Days 8–14: protect commerce

- Keep the deployed variation fallback and shipping retry fixes monitored in production.
- Run a real test checkout in staging (not production) for local and global products.
- Verify Earth/Cloudflare Worker `/api/cj/variants` and `/api/cj/shipping` server-side cache and retry behaviour; worker source is not in the repo.
- Confirm checkout shipping rules for Pakistan and global destinations; do not change feed/schema claims without source confirmation.
- Obtain Merchant Center diagnostics and active feed export (BLOCKED).

## Days 15–30: repair discovery and sitemap reliability

- Fix or confirm server-side worker caching for empty variant responses.
- Reconcile local 20,165 `/p/` files, live sitemap 19,887 `/p/` URLs, generated 20,162 static URLs, and 6 unknown-price pages.
- Review the duplicate cache-buster query on the affected product stylesheet.
- Re-run representative metadata audit after the rebuild; earlier 120-URL sample showed 115 missing `og:locale`, 3 long descriptions, and 4 missing Twitter images (historical, not refreshed).
- Evaluate configurable sitemap chunking around 10,000 URLs, streaming generation, atomic replacement, locking, retry logging, and daily reconciliation. Use staging first.
- Test old URL redirects/410s and remove soft-404 patterns before requesting reindexing.

## Days 31–60: catalogue and content decisions

- With authenticated read-only catalogue data, map colour/pack-size variant groups: parent ID, variation ID, SKU, price, stock, canonical, attributes.
- Make an explicit keep, ProductGroup, canonicalize, or redirect decision per verified group. Current public Store API exposes only 14 products, so full decisions are BLOCKED.
- Review the four visible public groups: Portable Bladeless Fan (65438), Pet Supplies (65384), Mommy Bed Backpack (65373), and Mild Formula Care Gel (70894).
- Add compatibility specifications only when supplier/catalog evidence supports model year, material, fitment and exclusions; current Mehran and Corolla copy claims need corroboration.
- Decide what to do with the older `/blog/wireless-earbuds-under-3000-pakistan/` URL that had prior impressions and is now reported 410 / last crawled as 403.
- Improve crawlable category hubs and internal links only from verified catalogue data. Travel pages already have direct HTML links from `/travel/`.

## Days 61–90: measure and scale

- After crawl access and redirects are fixed, request indexing for priority URLs and monitor Search Console impressions, clicks, coverage and sitemap counts.
- Measure Core Web Vitals field data and PageSpeed lab data; current CWV is BLOCKED.
- Verify GA4 ecommerce events and duplicate purchase prevention in staging.
- Review Merchant Center product feed consistency (price, currency, stock, shipping, returns, identifiers).
- Rebuild the 90-day plan from measured results; do not set fabricated keyword volumes or ranking targets.
