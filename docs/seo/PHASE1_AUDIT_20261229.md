# Phase 1 audit — verified facts (29 Dec 2026)

Method: live HTTP requests to https://sastamilaga.com and the sitemap index. Nothing below is assumed.

| Area | Finding | Status |
|---|---|---|
| Rendering | Category and product pages are pre-rendered static HTML: the category page has H1 and 100 product links, the product page has its schema in the raw HTML. No JS shell. | Pass |
| Product schema | Product, Offer, OfferShippingDetails, MerchantReturnPolicy, Brand, BreadcrumbList, FAQPage present. No AggregateRating anywhere in the sampled page. | Pass |
| robots.txt | Search and AI retrieval bots (OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, etc.) allowed; GPTBot, ClaudeBot, Google-Extended, CCBot, Bytespider etc. grouped separately; cart, checkout and account paths disallowed; Sitemap line present. | Pass (training-bot policy is a business decision, see below) |
| Sitemaps | `/sitemap_index.xml` (200) lists blog, global categories, landing, campaigns, visa, live-tv, travel and 20k+ static sitemaps. `/sitemap.xml` returns 301 to the index. About 20,179 URLs counted in static + landing sitemaps. | Pass |
| llms.txt | `/llms.txt` (35 KB) and `/llms-full.txt` (1.4 MB) present. | Pass |
| Mirror | `https://sastamilaga.blogspot.com/` returns 200 and is **self-canonical**; it mentions sastamilaga.com 3 times. Splits entity and link signals. | **Open: needs Blogger admin access** to set the canonical to sastamilaga.com or redirect |
| Country hubs | Only 6 `/shipping-to/` country pages exist in the sitemaps (Germany, UK and others). | See rule below |
| Claims | Header, product, category and 118 static pages qualified for COD, delivery and returns wording (PRs #212 to #215). | Done |

## Worldwide country pages: rule
Publishing hubs for all ~249 ISO countries is **not done**. No verified per-country data exists in the repo for shipping eligibility, lead time, duties and payment methods, and pages without it would be doorway pages. A country gets a hub only after its row in a verified data file exists (currency, shipping method and cost, lead time, payment options, source and date). The 6 existing pages are the starting set.

## Owner decisions / credentials needed
1. Blogger access to canonicalize or retire the blogspot mirror.
2. Confirm AI training-bot policy (currently blocked; retrieval bots allowed).
3. Verified business facts (legal name, address, phone) so off-site listings can be corrected; conflicting third-party listings were not audited, no access.
4. Search Console, Bing Webmaster and Merchant Center access for indexing and feed data.
5. A verified country shipping dataset (see rule above).

## Schedule (UTC; Riyadh = +3)
Mon 03:00 claims guard (live sample) · daily 22:00 sampled audit · Sun 22:30 full audit. Details in SEO_AUTOMATION_GUIDE.md.
Manual cadence still to run: monthly AI-visibility prompt set (not built), quarterly entity and hreflang review.
