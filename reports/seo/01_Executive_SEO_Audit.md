# Sasta Milaga Executive SEO Audit

**Audit date:** 17 December 2026  
**Property:** `https://sastamilaga.com/`  
**Audit branch/worktree:** `seo-audit-20261216` (`D:\sastamilaga\sastamilaga\seo-audit-20261216`)  
**Production remote:** `origin/main` at `ef957e42e02c185d92bd54cdabf22c8561445829` after the fixes below.

**Status legend:** VERIFIED = observed directly; FIXED = change made and checked; SUSPECTED = evidence exists but cause is not proven; BLOCKED = data or access missing; NOT APPLICABLE = outside the available system.

## Scope and limits

This audit covers the live public site, the connected Google Search Console property, the GitHub Actions deployment history, the static product pages, the global supplier product-page code, checkout pricing code, and the local audit tools. It does not claim a complete database or catalogue audit. The full product database, WooCommerce authenticated REST data, Cloudflare firewall logs, server logs, Merchant Center diagnostics, GA4 ecommerce events, and CrUX/Core Web Vitals field data were not available in this session. All missing data is marked in the related deliverable.

## Confirmed findings

### 1. Search visibility collapsed sharply on 9 November 2026 — VERIFIED

Connected Search Console data shows the change starts on 9 November 2026.

| Period | Clicks | Impressions | CTR | Average position |
|---|---:|---:|---:|---:|
| 26 Oct–8 Nov 2026 | 35 | 946 | 3.70% | 23.80 |
| 9–22 Nov 2026 | 3 | 49 | 6.12% | 13.49 |

- Impressions fell **94.8%**. Clicks fell **91.4%**.
- Daily impressions: 7 Nov = 71; 8 Nov = 27; 9 Nov = 5; 10 Nov = 6; 11 Nov = 3.
- Page rows show 25 URLs with impressions on 8 November, 4 on 9 November, and 2 on 10 November.
- Every major section fell: `/product/` 242→5, `/product-category/` 151→7, `/videos/` 258→44, `/visa/` 182→13, `/blog/` 106→5 (page-row impressions, 26 Oct–8 Nov vs 9–22 Nov).
- Average position improved from 23.8 to 13.5. This is not a normal loss of top rankings; many lower-ranking impressions disappeared.

### 2. A large site rebuild and rapid deployment period started the same day — VERIFIED

GitHub Actions history shows:

- No workflow runs on 7–8 November in the checked range.
- 9 November: 52 runs, including 22 successful Pages deployments and 4 Pages failures.
- 10 November: 36 runs, including 11 successful Pages deployments and 11 Pages failures.
- 11 November: 77 runs, including 20 successful Pages deployments.
- 12 November: 53 runs by 05:29 UTC, mostly cancelled.

The first deployment was 9 November 04:24 UTC = 8 November 20:24 Pacific Time. Search Console dates use Pacific Time, so this is immediately before the first low day.

Key deployed changes on 9–11 November:

- Renamed `index.html`, `app.js`, and `products.js` to old names and replaced them.
- Rebuilt the static site on the live theme.
- Added a global shop with 451,812 CJ products and 300 changed files in commit `380851e45`.
- Switched to clean URLs and changed clean canonicals on 9 November; changed global product paths on 10 November.
- Returned 410 for retired `/product/` slugs in a later change.

### 3. `robots.txt` pointed to the GitHub Pages sitemap during the collapse — VERIFIED and later FIXED

At the rebuild commit `f748d2d8e` on 9 November 05:55 UTC, `robots.txt` changed from `Sitemap: https://sastamilaga.com/sitemap.xml` to `Sitemap: https://kosama685.github.io/sastamilaga/sitemap.xml`.

The wrong sitemap reference stayed through 10 November. Commit `e7bc99f88` restored `https://sastamilaga.com/sitemap.xml` on 11 November 03:17 UTC. This was not fixed by this audit; it is recorded as a historical regression with an unmeasured contribution to the drop.

### 4. Google recorded 403 “access forbidden” on previously visible URLs — VERIFIED current crawl record

