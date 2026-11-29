# Sasta Milaga Bridge (slice 1)

A standalone WordPress plugin that gives the static storefront a real API for
accounts. It is **not installed anywhere yet** and it does not change cart,
checkout, PayPal, shipping, search or catalogue code — it only adds routes.

## What is implemented here

| Route | Method | State |
|---|---|---|
| `/api/sm/v1/health` | GET | live |
| `/api/sm/v1/auth/register` | POST | live |
| `/api/sm/v1/auth/login` | POST | live |
| `/api/sm/v1/auth/refresh` | POST | live (rotating cookie) |
| `/api/sm/v1/auth/logout` | POST | live |
| `/api/sm/v1/auth/me` | GET | live (auth required) |
| `/rewards/*`, `/spin/*`, `/referrals/*`, `/share/*`, `/partner/*` | — | registered, answers `501` until slice 2 lands |

Tables created on activation: `sm_points_ledger`, `sm_referrals`,
`sm_referral_events`, `sm_spins`, `sm_partner_applications`, `sm_share_events`.
Nothing is written to them yet — they exist so slice 2 does not need a
migration on launch night.

## Install

1. Copy `bridge/` into `wp-content/plugins/sasta-bridge/`.
2. Define a secret in `wp-config.php`: `define( 'SM_JWT_SECRET', '…' );`
3. Activate **Sasta Milaga Bridge**.
4. Create the same-origin proxy so the storefront can call `/api/sm/v1/*`:
   Cloudflare Worker route or nginx `location /api/ { proxy_pass …; }`.
5. Smoke test:

```bash
curl -s https://sastamilaga.com/api/sm/v1/health
curl -s -X POST https://sastamilaga.com/api/sm/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com","password":"a-long-password","name":"Test"}'
```

## Client

`client/sm-bridge.js` exposes `window.SMBridge` with `login`, `register`, `me`,
`logout` and the slice-2 calls. Load it only on pages that need it:

```html
<script src="/assets/js/sm-bridge.js" defer></script>
```

Nothing is enabled until the storefront calls it; the existing buttons keep
working exactly as they do today.

## Not built yet (slice 2+)

- points ledger arithmetic and level rules
- referral attribution and payout approval
- spin-wheel prize draw with per-day lock
- partner application review flow
- share attribution
- CJ/quote proxy
- WooCommerce order webhooks that award and reverse points

## Verification status

PHP is not available in this environment, so these files have **not** been
linted or executed. Run `find bridge -name '*.php' -exec php -l {} \;` on the
server before activating, and test the five auth routes on staging first.
