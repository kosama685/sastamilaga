# Google Apps Script orders — current setup and checks

Updated 12 Dec 2026.

## What is fixed

- The live order route is: browser → Cloudflare Worker `sastamilaga-order-intake` → Apps Script web app.
- The previous `{"ok":false,"error":"unauthorized"}` came from a token mismatch. The Cloudflare secret `ORDER_TOKEN` now holds the same value as the Apps Script property `ORDER_TOKEN`.
- Test order `SM-DIAGNOSTIC-20261212-1` returned `ok: true, order_status: received`.
- Formspree fallback (`xwvzzjdl`) still returns `{"next":"/thanks","ok":true}`.
- A repeat of the same order ID with a different body returns `idempotency_conflict`. This is correct: it stops a double save.

## Script Properties (Apps Script → Project Settings)

| Property | Value |
| --- | --- |
| `SPREADSHEET_ID` | `1hKMX6zbOOk9pdkkztEQvPMqcXsflIanqqv8LCyvuAMw` |
| `ORDER_TOKEN` | must equal the Cloudflare secret `ORDER_TOKEN` |
| `NOTIFY_EMAIL` | `usamaestonia@gmail.com` |
| `CC_EMAIL` | `kosama685@gmail.com` |
| `CUSTOMER_CONFIRMATION_ENABLED` | `true` to send the buyer a copy, `false` to stay silent |

`CC_EMAIL` is currently `usamaestonia@gmail.com`. Change it to `kosama685@gmail.com` to get the copy on the second address.
`CUSTOMER_CONFIRMATION_ENABLED` is currently `false`, so buyers get no confirmation email.

## Deploy the current code (needed for contact messages)

The live deployment answers `version: "2.1"`. That version saves orders, but it rejects contact messages with `invalid_reference_or_name`. The repository file `apps-script/Code.gs` is the newer version and handles both orders and contact messages, plus the retry queue.

1. Open the project. Paste all of `apps-script/Code.gs` into `Code.gs`.
2. Save. Run `initializeSystem` once and approve the permissions.
3. Deploy → Manage deployments → edit the active deployment → Version: **New version** → Deploy.
4. Keep the same web app URL and access "Anyone".
5. Check `GET .../exec?health=1`. It must answer `version` 3.

## Check one order end to end

1. Open `https://sastamilaga.com/order/`, fill the form and submit.
2. The page must say the order was received, not just "sent".
3. Open the Sheet. The row must be on the `Orders` tab, and its items on `Order Items`.
4. Open Apps Script → Executions. There must be a `doPost` run with no error.
5. Check the `Notification Queue` tab. Email rows move from `pending` to `sent`.

## Contact messages

The contact form fails on the live 2.1 deployment. After the deploy above, a contact post returns `ok: true` and writes to `Contact Messages`.

## WordPress COD bridge

`POST https://sastamilaga.com/wp-json/sm/v1/cod-order` still answers 404. The plugin `sm-cod-orders` is not active. The storefront does not need it: checkout uses the Cloudflare proxy first and Formspree second. Activate the plugin only if you want the WordPress order list as a second copy.
