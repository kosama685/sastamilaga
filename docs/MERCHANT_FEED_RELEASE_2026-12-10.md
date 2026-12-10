# Google Merchant feed: image, category and policy repair (10 December 2026)

Feed: <https://sastamilaga.com/feeds/google-merchant.xml> (item ids and `/p/<slug>.html` links are unchanged).
Scope: feed output and genuine product photo files only. No storefront page, theme, layout or checkout file was edited.

## What changed in the feed

| Item | Live baseline (10 Dec) | After this release |
| --- | --- | --- |
| Items | 19,872 | 19,846 |
| Main image is `.mp4` | 1,417 | 0 |
| Main image `.jfif` | 335 | 0 |
| Main image `.avif` | 3 | 0 |
| Main image `.gif` (not accepted by the repo preflight) | 4 | 0 |
| Malformed / extension-less main image | 9 | 0 |
| `g:google_product_category` | 0 | 19,846 (valid numeric ids from Google's taxonomy file in `data/`) |
| `g:additional_image_link` | 0 items | 17,265 items, 53,787 links, at most 10 per item, never the main image, never a video |

The `product_type` attribute now carries the store category path only. It used to repeat the product title as an extra level.

### How a main image is chosen
1. The product page's own first JPEG/PNG/WebP photo is kept when it answers HTTP 200 with a real image, a standard extension, a readable size of at least 100 px and under 16 MB / 64 MP. Nothing changes for 19,396 items.
2. Otherwise the next genuine photo of the same product is used: first from the page data, then from the same product's catalogue row (`products.csv`) and the supplier export rows that contain one of that product's own photo URLs. A URL shared by two different listings is ignored, so another product's photo is never borrowed.
3. If the only originals are real photographs in `.jfif`, `.avif` or above the size limits, they are decoded and re-encoded to JPEG (longest side 1,600 px) by `tools/merchant-image-rehost.py` and served from `/feeds/images/`. 200 products use such a file as main image.
4. If nothing usable exists the product is held back with its reason (`docs/merchant-release-2026-12-10/held-from-feed.csv`) and returns under the same id once a real photo exists.

File names that say an AI tool generated the picture (`Gemini_Generated_Image…`) are never chosen as a replacement or extra view. Main images that already shipped are left alone.

### Comma-split supplier file names (the 9 "malformed" URLs)
The supplier export joined image lists with `, ` and some `admin.yourmart.pk` file names themselves contain a comma, so the page data held `…/media/RefreshingCleanserBright` and a host-less `ClearSkin(83)_….webp`. The real asset is the two halves joined with a comma, which the CDN serves as `image/webp`; the halves alone return 404. `tools/merchant-gallery.mjs` re-joins them. `hhc-2908170` (`…/uploads/https://hhcdropshipping.com/Member/…`) is dropped and its own `0-15.jpg` gallery photo is used.

## Appendix of 65 ids
`docs/merchant-release-2026-12-10/appendix-65-ids.csv` lists, for each of the 65 ids, either the resolved main image URL (63) or the exact hold reason (2: `hhc-3770861` and `SHP-AA0B9B4213AB2D6F` have only a video in every catalogue source).

## Held from the feed (44 items, `held-from-feed.csv`)
* 19 counterfeit risk: the product title itself says replica / first copy / master copy / high copy.
* 7 prescription medicine: the title names an active ingredient with a dose form (for example "Paracetamol 500mg Tablets").
* 5 healthcare claims: vitiligo / skin repigmentation wording, or "for arthritis" sold as a treatment.
* 1 pain-relief oil (`SHP-F2A93AD742F5C1F5`) held until the owner confirms it may be sold as a non-drug product.
* 12 without a genuine photo: video-only, AI-generated-only or the image objects answer 403/404.

These holds are evidence from the listing text, not a copy of the Merchant Center diagnostics, which could not be read from here. Another 58 listings (description-only "replica" wording, hydroquinone creams, "E-book" in the title of a physical talking book) stay in the feed and are listed in `policy-review.json`.

## Categories
13,580 items get a specific node from title rules; 6,266 get the broad true parent of their store category (for example `Home & Garden`) and are listed in `category-broad-review.json` for review. 22 products with no confident mapping were reviewed by hand (`data/merchant-category-overrides.json`).

## Titles
Titles over 150 characters are shortened at a word boundary, as the live feed has always done, so those products stay listed. Set `MERCHANT_HOLD_LONG_TITLES=1` to hold them for review instead.

## Not done (needs the owner's Merchant Center access)
* The 109 promotional-overlay, 91 not-processed, 82 invalid-encoding, 18 too-small, 14 broken-link, 12 too-big, 6 page-unavailable and 3 unable-to-show diagnostics are counted from a screenshot of the account, not an export. The feed removes the causes that can be seen from outside (non-photo formats, broken or forbidden URLs, over-size originals), but overlays cannot be detected automatically and need a diagnostics export to map ids.
* Merchant Center sources and the temporary 1,361-row supplement were not touched.

## Re-running
```
node tools/merchant-policy-scan.mjs
node tools/merchant-image-probe.mjs <probe-cache.json>      # checks each image URL once, resumable
node tools/build-merchant-feed.mjs <probe-cache.json>       # validates, then replaces feeds/google-merchant.xml; keeps the old file on failure
python tools/merchant-image-rehost.py artifacts/merchant-rehost-todo.json   # then run the build once more
node tools/merchant-feed-verify.mjs feeds/google-merchant.xml <probe-cache.json> --live
node tools/merchant-feed-preflight.mjs
```
