# Implementation Changes

Audit branch `seo-audit-20261216`, based on `803c523969a46d9ecf3cd852aadd4b6f7bc1f731`.

- No production source code or data changed.
- Added evidence-based audit deliverables only.
- Executed existing read-only `node tools/audit-local-shipping-parity.mjs`.
- No checkout, order, account, payment, inventory, database, feed, Cloudflare, Search Console, or production deployment operations were performed.
- Candidate safe fix after checkout is confirmed: regenerate Product shipping schema/feed from one canonical shipping configuration; test local/global product scopes and threshold edge cases before production rollout.
- Candidate safe sitemap improvement: configurable chunk target around 10,000 URLs with count/byte splitting and non-destructive publication. Current script uses 100 URLs; do not alter schedule/pipeline until generation duration, Pages size budget, and rollback are measured.
- Candidate narrow metadata fix: remove duplicated `?v` query separator in the affected page generator, then regenerate only after confirming generator ownership and comparing the current dirty product rewrite.


## 2026-12-16 Customer payment path fix (local implementation, production deploy pending)

Status: **FIXED in source and locally tested; production deploy/verification PENDING.**

- **Variation failure — VERIFIED live, FIXED in source.** Global products `2111860054303887361` and `2098351610785923073` return HTTP 200 from `/api/cj/variants?pid=...` with `variantCount: 0`, `variants: []`, `stale: false`, `source: cj_api`; WordPress `/wp-json/sm/v1/gpdp/<pid>` returns HTTP 404 `smgp_unavailable`. The old page treated this as "No current priced options were returned" and showed a quote form with disabled payment buttons (`assets/js/global-pdp.js`). Fix: detect a fresh empty supplier variant list as `product_unavailable`, show an unavailable message with category browse link and alternate WhatsApp text, never offer an option-quote form for a product with no options, retry transient supplier 429/5xx/network errors once, and retry WordPress 5xx/network errors once.
- **Shipping quote transient failure — VERIFIED live, FIXED in source.** On 2026-12-16, `/api/cj/shipping?pid=1830116277370114048&vid=1830116277420445696` returned HTTP 503 `shipping_quote_unavailable` for US, AE and DE on first attempts; spaced retries returned HTTP 200 with carrier rates. The old page retried only 429/`qps_wait` once. Fix: retry 429 and 5xx (`shipping_quote_unavailable`, `supplier_temporarily_unavailable`) up to two times with bounded backoff (1.2 s, 2.5 s), extend the quote timeout from 18 s to 30 s, and correct the misleading `shipping_quote_unavailable` message. Also added bounded retries (3 attempts) to checkout JSON requests in `app.js` and `assets/js/checkout-pricing.js` (used by `/order/`, the live `/checkout/` target).
- **Local product shipping display/schema conflict — VERIFIED live, FIXED in source.** Live `/p/suzuki-mehran-...-hhc-3757391.html` showed "Delivery charge Rs 220" and schema `shippingRate` 220, while live `/shipping/` and `assets/js/config.js` state Rs 250 with free delivery above Rs 5,000, and checkout code uses `deliveryFee: 250` / `freeDeliveryFrom: 5000`. Fix: `tools/fix-local-shipping-parity.mjs` updated 20,157 of 20,165 static product pages: Rs 250 shipping rate for products up to Rs 5,000, free delivery (`0`) for 561 products priced above Rs 5,000 (matching Merchant feed rule), and matching visible buy-panel delivery facts. `tools/audit-local-shipping-parity.mjs --enforce` now reports 0 schema conflicts and 0 visible-fact conflicts.
- **Cache busting:** global product template and Worker fallback template now load `global-pdp.js?v=20261216-checkout-resilience1`.
- **Not changed:** payment gateways, order receivers, cart keys, prices of products, stock, Google/Merchant feeds, WordPress database. No live deployment occurred in this step.
