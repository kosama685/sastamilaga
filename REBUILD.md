# Sasta Milaga storefront rebuild

Run the read-only local preview, then open the printed address:

```sh
node tools/preview-storefront.mjs 8808
```

It serves this repository the way GitHub Pages and the product Worker do. Supplier, order and payment services are not available in it.

## Shared parts

- **Theme:** `assets/theme/storefront-tokens.css` holds the colours, sizes and base type rules. The theme bundles and `travel/assets/css/travel.css` import it.
- **Header and footer:** `partials/chrome.json` is the source. It includes the category index and Trip Planner. Run `node tools/build-chrome-runtime.mjs` after changing it. Pages with a built-in footer need the same change. The footer's category counts come from the catalogue: run `node tools/build-footer-counts.mjs` after the catalogue changes.
- **Live TV:** the public `/live-tv/` pages come from a Worker pinned to revision `229a78f6c`, so edits here do not appear there.

## Page sources

| Pages | Source |
| --- | --- |
| Landing and campaign pages | `tools/build-landing-pages.mjs` |
| Visa | `tools/build-visa-pages.mjs` |
| Blog | `tools/build-blog.mjs` |
| Policies and section pages | `data/wp/pages.json`, `tools/build-sections.mjs`. The published pages contain later edits, so compare before rebuilding. |
| `/sitemap/` page list | `tools/build-site-map.mjs`. Run it after adding or renaming pages. |
| Titles and descriptions | `tools/seo-meta-normalize.mjs` |
| Markdown copies and `llms.txt` | `tools/build-llms.mjs` |
