# Sasta Milaga Technical SEO Audit Evidence

Audit date: 2026-12-16 (workspace date)
Repository snapshot: `seo-audit-20261216` at `803c523969a46d9ecf3cd852aadd4b6f7bc1f731`.

## Source and deployment

- `README.md` identifies the checked project as a pre-generated static HTML storefront hosted on GitHub Pages at `https://sastamilaga.com/`, with a hash-routed SPA plus crawlable `/p/`, `/c/`, and `/b/` files.
- Product/order API configuration in `assets/js/config.js` points to WordPress REST (`/wp-json/gdcs/v1`, `/wp-json/sm/v1/cod-order`) and Cloudflare Workers (order intake, CJ shipping). This is code evidence only; current production deployment ownership/bindings and database access were not verified in this audit.
- The local WP checkout and static `live-site` checkout were not edited. Work is isolated to the new audit branch. No production deployment, database writes, order, email or Search Console submission occurred.
- Current audit branch base is remote `main` SHA `803c523969a46d9ecf3cd852aadd4b6f7bc1f731`; rollback is to discard this isolated branch/worktree only. No existing user changes were moved or overwritten.

## Sitemap reconciliation

- Snapshot `sitemap_index.xml`: 212 child sitemap references.
- Child XML files present in this repository parse as valid local files and contain 22,070 URLs in total; 20,162 are from generated static shards. There are 20,165 `p/*.html` files in the snapshot.
- In prior connected Search Console data (reported earlier in this thread, 2026-12-15), `sitemap_index.xml` showed 18,577 submitted URLs, 0 errors/warnings, while the previous live sitemap parse showed 22,071 unique URLs. Difference 3,494; likely timing/snapshot variance remains unverified. Do not treat deprecated indexed count as actual indexing total.
- Product files are read by the sitemap generator and included only when not `noindex` and self-canonical. The generator hardcodes 100 URLs per static shard. It enforces the 50,000 URL/50 MB per-file ceilings, but does not implement the requested ~10,000 target, gzip, background generation, lock/retry, atomic replacement, or daily reconciliation in this script. Increasing chunk size is a design option, not implemented.
- Sample Mehran product is present in `sitemaps/sitemap-static-00195.xml`; `c/automotive.html` links to it in crawlable HTML.

## Representative live product checks

| URL | HTTP | Robots | Canonical | Sitemap/internal links | Notes |
|---|---:|---|---|---|---|
| `/p/suzuki-mehran-full-car-top-cover-dustproof-durable-protective-car-body-cover-hhc-3757391.html` | 200, 15,855 chars | `index, follow, max-image-preview:large` | self | `sitemap-static-00195.xml`; automotive category and related-product anchors | Visible title/H1 and Product schema exist. Product copy says compatible with Suzuki Mehran; exact year range and material composition are not verified. Shipping mismatch: buy panel/schema say Rs 220 while FAQ says Rs 250/free above Rs 5,000. Stylesheet URL has duplicate query separator: `...?v=4f3bd2a49?v=4f3bd2a49`. |
| `/p/toyota-corolla-2006-2023-silver-parachute-car-top-cover-waterproof-dustproof-hea-hhc-3757674.html` | 200, 16,463 chars | `index, follow, max-image-preview:large` | self | static sitemap shard and product cross-link from Mehran page | Title/H1 and Product schema exist. Listing claims Toyota Corolla 2006–2023 fit and parachute fabric in visible text. Catalog/checkout confirmation not available. |

The local page files and live responses matched for the representative product checks above. No live Google-selected canonical was available.

## Shipping schema parity

Read-only command: `node tools/audit-local-shipping-parity.mjs`.

- 20,165 local `/p/*.html` files.
- 20,159 pages have Offer shipping schema and visible FAQ rate text.
- 20,158 of those differ between schema `shippingRate.value` and visible FAQ rate; 6 pages have unknown/unparseable rate comparison.
- Common conflicts include schema Rs 120 or Rs 150 vs visible Rs 250; Mehran sample has schema/buy panel Rs 220 vs FAQ Rs 250.
- `assets/js/config.js` currently sets `deliveryFee: 250` and `freeDeliveryFrom: 5000`; this does not prove the actual live checkout tariff or threshold inclusivity/exemptions. Do not change feed or schema claims until checkout facts and eligibility are confirmed.

