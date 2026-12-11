// Sasta Milaga order intake backend.
// Version 3: durable Google Sheets storage, idempotency, email queue and recovery.
// Deploy as a Google Apps Script web app. Keep all secrets in Script Properties only.

var VERSION = 3;

var ORDER_HEADERS = ['Received At','Order ID','Idempotency Key','Payload Digest','Payload JSON','Kind','Customer Name','Email','Phone','WhatsApp','Country','State/Province','City','Postal Code','Delivery Address','Landmark','Product ID','SKU','CJ Product ID','CJ Variant ID','Product Variation','Quantity','Currency','Subtotal','Discount','Shipping Cost','Shipping Carrier','Estimated Delivery','Total','Payment Method','Payment Status','Transaction Reference','Order Status','Notification Status','WooCommerce Order ID','Synchronization Status','Customer Notes','Source Page','Last Updated'];

var ORDER_ITEM_HEADERS = ['Received At','Order ID','Line Number','Product ID','SKU','CJ Product ID','CJ Variant ID','Product Name','Variation','Quantity','Unit Price','Currency','Line Total','Notes'];

var CONTACT_HEADERS = ['Received At','Message ID','Name','Email','Phone','Subject','Message','Source Page','Status'];

var CUSTOMER_HEADERS = ['First Seen','Last Seen','Name','Email','Phone','WhatsApp','Country','City','Order Count','Notes'];

var NOTIFICATION_HEADERS = ['Created At','Queue ID','Order ID','Recipient Type','To','CC','Subject','Body Text','Body HTML','Status','Attempts','Next Retry At','Last Error','Updated At'];

var PAYMENT_HEADERS = ['Received At','Order ID','Payment Method','Payment Status','Transaction Reference','Currency','Amount','Verification Status','Verified At','Notes'];

var SYNC_HEADERS = ['Created At','Order ID','Target','Status','Attempts','Next Retry At','Last Error','WooCommerce Order ID','Updated At'];

var RECOVERY_HEADERS = ['Recovered At','Source','Source Reference','Order ID','Status','Notes'];

var AUDIT_HEADERS = ['Timestamp','Event','Actor','Order ID','Details'];

var ALLOWED_PAYMENT_METHODS = ['Cash on Delivery','Cash on Delivery (COD)','Bank Transfer','EasyPaisa','JazzCash','PayPal / Card','Quotation Request','COD'];
var PAYMENT_ALIASES = {'cod':'Cash on Delivery','cash_on_delivery':'Cash on Delivery','cash on delivery (cod)':'Cash on Delivery','paypallink':'PayPal / Card','paypal':'PayPal / Card','card':'PayPal / Card','bank_transfer':'Bank Transfer','easypaisa':'EasyPaisa','jazzcash':'JazzCash','quote':'Quotation Request','quotation':'Quotation Request','quotation request':'Quotation Request'};

var STORE_NAME = 'Sasta Milaga';
var STORE_URL = 'https://sastamilaga.com';

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function props() {
  return PropertiesService.getScriptProperties();
}

function cfg(key, fallback) {
  var value = props().getProperty(key);
  return value == null || value === '' ? fallback : value;
}

function db() {
  var id = cfg('SPREADSHEET_ID', '');
  if (!id) throw new Error('SPREADSHEET_ID is not configured');
  return SpreadsheetApp.openById(id);
}

function sheet(name, headers) {
  var ss = db();
  var s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.appendRow(headers);
    s.setFrozenRows(1);
  } else if (s.getLastRow() === 0) {
    s.appendRow(headers);
    s.setFrozenRows(1);
  }
  return s;
}

function ordersSheet() { return sheet('Orders', ORDER_HEADERS); }
function orderItemsSheet() { return sheet('Order Items', ORDER_ITEM_HEADERS); }
function contactsSheet() { return sheet('Contact Messages', CONTACT_HEADERS); }
function customersSheet() { return sheet('Customer Records', CUSTOMER_HEADERS); }
function notificationsSheet() { return sheet('Notification Queue', NOTIFICATION_HEADERS); }
function paymentsSheet() { return sheet('Payment Records', PAYMENT_HEADERS); }
function syncSheet() { return sheet('WooCommerce Sync', SYNC_HEADERS); }
function recoverySheet() { return sheet('Formspree Recovery', RECOVERY_HEADERS); }
function failedSheet() { return sheet('Failed Requests', ['Received At','Reason','Payload JSON','Source']); }
function auditSheet() { return sheet('Audit Logs', AUDIT_HEADERS); }

