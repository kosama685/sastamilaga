# Hreflang, canonical and language audit — 2026-12-29 (report only)

Crawl: all 22,071 sitemap URLs enumerated; 2,383 fetched (every non-product URL + every 100th product). Nothing live was changed.

- **Hreflang reciprocity:** 189 pages carry hreflang; 0 reciprocity, self-reference, x-default, invalid-code, target-status, target-noindex or html-lang issues. Cluster shapes: en+x-default (105), en+ur (30), en+de-DE (12), en+sr-Latn-RS+sr-Cyrl-RS (18), ar-SA/en-SA (12), en-GB (6), en-US (6).
- **Canonicals:** all 2,382 pages that returned 200 have a self-referencing canonical; none missing. One transient 503 (`/c/global/iphone-x-cases.html`) returned 200 on recheck.
- **No hreflang (single-language, not an error):** products (0/199 sampled), `/c/` categories (0/790), visa, live-tv, travel.
- **Language reconciliation (104 target):** only `en` and `ur` are `live`/human-reviewed. 102 are "not started".
- **Policy conflict to decide:** `de` (`/shipping-to/germany/de/`), `sr` (Latn+Cyrl) and `ar` (Saudi) pages are published with hreflang, but `data/i18n/languages.json` lists them as not started/not human-reviewed, and `data/i18n/README.md` says such languages get no `/<code>/` pages or hreflang. Either mark them reviewed or remove them — owner decision.
- Coverage is 2 of 104 live (1.9%) by that definition; 99 languages have no pages at all.
- Limit: product pages are a 1% sample, so product-level findings are not exhaustive.
