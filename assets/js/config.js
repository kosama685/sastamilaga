/* Sasta Milaga site settings (public values only – never put secrets in this file).
   paypalClientId: your PayPal REST app *Client ID* (Live). It is public by design.
     Get it at https://developer.paypal.com/dashboard/applications/live → your app → Client ID.
     Leave empty to hide the PayPal option; cash on delivery and bank transfer still work.
   paypalCurrency: PayPal does not accept PKR, so the PKR total is converted with the
     live rate from https://open.er-api.com at checkout and shown to the customer first. */
window.SM_CONFIG = {
  paypalClientId: '',
  paypalCurrency: 'USD',
  /* PayPal payment-link checkout (works on GitHub Pages, no API keys): buyers pay this PayPal account by PayPal
     or debit/credit card. Orders are recorded first; check the payment in PayPal before dispatch. */
  paypalEmail: 'osamakhancv@gmail.com',
  /* URL of the deployed PayPal Worker (workers/paypal), e.g. 'https://sastamilaga-paypal.<account>.workers.dev'.
     PayPal stays hidden until both paypalClientId and paypalWorker are set. */
  paypalWorker: '',
  // Native wallets require an approved account and the independently verified same-origin wallet order service.
  // This flag is deliberately off; do not enable until the documented service and sandbox/live gates pass.
  walletCheckoutEnabled: false,
  walletClientId: '', // Public REST client ID only; never a client secret.
  walletEnvironment: 'sandbox',
  /* URL of the deployed CJ shipping Worker (workers/cj-shipping), e.g. 'https://sastamilaga-cj-shipping.<account>.workers.dev'.
     When set, global product pages show live supplier shipping prices. The CJ key stays in Cloudflare. */
  /* Flat shipping for global (CJ) items: USD per global product line, any destination and quantity. Live supplier quotes were unreliable.
     Set to 0 to go back to live supplier quotes everywhere. Pricing of the item itself is unchanged. */
  globalFlatShippingUSD: 10,
  /* Server-side currency and totals (wordpress/mu-plugins/sm-currency.php). Empty until that file is installed on the WordPress host; then set
     currencyApi: '/wp-json/sm/v1/currency' and orderTotalApi: '/wp-json/sm/v1/order-total'. */
  currencyApi: '',
  orderTotalApi: '',
  cjShippingWorker: 'https://sastamilaga-cj-shipping.usamaestonia.workers.dev',
  /* WordPress store REST API (global-dropshipping-commerce plugin). Public, read-only: live CJ options (variations) with the store's own prices. The CJ key stays on the WordPress server. */
  wpApi: 'https://sastamilaga.com/wp-json/gdcs/v1',
  /* Variation photos: the store's options list has names, SKUs and prices but no photos. This Worker returns each variant's own photo (read-only, CJ key stays on the Worker). */
  cjImageWorker: 'https://sastamilaga-cj-shipping.usamaestonia.workers.dev',
  /* Secure order API (Cloudflare Worker -> Google Apps Script). This is the primary order receiver when configured.
     The ORDER_TOKEN stays in Cloudflare and is never placed in this file. */
  orderApi: 'https://sastamilaga-order-intake.usamaestonia.workers.dev',
  /* Google Sheets order log (apps-script/Code.gs). sheetEndpoint may point to the secure orderApi above.
     sheetToken must stay empty in the browser; the proxy adds it. */
  sheetEndpoint: 'https://sastamilaga-order-intake.usamaestonia.workers.dev',
  sheetToken: '',
  /* WordPress COD receiver (sm-cod-orders plugin): https://YOUR-WP-DOMAIN/wp-json/sm/v1/cod-order. When set, the order is saved there first; Formspree is a backup copy. */
  codEndpoint: 'https://sastamilaga.com/wp-json/sm/v1/cod-order',
  orderEndpoint: 'https://formspree.io/f/xwvzzjdl',
  whatsapp: '923343582295',
  deliveryFee: 250,
  freeDeliveryFrom: 5000,
  /* Product reviews (wordpress/mu-plugins/sm-product-reviews.php): new reviews wait for approval in WP admin. */
  reviewsEndpoint: 'https://sastamilaga.com/wp-json/sm/v1',
  /* true = Live TV lists channels from data/livetv/channels.js (a full snapshot of the approved sltv list)
     instead of the WordPress API. Turn on only after that file has been built from all pages. */
  liveTvEpgDirectory: 'https://iptv-org.github.io/api/guides.json',
  liveTvPlaylist: '/data/livetv/playlist.m3u',
  liveTvSnapshot: true   /* data/livetv/channels.js = Free-TV/IPTV playlist, rebuilt daily by tools/build-livetv.mjs */
};
