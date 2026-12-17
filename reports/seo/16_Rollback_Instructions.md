# Rollback Instructions

Production changes were deployed on 17 December 2026 to `origin/main`.

## Current deploy state

- `e811a84d8` — Apply static product-page SEO hygiene fixes across p/*.html (NEW).
- `ef957e42e` — Align local product shipping rate and buy-panel fact with Rs 250 / free above Rs 5,000 policy.
- `0069839d2` — Fix checkout shipping retries and unavailable-variant handling.
- Parent before all three: `803c523969a46d9ecf3cd852aadd4b6f7bc1f731`.

## Rollback method

Use a revert commit on a new branch and open a reviewed pull request. Do not force-push or reset `main`.

1. Confirm the active production commit and keep a copy of the current commit SHA.
2. Create a rollback branch and revert the static SEO hygiene commit first, then the shipping-page commit, then the checkout resilience commit:

```bash
git checkout -b rollback/seo-static-20261217 origin/main
git revert --no-edit e811a84d8
git revert --no-edit ef957e42e
git revert --no-edit 0069839d2
```

3. Push the rollback branch, open a pull request for review, and merge only after approval.
4. Wait for the GitHub Pages "Deploy static content to Pages" workflow to finish successfully.
5. Verify:
   - `og:locale` present on sample product page;
   - single CSS query `?v=4f3bd2a49`;
   - WhatsApp share URL uses `sastamilaga.com`;
   - `assets/templates/global-pdp.html` script version;
   - live `/assets/js/global-pdp.js` and `/assets/js/checkout-pricing.js`;
   - live Suzuki Mehran product page shipping text and schema;
   - a representative free-delivery product above Rs 5,000;
   - basic product page HTTP 200 and self-canonical;
   - checkout page loads and cart totals still calculate.

## Alternative rollback by file

- Restore the previous product pages only: `git checkout 803c52396 -- p/`
- Restore the code files from commit `803c52396`: `assets/js/global-pdp.js`, `assets/js/checkout-pricing.js`, `app.js`, `assets/templates/global-pdp.html`, `workers/global-pdp/worker.js`, and related test/tool files.
- Restore the SEO hygiene tool: `git rm tools/fix-pdp-seo-hygiene.mjs`.

No product prices, product URLs, cart keys, payment gateways, order logic, customer accounts, authentication, inventory, or admin data were changed by these commits.

## Cache and timing notes

- Global PDP template cache: 300 seconds.
- Rendered global pages: `Cache-Control: public, max-age=120, s-maxage=600`.
- GitHub Pages deployment can take several minutes.
- Verify with a cache-busting query string after deployment or rollback.

## Audit worktree rollback

The audit worktree `D:\sastamilaga\sastamilaga\seo-audit-20261216` contains the reports. Do not delete it until the reports are copied or accepted. Do not reset or remove the dirty `live-site` or WordPress worktrees.

## Unchanged external issues

A rollback of these commits does not change the historical 9 November SEO collapse, the `robots.txt` incident already restored on 11 November, the Googlebot 403 crawl blocks, Search Console sitemap count lag, Merchant Center status, or Core Web Vitals. Those require separate approval and changes.