function safe(v) {
  v = String(v == null ? '' : v);
  return /^[ \t]*[=+\-@]/.test(v) ? "'" + v : v;
}

function digest(v) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v));
}

function constantTimeEqual(a, b) {
  a = String(a == null ? '' : a);
  b = String(b == null ? '' : b);
  var n = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) {
    n |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return n === 0;
}

function validEmail(v) {
  v = String(v == null ? '' : v).trim();
  return v.length > 0 && v.length <= 254 && /^[^ \t\r\n,;<>]+@[^ \t\r\n,;<>]+\.[^ \t\r\n,;<>]+$/.test(v);
}

function limitText(v, max) {
  v = String(v == null ? '' : v);
  if (v.length > max) throw new Error('Field too long');
  return v.trim();
}

function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nowIso() {
  return new Date().toISOString();
}

function parseBody(e) {
  if (!e || !e.postData || !e.postData.contents) return e && e.parameter ? e.parameter : {};
  var type = e.postData.type || '';
  if (/application\/json/i.test(type)) {
    try { return JSON.parse(e.postData.contents); } catch (err) { throw new Error('Invalid JSON'); }
  }
  return e.parameter || {};
}

function validateSubmission(p) {
  p = p || {};
  if (p._gotcha) throw new Error('Spam rejected');

  // Map storefront field names (app.js, order-page.js, cod-recovery.js) to canonical names.
  var aliases = {
    full_name: p.full_name || p.name || p.customer_name || '',
    address: p.address || p.delivery_address || '',
    state: p.state || p.province || '',
    postal_code: p.postal_code || p.zip || p.postcode || '',
    landmark: p.landmark || p.near_place || '',
    total: p.total || p.order_total || p.total_pkr || '',
    subtotal: p.subtotal || p.order_subtotal || p.subtotal_pkr || '',
    shipping_cost: p.shipping_cost || p.order_delivery || p.delivery || '',
    order_items: p.order_items || p.order_items_json || p.items || '',
    customer_notes: p.customer_notes || p.notes || p.delivery_instructions || p.message || '',
    source_page: p.source_page || p.page || p.source || '',
    cj_variant_id: p.cj_variant_id || p.variant_id || p.vid || '',
    transaction_reference: p.transaction_reference || p.payment_invoice || p.transactionId || ''
  };
  Object.keys(aliases).forEach(function (k) { if (!p[k]) p[k] = aliases[k]; });
  if (p.payment_method) {
    var pm = String(p.payment_method).toLowerCase();
    if (PAYMENT_ALIASES[pm]) p.payment_method = PAYMENT_ALIASES[pm];
  } else if (p.payment_preference) {
    var pp = String(p.payment_preference).toLowerCase();
    p.payment_method = PAYMENT_ALIASES[pp] || 'Quotation Request';
    if (!ALLOWED_PAYMENT_METHODS.indexOf(p.payment_method) && !PAYMENT_ALIASES[p.payment_method.toLowerCase()]) {
      if (p.payment_preference === 'cod') p.payment_method = 'Cash on Delivery';
      else if (p.payment_preference === 'paypal' || p.payment_preference === 'card') p.payment_method = 'PayPal / Card';
      else p.payment_method = 'Quotation Request';
    }
  }
  if (p.payment_method && PAYMENT_ALIASES[String(p.payment_method).toLowerCase()]) {
    p.payment_method = PAYMENT_ALIASES[String(p.payment_method).toLowerCase()];
  }
  if (!p.order_id && p.payment_invoice) p.order_id = p.payment_invoice;
  if (p.order_id && !/^SM-/i.test(p.order_id)) p.order_id = 'SM-' + p.order_id;

  var limits = {
    order_id: 80,
    idempotency_key: 120,
    full_name: 120,
    email: 254,
    phone: 40,
    whatsapp: 40,
    country: 100,
    state: 120,
    city: 120,
    postal_code: 30,
    address: 500,
    landmark: 200,
    product_id: 120,
    sku: 120,
    cj_product_id: 120,
    cj_variant_id: 120,
    variation: 200,
    quantity: 20,
    currency: 8,
    subtotal: 60,
    discount: 60,
    shipping_cost: 60,
    shipping_carrier: 120,
    estimated_delivery: 120,
    total: 60,
    payment_method: 80,
    transaction_reference: 120,
    customer_notes: 2000,
    source_page: 500,
    order_items: 20000
  };

  var q = {};
  Object.keys(limits).forEach(function (k) {
    if (p[k] != null) {
      if (typeof p[k] !== 'string' && typeof p[k] !== 'number' && typeof p[k] !== 'boolean') throw new Error('Invalid field type');
      q[k] = limitText(p[k], limits[k]);
    } else {
      q[k] = '';
    }
  });

  q.kind = (String(p.kind || 'order').toLowerCase() === 'contact') ? 'contact' : 'order';
  q.order_id = q.order_id || ('SM-' + new Date().getTime().toString(36).toUpperCase());
  if (!/^SM-[A-Z0-9_-]{4,80}$/i.test(q.order_id)) throw new Error('Invalid order ID');

  q.idempotency_key = q.idempotency_key || q.order_id;
  if (!q.idempotency_key) throw new Error('Missing idempotency key');

  if (!q.full_name) throw new Error('Missing customer name');
  if (q.email && !validEmail(q.email)) throw new Error('Invalid email');

  if (q.kind === 'contact') {
    if (!q.email && !q.phone) throw new Error('Missing contact method');
    if (!q.customer_notes && !p.message) throw new Error('Missing message');
    if (p.message) q.customer_notes = limitText(p.message, 4000);
  } else {
    if (!q.phone) throw new Error('Missing phone');
    if (!q.address) throw new Error('Missing address');
    if (!q.order_items && !q.product_id) throw new Error('Missing order items');
    if (q.quantity && (isNaN(Number(q.quantity)) || Number(q.quantity) < 1 || Number(q.quantity) > 999)) throw new Error('Invalid quantity');
    if (q.payment_method && ALLOWED_PAYMENT_METHODS.indexOf(q.payment_method) === -1) throw new Error('Invalid payment method');
  }

  if (q.phone && !/^[0-9+()\-.\s]{6,40}$/.test(q.phone)) throw new Error('Invalid phone');
  if (q.whatsapp && !/^[0-9+()\-.\s]{6,40}$/.test(q.whatsapp)) throw new Error('Invalid WhatsApp');

  return q;
}

