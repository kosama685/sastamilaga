# Test Results

Audit date: 17 December 2026. All checks below are read-only or local tests unless marked as deployed live checks.

## Code and regression tests

- **PASS:** `node --check` on `assets/js/global-pdp.js`, `assets/js/checkout-pricing.js`, `app.js`.
- **PASS:** targeted `node --test` on:
  - `tools/cj-shipping-product-ux.test.mjs`
  - `tools/checkout-delivery-recovery.test.mjs`
  - `tools/checkout-pricing.test.mjs`
  - `tools/global-supplier-recovery.test.mjs`
  - `tools/scoped-shipping-recovery.test.mjs`
  - Result: **58 tests, 58 pass, 0 fail**.
- **PASS:** `tools/audit-local-shipping-parity.mjs --enforce` → 20,165 files; 20,159 with shipping schema; 0 schema conflicts; 0 buy-fact conflicts; 561 free-delivery pages above Rs 5,000; 6 unknown pages without a parseable price.
- **PASS:** JSON-LD integrity sample: 500 static product pages sampled (every 40th file), 1,010 JSON-LD blocks parsed, 0 parse errors.
- **NOT RUN:** end-to-end browser checkout with a real payment; live Mailpit/email delivery; WordPress database queries; Google Rich Results Test; Schema.org Validator; Core Web Vitals/PageSpeed; GA4 event checks; Merchant Center diagnostics.
- **PRE-EXISTING FAILURES NOT FIXED:** earlier broader test runs showed stale assertions in `commerce-resilience.test.mjs`, `unified-order-request.test.mjs`, and `static-request-commerce.test.mjs`. These were not caused by this change and were not re-run in the final check.

## Live verification after production deployment

- **PASS:** GitHub `origin/main` updated to `ef957e42e02c185d92bd54cdabf22c8561445829`; worktree `seo-audit-20261216` clean.
- **PASS:** live `/assets/templates/global-pdp.html` serves `global-pdp.js?v=20261216-checkout-resilience1`.
- **PASS:** live `/global-shop/p/1830116277370114048/x/` and `/global-shop/p/2111860054303887361/x/` serve `global-pdp.js?v=20261216-checkout-resilience1` after cache refresh.
- **PASS:** live `/assets/js/global-pdp.js` contains `unavailableFallback` and shipping retry handling; live `/assets/js/checkout-pricing.js` contains transient error retry handling.
- **PASS:** live Suzuki Mehran page shows “Delivery charge Rs 250, free on orders above Rs 5,000” and schema `shippingRate` value `250`.
- **PASS:** live product above Rs 5,000 shows schema `shippingRate` value `0`.
- **NOT VERIFIED:** actual browser rendering of the unavailable-product fallback after JavaScript execution; end-to-end payment completion; server-side empty-variant caching behaviour in `/api/cj/variants`.

## Search Console and live-site evidence checks

- **VERIFIED:** Search Console daily data for 15 Oct–30 Nov 2026 retrieved via connected property `https://sastamilaga.com/`.
- **VERIFIED:** 26 Oct–8 Nov 2026: 35 clicks, 946 impressions, CTR 3.70%, average position 23.80.
- **VERIFIED:** 9–22 Nov 2026: 3 clicks, 49 impressions, CTR 6.12%, average position 13.49.
- **VERIFIED:** 8 Nov page row count 25 URLs; 9 Nov 4 URLs; 10 Nov 2 URLs.
- **VERIFIED:** page-row impressions fell in all sampled sections: `/product/` 242→5, `/product-category/` 151→7, `/videos/` 258→44, `/visa/` 182→13, `/blog/` 106→5.
- **VERIFIED:** GitHub Actions API: 52 runs on 9 Nov (22 successful Pages deploys, 4 failures), 36 on 10 Nov, 77 on 11 Nov, 53 on 12 Nov up to 05:29 UTC.
- **VERIFIED:** `robots.txt` at commit `f748d2d8e` (9 Nov 05:55 UTC) referenced `https://kosama685.github.io/sastamilaga/sitemap.xml`; restored to `https://sastamilaga.com/sitemap.xml` at commit `e7bc99f88` (11 Nov 03:17 UTC).
- **VERIFIED:** URL Inspection: three sampled URLs blocked due to 403 access forbidden on last crawl 19/25/28 Nov 2026; homepage submitted and indexed with successful crawl on 14 Dec 2026.
- **VERIFIED:** Search Console sitemap listing: `sitemap_index.xml` has 18,577 submitted URLs, 0 errors, 0 warnings; last submitted 30 Nov 2026; last downloaded 15 Dec 2026.
- **VERIFIED (prior live parse):** live sitemap had 212 child files, 22,071 unique URLs, 19,887 `/p/` URLs; local snapshot had 212 references and 22,070 URLs. Difference vs GSC 18,577 is 3,494; cause unresolved.
- **VERIFIED:** live `/c/automotive.html` returns 200 and links to Mehran and Corolla cover products; both product pages return 200 with self-canonical and index/follow.
- **BLOCKED:** Cloudflare firewall logs for 8–10 November, Search Console manual actions/crawl stats/indexing-reason history, full database/catalogue data, Merchant Center, GA4, CrUX.