Search Console URL Inspection on 17 December 2026:

- `/product/sugar-balance-nabhi-oil-30ml-herbal-belly-button-oil-ayurvedic/`: **Blocked due to access forbidden (403)**; last crawl 25 Nov 2026; robots allowed.
- `/videos/orange-enzymes-exfoliating-brightening-gel/`: **Blocked due to access forbidden (403)**; last crawl 28 Nov 2026.
- `/blog/wireless-earbuds-under-3000-pakistan/`: **Blocked due to access forbidden (403)**; last crawl 19 Nov 2026.
- Homepage `/`: **Submitted and indexed**; last crawl 14 Dec 2026; fetch successful.

This proves later crawl blocking on product, video and blog URLs. The available crawl record does not prove when the 403 blocking started, so its role on 9 November is likely but unproven.

### 5. Customer payment blockers on global product pages were fixed and deployed — FIXED

**Variation failure:** Live global products `2111860054303887361` and `2098351610785923073` returned WordPress `/wp-json/sm/v1/gpdp/<pid>` HTTP 404 `smgp_unavailable` and `/api/cj/variants?pid=<pid>` HTTP 200 with `variantCount:0`, `variants:[]`, `stale:false`, `source:cj_api`. The old page showed “No current priced options were returned” with disabled payment controls. The fix detects a fresh empty variant list, shows an unavailable message with category browse link and WhatsApp CTA, and blocks add-to-cart/payment for unavailable products.

**Shipping quote failure:** Live `/api/cj/shipping?pid=1830116277370114048&vid=1830116277420445696` returned transient HTTP 503 `shipping_quote_unavailable` for US, AE and DE; spaced retries returned HTTP 200 carrier rates. The old code retried only 429/`qps_wait` once. The fix adds bounded retries and a 30-second timeout to global PDP shipping quotes and checkout JSON requests.

**Deployed commits:**

- `0069839d2` — Fix checkout shipping retries and unavailable-variant handling.
- `ef957e42e` — Align local product shipping rate and buy-panel fact with Rs 250 / free above Rs 5,000 policy.

### 6. Local product shipping schema and visible facts were wrong and are now corrected — FIXED

Before the fix, 20,158 of 20,159 parsed product pages had a shipping rate conflict. The live Suzuki Mehran page said “Delivery charge Rs 220” and schema `shippingRate` 220, while the published shipping policy stated Rs 250 and free delivery above Rs 5,000.

The batch update changed 20,157 static `/p/*.html` pages:

- Rs 250 shipping rate for products up to Rs 5,000.
- `shippingRate` value `0` for 561 products priced above Rs 5,000.
- Matching visible buy-panel fact: “Delivery charge Rs 250, free on orders above Rs 5,000”.
- 6 pages without a parseable price were not modified.

Post-deploy live checks: Suzuki Mehran page shows the Rs 250 fact and schema value `250`; the bridal Gharara page above Rs 5,000 shows schema value `0`; audit tool reports 0 schema conflicts and 0 fact conflicts.

### 7. Sitemap reconciliation — VERIFIED discrepancy; cause unresolved

- Live sitemap index: 212 child files, all returned HTTP 200 during the earlier live parse, 22,071 unique URLs, including 19,887 `/p/` product URLs, no duplicate `<loc>` entries.
- Local snapshot: 212 child references, 22,070 URLs, 20,162 from generated static shards; 20,165 local `/p/` files.
- Search Console `sitemap_index.xml`: 18,577 submitted, 0 errors, 0 warnings; last submitted 30 Nov 2026, last downloaded 15 Dec 2026.
- Difference: 3,494 URLs between the prior live parse and Search Console submitted count. The cause is unresolved. The deprecated indexed count shown as zero is not an actual indexed-page count.
- Sitemap generator hardcodes 100 URLs per static shard and does not implement the requested 10,000 target, gzip, locks, retries, atomic publication, or daily reconciliation.

### 8. Product variant groups — PARTIAL; full catalogue blocked