function parseItems(q) {
  var items = [];
  if (q.order_items) {
    try {
      var parsed = JSON.parse(q.order_items);
      if (Array.isArray(parsed)) {
        parsed.forEach(function (item, index) {
          items.push(normalizeItem(item, index, q));
        });
        return items;
      }
    } catch (e) {}
    // Legacy text fallback: store as one descriptive line.
    items.push({
      line: 1,
      product_id: q.product_id,
      sku: q.sku,
      cj_product_id: q.cj_product_id,
      cj_variant_id: q.cj_variant_id,
      name: q.product_id || 'Order item',
      variation: q.variation,
      quantity: Number(q.quantity || 1) || 1,
      unit_price: q.total,
      currency: q.currency,
      line_total: q.total,
      notes: q.order_items
    });
  }
  if (!items.length && q.product_id) {
    items.push(normalizeItem({
      product_id: q.product_id,
      sku: q.sku,
      cj_product_id: q.cj_product_id,
      cj_variant_id: q.cj_variant_id,
      name: q.product_id,
      variation: q.variation,
      quantity: q.quantity || 1,
      unit_price: q.total,
      currency: q.currency,
      line_total: q.total
    }, 0, q));
  }
  return items;
}

function normalizeItem(item, index, q) {
  item = item || {};
  return {
    line: index + 1,
    product_id: safe(limitText(item.product_id || q.product_id || '', 120)),
    sku: safe(limitText(item.sku || q.sku || '', 120)),
    cj_product_id: safe(limitText(item.cj_product_id || q.cj_product_id || '', 120)),
    cj_variant_id: safe(limitText(item.cj_variant_id || q.cj_variant_id || '', 120)),
    name: safe(limitText(item.name || item.product_name || q.product_id || 'Order item', 200)),
    variation: safe(limitText(item.variation || q.variation || '', 200)),
    quantity: Math.max(1, Math.min(999, Number(item.quantity || q.quantity || 1) || 1)),
    unit_price: safe(limitText(item.unit_price || '', 60)),
    currency: safe(limitText(item.currency || q.currency || '', 8)),
    line_total: safe(limitText(item.line_total || '', 60)),
    notes: safe(limitText(item.notes || '', 500))
  };
}

