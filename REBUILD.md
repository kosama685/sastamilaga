# Sasta Milaga storefront rebuild

This local storefront uses the existing Sasta Milaga production repository at `9c298840d` for the HTML, images, fonts, catalog data and page-specific scripts. Keep the generated documents and their authoring tools together. Run the preview from this directory with:

```sh
node tools/preview-storefront.mjs 8808
```

## Template routes

| Family | Preview routes | Source used |
| --- | --- | --- |
| A. Home | `/` | The original storefront shell and its existing content, catalog and destination loaders |
| B. Country store | `/pakistan/`, `/shipping-to/`, `/shipping-to/saudi-arabia/` | The original landing pages, listing and country-order components |
| C. Campaigns | `/christmas/`, `/new-year/`, and their `catalog/` pages | The original campaign markup, catalog data, and interaction scripts |
| D. Global categories | `/c/global/bicycle-lights.html` | The existing category documents, snapshot manifests, and filters |
| E. Visa | `/visa/`, `/visa/guides/`, `/visa/kenya/` | The existing destination tables, guide types and country documents |
| F. Travel | `/travel/`, service pages, and `/travel/destination/dubai/` | The existing travel shell, booking, information and destination templates |
| G. Live TV | `/live-tv/`, `/live-tv/directory/`, and `/live-tv/category/news/` | The repository's TV hub, directory and source metadata. The deployed TV Worker uses the older revision `229a78f6c`. |
| H. Blog | `/b/`, `/b/archive.html`, `/blog/`, and `/b/` article files | The existing index, archive and published articles |
| I. Help and policies | `/about/`, `/contact/`, `/terms/`, `/privacy/`, `/returns/`, `/faq/`, `/how-to-order/` | The existing policy bodies and storefront shell |
| J. Commerce | `/cart/`, `/checkout/`, `/my-account/`, `/order/`, `/p/*.html`, and `/global-shop/p/<id>/<slug>/` | The checked-in commerce views. Global product pages use the production Worker renderer against the local catalog snapshot. |
| Urdu | `/ur/pakistan/` and existing `/ur/` pages | The repository's published Urdu routes and RTL layout |

The local preview sends `/my-account/` to the checked-in `/account/` view. It also resolves the requested plural travel destination path to the repository's singular `/travel/destination/<city>/` route. The published Urdu files are reproduced. Additional Urdu pages would require matching source content or translations.

## Shared theme and chrome

- The storefront, compact static pages, travel pages and FAQ use the shared token and local font stylesheet. Existing page-specific CSS and content remain in place.
- The storefront footer adds all 27 supplied category counts, the two brand lines, and the five-step Trip Planner entry. Categories with an existing local page link to it. The three labels without an exact category route use catalog search.
- The request order page uses shared storefront chrome alongside its original checkout content.
- Global checkout uses USD for PayPal and card so a display currency selection does not change the charge currency. The existing market eligibility and order integrations are still the source of truth.

## Verification boundary

All 22,071 unique same-domain sitemap paths were found in the checkout by traversing the root index and its 212 child maps. This confirms source coverage. It does not measure the visual fidelity or behavior of every route.

The live WooCommerce cart, checkout and account returned HTTP 503 during the source audit. This preview uses the repository's commerce views and data. It does not provision WordPress accounts, a booking service, payment processing, or new live supplier quotes. It only serves local read requests. No purchase, booking, stream playback or production deployment was performed.
