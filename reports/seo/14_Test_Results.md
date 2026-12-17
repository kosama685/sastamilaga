# Test Results

- **VERIFIED:** Read-only live HTTP GET for Mehran cover: 200, 15,855 response characters, self-canonical, index/follow. Live response matched source values for these fields.
- **VERIFIED:** Read-only live HTTP GET for Corolla cover: 200, 16,463 response characters, self-canonical, index/follow.
- **VERIFIED:** local sitemap index references 212 child feeds; parseable local children include 22,070 URLs (20,162 generated static shard URLs); no local duplicate product target found in the preceding reconciliation snapshot.
- **VERIFIED:** Mehran product is listed in `sitemap-static-00195.xml` and linked from `c/automotive.html`; it has one H1 and Product/Offer/BreadcrumbList/FAQPage markup.
- **VERIFIED:** `node tools/audit-local-shipping-parity.mjs`: 20,165 files; 20,159 have schema and visible delivery policy; 20,158 schema/FAQ rate disagreements; 6 unknown.
- **VERIFIED:** local robots.txt is accessible over HTTPS with HTTP 200, text/plain.
- **NOT RUN:** checkout/order regression, payment, live inventory refresh, live Merchant feed diagnostics, Rich Results Test, Schema.org Validator, Search Console live URL inspection/request, Core Web Vitals/CrUX, GA4 event tests, WordPress database/report queries.
- **BLOCKED:** Current connected app access to Search Console and Cloudflare is unavailable/reauth required; Merchant Diagnostics export not attached; checkout shipping exceptions not confirmed.

The parity test demonstrates disagreement, not which value is authoritative. No fix was deployed.


## 2026-12-16 Checkout resilience verification

- **Targeted tests — PASS:** `node --test` on `tools/cj-shipping-product-ux.test.mjs`, `tools/checkout-delivery-recovery.test.mjs`, `tools/checkout-pricing.test.mjs`, `tools/global-supplier-recovery.test.mjs`, `tools/scoped-shipping-recovery.test.mjs` -> **58 tests, 58 pass, 0 fail**.
- **JS syntax — PASS:** `node --check` on `assets/js/global-pdp.js`, `assets/js/checkout-pricing.js`, `app.js`.
- **Shipping parity — PASS:** `node tools/audit-local-shipping-parity.mjs --enforce` -> 20,165 files; 20,159 with shipping schema; 0 schema conflicts; 0 buy-fact conflicts; 561 free-delivery pages above Rs 5,000; 6 unknown pages without a parseable product price/offer (not modified).
- **JSON-LD integrity — PASS on sample:** sampled 500 static product pages (every 40th file), parsed 1,010 JSON-LD blocks, 0 parse errors.
- **Live evidence before deploy:** global pid `2111860054303887361` and `2098351610785923073` -> WP gpdp 404 + CJ variants 200 with 0 variants; boot product shipping endpoint -> transient 503 `shipping_quote_unavailable` then 200 on retry.
- **NOT VERIFIED LIVE YET:** the fixed files are committed locally and have not been deployed to production; live post-deploy behavior remains to be checked after deployment.
- **NOT RUN:** end-to-end browser checkout/payment with a real payment; live Mailpit/email; WordPress database; Search Console re-inspection.