function saveCustomer(q) {
  var s = customersSheet();
  var emailValue = q.email || '';
  var phoneValue = q.phone || '';
  var rows = s.getLastRow();
  var found = null;
  if (rows > 1) {
    if (emailValue) {
      found = s.getRange(2, 4, rows - 1, 1).createTextFinder(emailValue).matchEntireCell(true).findNext();
    }
    if (!found && phoneValue) {
      found = s.getRange(2, 5, rows - 1, 1).createTextFinder(phoneValue).matchEntireCell(true).findNext();
    }
  }
  var now = new Date();
  if (found) {
    var r = found.getRow();
    s.getRange(r, 2).setValue(now);
    s.getRange(r, 3).setValue(safe(q.full_name));
    s.getRange(r, 6).setValue(safe(q.whatsapp || phoneValue));
    s.getRange(r, 7).setValue(safe(q.country));
    s.getRange(r, 8).setValue(safe(q.city));
    s.getRange(r, 9).setValue((Number(s.getRange(r, 9).getValue()) || 0) + 1);
  } else {
    s.appendRow([
      now, now, safe(q.full_name), safe(emailValue), safe(phoneValue), safe(q.whatsapp || phoneValue),
      safe(q.country), safe(q.city), 1, ''
    ]);
  }
}

function audit(event, orderId, details) {
  try {
    auditSheet().appendRow([new Date(), safe(event), 'system', safe(orderId || ''), safe(details || '')]);
  } catch (e) {}
}

function queueNotifications(orderId, q, duplicate) {
  if (duplicate) return;
  var s = notificationsSheet();
  var adminTo = cfg('NOTIFY_EMAIL', 'kosama685@gmail.com');
  var cc = cfg('CC_EMAIL', 'kosama685@gmail.com');
  if (cc.toLowerCase() === adminTo.toLowerCase()) cc = '';
  var customerEnabled = cfg('CUSTOMER_CONFIRMATION_ENABLED', 'true') === 'true';

  var adminSubject = '[' + STORE_NAME + '] New Order Request — ' + orderId;
  var adminBody = 'New order request received.\n\n' + orderText(q);
  var adminHtml = '<h2>New order request</h2><pre style="white-space:pre-wrap;font-family:inherit;">' + escapeHtml(orderText(q)) + '</pre>';

  s.appendRow([
    new Date(), Utilities.getUuid(), orderId, 'admin', safe(adminTo), safe(cc), safe(adminSubject),
    safe(adminBody), safe(adminHtml), 'pending', 0, 0, '', new Date()
  ]);

  if (customerEnabled && q.email && validEmail(q.email)) {
    var customerSubject = STORE_NAME + ' — We Received Your Order #' + orderId;
    var customerBody = 'Hello ' + q.full_name + ',\n\nWe received your order request. This is not a payment or final order confirmation. Our team will contact you shortly.\n\nOrder reference: ' + orderId + '\n\n' + orderText(q);
    var customerHtml = '<h2>We received your order request</h2><p>Hello ' + escapeHtml(q.full_name) + ',</p><p>We received your order request. This is not a payment or final order confirmation.</p><pre style="white-space:pre-wrap;font-family:inherit;">' + escapeHtml(orderText(q)) + '</pre>';
    var customerCc = '';
    s.appendRow([
      new Date(), Utilities.getUuid(), orderId, 'customer', safe(q.email), safe(customerCc), safe(customerSubject),
      safe(customerBody), safe(customerHtml), 'pending', 0, 0, '', new Date()
    ]);
  }
}

