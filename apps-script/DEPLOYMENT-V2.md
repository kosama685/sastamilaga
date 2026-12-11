# Durable intake v2 — deployment gate

This branch is not ready for production cutover. Existing Orders and Order Items sheets are not overwritten; new submissions use Intake v2. The payload currently supports legacy text items, not authoritative structured line items. Do not replace the live deployment until migration and integration tests pass.

Configure Script Properties privately: SPREADSHEET_ID, ORDER_TOKEN (at least 32 random characters, server-only), NOTIFY_EMAIL, CC_EMAIL (kosama685@gmail.com), CUSTOMER_CONFIRMATION_ENABLED (true only after abuse protection is verified). Run initializeSystem as owner, authorize scopes, deploy a separate test web app. Verify GET version 2 and authenticated POST using synthetic records. Do not place ORDER_TOKEN in browser config.

Mail quota exhaustion leaves notifications pending. Ambiguous send results enter review rather than automatically duplicating messages. The owner must reconcile review and sending_review statuses manually before resetting to pending. Automated bounded retry and monitoring are outstanding.

Before cutover: implement authenticated Cloudflare proxy with server-verified bot protection and rate limits; map every active checkout payload without losing fields; validate totals and variants; verify WooCommerce idempotent sync, payment reconciliation, structured line items, notification templates and tests. Recover the two Formspree over-limit records through authorized dashboard export. Do not enable fallback until quota and reconciliation are verified.

Rollback: leave production config unchanged until all gates pass. Retain old deployment and private ledger, never delete accepted records. No real payments or supplier orders in tests.