## Crawl policy, metadata and structured data

- Local `robots.txt` allows general crawling and disallows private cart/checkout/account/admin paths. `Google-Extended` is disallowed; that is distinct from Google Search crawling. A direct read-only request confirmed `/robots.txt` returns HTTP 200 `text/plain; charset=utf-8`.
- Representative live product pages return 200 with self-canonical and index/follow. Their raw HTML contains Product + Offer and BreadcrumbList JSON-LD; visible FAQ JSON-LD is also present.
- `tools/seo-audit.mjs` is a read-only sitemap sample auditor. Historical 120 URL sample recorded 115 missing `og:locale`, 3 long descriptions and 4 missing Twitter images; rerun against current production recommended before treating as current.
- HTML source has mojibake in PowerShell console display for some UTF-8 punctuation; actual live body decode showed correct punctuation. Verify charset handling in any future parser.

## Access and blocked validation

- Search Console connected app/tool is not callable in this session. Historic thread evidence is retained above but not refreshed.
- Merchant Center Diagnostics export/account is unavailable; no product issue list can be asserted.
- No production DB credentials/query surface, PHP origin logs, or read-only catalog API auth was available. Thus full DB counts, parent/variation taxonomy, live inventory, active shipping methods, and order/checkout regression results are blocked.
- Cloudflare account integration requires reauthentication. Existing redirect Worker route is not confirmed live; legacy `/product/*` redirect delivery remains unresolved according to earlier probe results.
- Current repository `.github/workflows/` has `merchant-photo-candidate.yml` and `static-assets-preview.yml`; no blog-schedule workflow in this snapshot. The README describes a blog schedule workflow, so live scheduler configuration is unresolved.
- Live Core Web Vitals field data, PageSpeed measurements, GA4 ecommerce event data, Merchant listing diagnostics, and schema validator results were unavailable. Do not claim these were tested.

## Priorities / status

1. **P1 — Shipping truth and schema/feed parity — VERIFIED mismatch, BLOCKED on checkout confirmation.** Reconcile actual checkout rate, free threshold inclusivity, destinations/products/exceptions; then regenerate all affected Product schema/feed outputs and verify representative values.
2. **P1 — Sitemap/Search Console count and discovery — VERIFIED delta, BLOCKED on current Search Console access.** Compare exact current sitemap snapshot to current submitted/downloaded counts; inspect sample URLs marked unknown/discovered and ensure discovery paths.
3. **P1 — Restore and verify legacy product redirects — SUSPECTED/unresolved.** Reauthenticate Cloudflare, inspect route precedence and Worker binding, test mapped old URLs and rollback.
4. **P2 — Sitemap shard efficiency — VERIFIED hardcoded 100 URLs/file.** Plan configurable ~10k chunks with stable ID ranges, streaming, size ceilings and atomic publication before changing production pipeline.
5. **P2 — Metadata/template quality — SUSPECTED from stale sample.** Refresh a representative page crawl; fix only reproducible current issues.
6. **P2 — Product variant decisions — PENDING catalog/database data.** Build parent/child clusters from actual live IDs, variation attributes, prices and stock before choosing ProductGroup/canonical/redirect/keep.
7. **P2 — Merchant and conversion — BLOCKED.** Obtain Diagnostics export and read-only GA4/feed/current-checkout evidence before edits.
8. **P3 — Scheduled blog publishing — BLOCKED/unverified.** Identify GitHub or external scheduler; use a review gate before enabling automated publication.
9. **P3 — Core Web Vitals — BLOCKED.** Obtain field (CrUX/Search Console) and laboratory (PageSpeed) data separately.

No production changes were made. Statuses are evidence-bound and do not imply full audit completion.