function orderText(q) {
  var keys = Object.keys(q).sort();
  return keys.map(function (k) { return k + ': ' + q[k]; }).join('\n');
}

function saveOrder(q) {
  var orderId = q.order_id;
  var items = parseItems(q);
  var ss = ordersSheet();
  var rows = ss.getLastRow();
  var existing = null;
  if (rows > 1) {
    existing = ss.getRange(2, 2, rows - 1, 1).createTextFinder(orderId).matchEntireCell(true).findNext();
  }
  var digestValue = digest(JSON.stringify(q));
  var now = new Date();

  if (existing) {
    var row = existing.getRow();
    var storedDigest = ss.getRange(row, 4).getValue();
    if (String(storedDigest) !== digestValue) {
      throw new Error('Idempotency conflict');
    }
    return { orderId: orderId, duplicate: true };
  }

  var idempotencyKey = q.idempotency_key || orderId;
  // Check for conflicting payload under the same idempotency key.
  if (rows > 1) {
    var idempotencyRange = ss.getRange(2, 3, rows - 1, 2);
    var values = idempotencyRange.getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0]) === idempotencyKey && String(values[i][1]) !== digestValue) {
        throw new Error('Idempotency conflict');
      }
    }
  }

  ss.appendRow([
    now, safe(orderId), safe(idempotencyKey), safe(digestValue), safe(JSON.stringify(q)), safe(q.kind),
    safe(q.full_name), safe(q.email), safe(q.phone), safe(q.whatsapp), safe(q.country), safe(q.state),
    safe(q.city), safe(q.postal_code), safe(q.address), safe(q.landmark), safe(q.product_id), safe(q.sku),
    safe(q.cj_product_id), safe(q.cj_variant_id), safe(q.variation), safe(q.quantity || ''), safe(q.currency),
    safe(q.subtotal), safe(q.discount), safe(q.shipping_cost), safe(q.shipping_carrier), safe(q.estimated_delivery),
    safe(q.total), safe(q.payment_method), safe(q.payment_method === 'PayPal / Card' ? 'pending' : 'not_required'),
    safe(q.transaction_reference), 'received', 'pending', '', 'pending', safe(q.customer_notes), safe(q.source_page), now
  ]);

  // Save line items.
  var itemSheet = orderItemsSheet();
  items.forEach(function (item) {
    itemSheet.appendRow([
      now, safe(orderId), item.line, safe(item.product_id), safe(item.sku), safe(item.cj_product_id),
      safe(item.cj_variant_id), safe(item.name), safe(item.variation), item.quantity, safe(item.unit_price),
      safe(item.currency), safe(item.line_total), safe(item.notes)
    ]);
  });

  // Payment record.
  paymentsSheet().appendRow([
    now, safe(orderId), safe(q.payment_method), safe(q.payment_method === 'PayPal / Card' ? 'pending' : 'not_required'),
    safe(q.transaction_reference), safe(q.currency), safe(q.total), 'not_verified', '', safe(q.customer_notes)
  ]);

  // WooCommerce sync queue.
  syncSheet().appendRow([
    now, safe(orderId), 'woocommerce', 'pending', 0, 0, '', '', now
  ]);

  saveCustomer(q);
  queueNotifications(orderId, q, false);
  audit('order_received', orderId, 'Order stored');

  return { orderId: orderId, duplicate: false };
}

function saveContact(q) {
  var messageId = 'MSG-' + new Date().getTime().toString(36).toUpperCase();
  contactsSheet().appendRow([
    new Date(), safe(messageId), safe(q.full_name), safe(q.email), safe(q.phone), safe(q.subject || ''),
    safe(q.customer_notes || q.message || ''), safe(q.source_page), 'received'
  ]);
  audit('contact_received', messageId, 'Contact message stored');
  return { messageId: messageId };
}

