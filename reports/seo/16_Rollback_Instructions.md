# Rollback Instructions

No production code or configuration has been changed by this audit; no production rollback is needed.

Audit-only rollback:
1. Preserve existing unrelated worktrees and dirty state.
2. To discard only this audit work, remove worktree `D:\sastamilaga\sastamilaga\seo-audit-20261216` after confirming no desired report files are needed, then remove branch `seo-audit-20261216`. Do not remove or reset `live-site` or WordPress checkout.
3. Reports include the read-only shipping audit output at `reports/seo/local-shipping-parity.json`.

Future production change requirements:
- Create a separate branch/PR from the confirmed active deployment source.
- Save current sitemap/feed/schema artifacts before generation.
- Publish new sitemap shards/index atomically and retain last known-good index.
- Preserve existing product URL, canonical, payment, checkout, order receiver, authentication and inventory flows.
- Roll back by restoring the prior source release and sitemap/feed artifact set; verify a representative product page and checkout totals before/after rollback.
- Do not apply schema/feed shipping changes until real checkout tariff, threshold inclusivity, destination and exceptions are signed off/verified.


## 2026-12-16 Checkout fix rollback

If the checkout-resilience deployment causes a regression, revert the single fix commit on the clean branch/worktree (or redeploy the previous main commit). Files changed in that commit: `assets/js/global-pdp.js`, `assets/js/checkout-pricing.js`, `app.js`, `assets/templates/global-pdp.html`, `workers/global-pdp/worker.js`, relevant `tools/*.test.mjs`, `tools/audit-local-shipping-parity.mjs`, new `tools/fix-local-shipping-parity.mjs`, and static `p/*.html` shipping schema/fact updates.

Because the static product page change touches 20,157 files, rollback by restoring the previous commit for `p/` is atomic (`git checkout <previous-main-sha> -- p/`). The product prices, product URLs, cart keys, payment and order logic were not changed.
