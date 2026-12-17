# Implementation Changes

Audit branch/worktree: `seo-audit-20261216`  
Production remote `origin/main` now points to `ef957e42e02c185d92bd54cdabf22c8561445829`.

## Production changes deployed on 17 December 2026

### Commit `0069839d2` — Fix checkout shipping retries and unavailable-variant handling

Files changed:

- `assets/js/global-pdp.js`
  - Added `unavailableFallback()` for products with no priced variants.
  - Treats a fresh empty supplier variant list as `product_unavailable`.
  - Shows an unavailable message, category browse link and alternate WhatsApp order CTA; hides the quote form and blocks payment actions.
  - Retries transient supplier 429/5xx/network errors once.
  - Retries WordPress 5xx/network errors once.
  - Retries transient shipping worker errors (`429`, 5xx, `qps_wait`, `shipping_quote_unavailable`, `supplier_temporarily_unavailable`) up to 2 times with 1.2 s and 2.5 s backoff.
  - Extended shipping quote timeout from 18 seconds to 30 seconds.
  - Corrected the 503 quote error message.
- `app.js`
  - `checkoutJSON(url, options, attempts = 3)` retries network, 429 and 5xx responses with 1.2 s / 2.4 s backoff.
- `assets/js/checkout-pricing.js`
  - `json(url, options, attempts = 3)` retries network, 429 and 5xx responses and transient body errors (`supplier_temporarily_unavailable`, `shipping_quote_unavailable`, `qps_wait`, `rate_limited`).
- `assets/templates/global-pdp.html` and `workers/global-pdp/worker.js`
  - Bumped global PDP script to `global-pdp.js?v=20261216-checkout-resilience1`.
- Tests and report files updated: `tools/global-supplier-recovery.test.mjs`, `tools/checkout-pricing.test.mjs`, `tools/scoped-shipping-recovery.test.mjs`, `tools/checkout-delivery-recovery.test.mjs`, `tools/cj-shipping-product-ux.test.mjs`, `tools/audit-local-shipping-parity.mjs`, `tools/fix-local-shipping-parity.mjs`, and reports under `reports/seo/`.

### Commit `ef957e42e` — Align local product shipping rate and buy-panel fact

- Added `tools/fix-local-shipping-parity.mjs`.
- Updated 20,157 static `/p/*.html` pages:
  - Products up to Rs 5,000: shipping schema `shippingRate.value` = `250`; visible fact = “Delivery charge Rs 250, free on orders above Rs 5,000”.
  - Products above Rs 5,000: shipping schema value = `0` (561 pages).
- 6 pages without a parseable price/offer were not changed.
- Updated `tools/audit-local-shipping-parity.mjs` to validate both schema and visible fact; `--enforce` now reports 0 schema conflicts and 0 fact conflicts.
- Regenerated `reports/seo/local-shipping-parity.json`.

### Files intentionally not changed

Payment gateways, order receivers, cart keys, product prices, stock quantities, customer accounts, authentication, inventory synchronization, admin logic, WordPress database, Merchant feed, and Google feed settings were not changed.

## Live verification after deployment

- Global product and unavailable-product pages serve `global-pdp.js?v=20261216-checkout-resilience1`.
- `/assets/templates/global-pdp.html` and live `/global-shop/p/1830116277370114048/x/` serve the new script version after cache refresh.
- Live `/assets/js/global-pdp.js` and `/assets/js/checkout-pricing.js` contain the new retry/unavailable handling.
- Live Suzuki Mehran page displays “Delivery charge Rs 250, free on orders above Rs 5,000” and schema `shippingRate` value `250`.
- Live free-delivery product page (MN R Style Heavy Bridal Gharara, price above Rs 5,000) has schema `shippingRate` value `0`.
- Worktree `seo-audit-20261216` is clean and matches `origin/main`.

## Audit-only and historical deployment findings

- The 9 November 2026 Search Console collapse was traced to the site rebuild and deployment period. No SEO recovery change was made for that collapse in this audit.
- The temporary `robots.txt` sitemap regression (GitHub Pages URL instead of `https://sastamilaga.com/sitemap.xml`) occurred on 9 November and was already restored by historical commit `e7bc99f88` on 11 November 2026. It was not changed by this audit.
- Googlebot 403 responses recorded in URL Inspection on sampled product, video and blog URLs remain an open external issue. No Cloudflare or server change was made in this audit.

## Remaining implementation risks

- `/api/cj/variants` and `/api/cj/shipping` Worker source is not in this repository. Server-side caching and retry changes could not be made.
- The global PDP template and rendered pages use caches (`getText` 300 s and page `s-maxage=600`), so changes can take several minutes to appear on all edges.
- A real browser checkout and payment were not completed.
- 6 static product pages with unknown/unparseable price were left unchanged.
- Pre-existing failing tests in unrelated files (`commerce-resilience.test.mjs`, `unified-order-request.test.mjs`, `static-request-commerce.test.mjs`) were not caused by these edits and were not fixed.