function processNotificationQueue() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ok: false, error: 'locked' };
  try {
    var s = notificationsSheet();
    var last = s.getLastRow();
    if (last < 2) return { ok: true, processed: 0 };
    var rows = s.getRange(2, 1, last - 1, NOTIFICATION_HEADERS.length).getValues();
    var now = Date.now();
    var processed = 0;
    for (var i = 0; i < rows.length && processed < 20; i++) {
      var row = rows[i];
      var status = String(row[9] || '');
      if (status !== 'pending' && status !== 'retry') continue;
      var nextRetry = Number(row[11] || 0);
      if (nextRetry > now) continue;

      var to = String(row[4] || '').trim();
      var cc = String(row[5] || '').trim();
      var subject = String(row[6] || '');
      var bodyText = String(row[7] || '');
      var bodyHtml = String(row[8] || '');
      var attempts = Number(row[10] || 0);

      if (!validEmail(to) || (cc && !validEmail(cc))) {
        s.getRange(i + 2, 10).setValue('review');
        s.getRange(i + 2, 12).setValue(now + (24 * 60 * 60 * 1000));
        s.getRange(i + 2, 13).setValue('Invalid recipient');
        s.getRange(i + 2, 14).setValue(new Date());
        continue;
      }

      var quotaNeeded = cc ? 2 : 1;
      if (MailApp.getRemainingDailyQuota() < quotaNeeded) {
        return { ok: true, processed: processed, stopped: 'quota' };
      }

      var orderId = String(row[2] || '');
      var msg = { to: to, subject: subject, body: bodyText };
      if (cc) msg.cc = cc;
      if (bodyHtml) msg.htmlBody = bodyHtml;

      s.getRange(i + 2, 10).setValue('sending');
      s.getRange(i + 2, 14).setValue(new Date());
      SpreadsheetApp.flush();

      try {
        MailApp.sendEmail(msg);
        s.getRange(i + 2, 10).setValue('accepted_by_mail_provider');
        s.getRange(i + 2, 13).setValue('');
        s.getRange(i + 2, 14).setValue(new Date());
        if (orderId) updateOrderNotificationStatus(orderId, 'accepted_by_mail_provider');
      } catch (err) {
        attempts += 1;
        var delay = Math.min(60 * 60 * 1000, Math.pow(2, attempts) * 60 * 1000);
        s.getRange(i + 2, 10).setValue(attempts >= 5 ? 'review' : 'retry');
        s.getRange(i + 2, 11).setValue(attempts);
        s.getRange(i + 2, 12).setValue(now + delay);
        s.getRange(i + 2, 13).setValue(String(err).slice(0, 500));
        s.getRange(i + 2, 14).setValue(new Date());
        if (orderId && attempts >= 5) updateOrderNotificationStatus(orderId, 'failed');
      }
      processed++;
    }
    return { ok: true, processed: processed };
  } finally {
    lock.releaseLock();
  }
}

function updateOrderNotificationStatus(orderId, status) {
  try {
    var s = ordersSheet();
    var rows = s.getLastRow();
    if (rows < 2) return;
    var found = s.getRange(2, 2, rows - 1, 1).createTextFinder(orderId).matchEntireCell(true).findNext();
    if (found) {
      s.getRange(found.getRow(), 34).setValue(status);
      s.getRange(found.getRow(), 39).setValue(new Date());
    }
  } catch (e) {}
}