The public WooCommerce Store API exposes only 14 products and sends `X-Robots-Tag: noindex`; authenticated `wc/v3` product/variation endpoints returned HTTP 401. This is not a complete catalogue source.

Verified public catalog groups:

- Portable Bladeless Fan, ID 65438 — variable parent, 14 colour/pack options, parent price 149,700 PKR, range 132,561–306,878 PKR, API reports out of stock. Recommendation: conditional **ProductGroup** if variations are confirmed purchasable.
- Pet Supplies With Water Bottle, Cup, Pet Rope, ID 65384 — 7 options. Recommendation: conditional ProductGroup after verifying bundle contents.
- Mommy Bed Backpack, ID 65373 — 10 colour/model options. Recommendation: conditional ProductGroup after verifying model meanings.
- Mild Formula Care Gel 50g, ID 70894 — variable with zero variations and zero price; do not consolidate, canonicalize or redirect from current evidence.

No verified basis exists to recommend canonicalization or redirects for variant URLs without parent, variation, price, stock and canonical data.

### 9. Car cover pages — VERIFIED for sampled live pages; compatibility claims partly unverified

- Suzuki Mehran cover: live 200, self-canonical, index/follow, in `sitemap-static-00195.xml`, linked from `/c/automotive.html`; title, description, Product/Offer/Breadcrumb/FAQ schema present. Copy claims Suzuki Mehran and custom fit; model years and actual fitment are unverified.
- Toyota Corolla cover: live 200, self-canonical, index/follow, in `sitemap-static-00200.xml`, linked from `/c/automotive.html`; copy claims Toyota Corolla 2006–2023 and tailored fit; years and fitment could not be corroborated against catalog data.
- Suzuki Alto cover: no matching cover URL found in the 205 checked live static sitemap shards; public Store API search returned no records. This does not prove no Alto cover exists outside those sources.

### 10. Indexing sample from earlier connected Search Console data — VERIFIED historical

Earlier in the session, Search Console reported:

- Suzuki Mehran cover: “Discovered – currently not indexed”, while present in `sitemap-static-00195.xml`.
- Toyota Corolla cover: “URL is unknown to Google”, while present in `sitemap-static-00200.xml` and returning HTTP 200, self-canonical, indexable.
- A sampled product from `/c/islamic-essentials.html` also showed “Discovered – currently not indexed”.

These are discovery/indexing observations, not proof of complete indexing status.

## Blocked or missing evidence

| Area | Status | Missing data |
|---|---|---|
| Full URL crawl and database inventory | BLOCKED | Database access, complete product export, crawl logs; inventory only partial |
| Cloudflare firewall and edge logs | BLOCKED | Account authentication and historical firewall events for 8–10 November |
| Search Console manual actions, crawl stats, indexing reasons | BLOCKED | Not exposed by the available connector tools |
| Page-level historical Google index status | BLOCKED | Only current URL Inspection; historical coverage not available |
| Merchant Center diagnostics and active feed | BLOCKED | No Merchant Center connection or export |
| Core Web Vitals / CrUX / PageSpeed | BLOCKED | No field or lab data collected |
| GA4 ecommerce events | BLOCKED | No GA4 access |
| WordPress database and full variant parent mapping | BLOCKED | No production DB write/read access; public Store API shows only 14 products |
| Real customer checkout/payment | NOT RUN | No live payment/order test performed |
| Rich Results Test and Schema.org Validator | NOT RUN | Not run online; only local JSON-LD parse sample passed |
| Email delivery and COD admin notification setting | BLOCKED / NOT VERIFIED | No authenticated admin session or configured recipient confirmed |

## Overall status

The customer payment blockers (empty variation handling, transient shipping and checkout retries, local shipping schema/fact mismatch) are **FIXED and deployed**. Critical SEO recovery items remain open: the 9 November visibility collapse, Googlebot 403 crawl blocking, the 3,494-URL sitemap submission difference, legacy product URL behaviour, full variant consolidation decisions, Merchant Center, and Core Web Vitals. The audit is not claimed to be 100% complete.
