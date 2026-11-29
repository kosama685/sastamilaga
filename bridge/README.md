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

---

## Slice 2 — rewards, referrals, spin, partners, orders

Files added: `includes/class-ledger.php`, `class-referrals.php`, `class-spin.php`,
`class-partners.php`, `class-orders.php`, `tests/smoke.php`. The client gained
`rewards`, `history`, `spinConfig`, `spin`, `referrals`, `share`, `partnerStatus`
and `prefetch`.

| Route | Slice | Notes |
|---|---|---|
| `GET /sm/v1/rewards/summary` | 2 | balance, level, next level gap |
| `GET /sm/v1/rewards/history` | 2 | cursor pagination, 20/page |
| `GET /sm/v1/spin/config` | 2 | segments and spins left; weights are never sent |
| `POST /sm/v1/spin/claim` | 2 | server draws the prize, DB unique key blocks a double spin |
| `GET /sm/v1/referrals/summary` | 2 | code, share link, joins, pending, credited |
| `POST /sm/v1/share/claim` | 2 | issues an opaque token; credit only on conversion |
| `POST /sm/v1/partner/apply` | 2 | one open application per user |
| `GET /sm/v1/partner/status` | 2 | state + what happens next |

### Rules the server enforces

- Points are the sum of `wp_sm_points_ledger`. There is no balance column to drift.
- A replay of the same event returns the original row (`idempotency_key` UNIQUE).
- Concurrent credits for one user serialise on a MySQL advisory lock.
- Points accrue on **goods subtotal only** — never shipping, never fees.
- Referral credit fires only when the invitee's first order reaches `completed`.
- Spin is one row per `(user, channel, day)` enforced by the database.
- Partner approval is a role change made by a human, not by an API call.

### Smoke test (no WordPress needed)

    php bridge/tests/smoke.php

25 checks: level thresholds, points maths, redemption caps, weighted spin
boundaries, a 200k-draw distribution check, and referral-code uniqueness.

### Staging checklist before merge

1. `php -l` every file (all pass on PHP 8.1).
2. Activate on a WordPress staging site with WooCommerce.
3. Register with a referral code; complete an order; confirm the referrer is paid once.
4. Refund that order; confirm the reversal row appears and the balance drops.
5. Spin twice in one day, from two tabs; confirm one credit and one `409`.
6. Approve a partner via `wp eval 'SM_Bridge_Partners::approve(1,1);'`.
7. Confirm the storefront cart, checkout, PayPal, shipping and CJ fetching are unchanged.