function doGet(e) {
  e = e || {};
  var params = e.parameter || {};
  if (params.health === '1') {
    return out({
      ok: true,
      service: 'sasta-milaga-orders',
      version: VERSION,
      config: {
        spreadsheet: !!cfg('SPREADSHEET_ID', ''),
        notify: !!cfg('NOTIFY_EMAIL', ''),
        customerConfirmation: cfg('CUSTOMER_CONFIRMATION_ENABLED', 'true') === 'true'
      }
    });
  }
  return out({ ok: true, service: 'sasta-milaga-orders', version: VERSION });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var held = false;
  try {
    if (!e || !e.postData || !e.postData.contents) {
      if (e && e.parameter) {
        // Allow URL-encoded posts without postData.contents.
      } else {
        return out({ ok: false, error: 'invalid_request' });
      }
    }
    if (e.postData && e.postData.contents && e.postData.contents.length > 50000) {
      return out({ ok: false, error: 'request_too_large' });
    }

    var p;
    try {
      p = parseBody(e);
    } catch (err) {
      return out({ ok: false, error: 'invalid_json' });
    }

    var token = cfg('ORDER_TOKEN', '');
    if (!token || token.length < 32) return out({ ok: false, error: 'server_not_configured' });
    if (!constantTimeEqual(token, p.server_token || p.sheet_token || '')) {
      return out({ ok: false, error: 'unauthorized' });
    }

    var q;
    try {
      q = validateSubmission(p);
    } catch (err) {
      try { failedSheet().appendRow([new Date(), safe(String(err)), safe(JSON.stringify(p)), 'validation']); } catch (x) {}
      return out({ ok: false, error: 'invalid_submission', message: String(err) });
    }

    lock.waitLock(25000);
    held = true;

    var payloadDigest = digest(JSON.stringify(q));
    var orders = ordersSheet();
    var rows = orders.getLastRow();
    var existing = null;
    if (rows > 1) {
      existing = orders.getRange(2, 2, rows - 1, 1).createTextFinder(q.order_id).matchEntireCell(true).findNext();
    }

    if (existing) {
      var existingRow = existing.getRow();
      var storedDigest = String(orders.getRange(existingRow, 4).getValue() || '');
      if (storedDigest && storedDigest !== payloadDigest) {
        audit('idempotency_conflict', q.order_id, 'Same order ID with different payload');
        return out({ ok: false, error: 'idempotency_conflict' });
      }
      audit('duplicate_submission', q.order_id, 'Duplicate request ignored');
      return out({
        ok: true,
        received: true,
        duplicate: true,
        order_id: q.order_id,
        order_status: 'received',
        payment_status: String(orders.getRange(existingRow, 31).getValue() || 'received'),
        notification_status: String(orders.getRange(existingRow, 34).getValue() || 'pending'),
        synchronization_status: String(orders.getRange(existingRow, 36).getValue() || 'pending')
      });
    }

    // Idempotency key conflict check.
    if (rows > 1) {
      var idempotencyValues = orders.getRange(2, 3, rows - 1, 2).getValues();
      for (var i = 0; i < idempotencyValues.length; i++) {
        if (String(idempotencyValues[i][0]) === q.idempotency_key && String(idempotencyValues[i][1]) !== payloadDigest) {
          audit('idempotency_conflict', q.order_id, 'Same idempotency key with different payload');
          return out({ ok: false, error: 'idempotency_conflict' });
        }
      }
    }

    var result;
    if (q.kind === 'contact') {
      var contactResult = saveContact(q);
      result = { orderId: contactResult.messageId, duplicate: false, kind: 'contact' };
    } else {
      result = saveOrder(q);
    }

    return out({
      ok: true,
      received: true,
      duplicate: result.duplicate,
      order_id: result.orderId,
      order_status: 'received',
      payment_status: q.kind === 'contact' ? 'not_applicable' : (q.payment_method === 'PayPal / Card' ? 'pending' : 'not_required'),
      notification_status: 'pending',
      synchronization_status: q.kind === 'contact' ? 'not_applicable' : 'pending'
    });
  } catch (err) {
    try { failedSheet().appendRow([new Date(), safe(String(err)), safe(JSON.stringify(p || {})), 'server']); } catch (x) {}
    audit('server_error', '', String(err));
    return out({ ok: false, error: 'temporarily_unavailable', message: String(err) });
  } finally {
    if (held) lock.releaseLock();
  }
}

function checkSystemHealth() {
  try {
    var s = ordersSheet();
    return {
      ok: true,
      version: VERSION,
      spreadsheet: true,
      orders: Math.max(0, s.getLastRow() - 1),
      timestamp: nowIso()
    };
  } catch (err) {
    return { ok: false, version: VERSION, error: String(err) };
  }
}

function initializeSystem() {
  ordersSheet();
  orderItemsSheet();
  contactsSheet();
  customersSheet();
  notificationsSheet();
  paymentsSheet();
  syncSheet();
  recoverySheet();
  failedSheet();
  auditSheet();

  var triggers = ScriptApp.getProjectTriggers();
  var hasQueue = triggers.some(function (t) { return t.getHandlerFunction() === 'processNotificationQueue'; });
  if (!hasQueue) {
    ScriptApp.newTrigger('processNotificationQueue').timeBased().everyMinutes(5).create();
  }
  audit('system_initialized', '', 'Sheets and triggers initialized');
  return { ok: true, version: VERSION };
}
