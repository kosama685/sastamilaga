/* Product reviews on single product pages (p/*.html). Loaded by pdp-static.js after the page is rebuilt.
   Reads approved reviews and posts new ones to the WordPress bridge (wordpress/mu-plugins/sm-product-reviews.php).
   New reviews stay pending until the store approves them in WP admin, so nothing is shown before moderation. */
(function () {
  'use strict';
  var C = window.SM_CONFIG || {}, ENDPOINT = C.reviewsEndpoint || '';
  var pdp = document.querySelector('main .pdp'), buy = pdp && pdp.querySelector('.buy-panel');
  if (!ENDPOINT || !buy) return;
  var m = /\/([a-z0-9-]+)\.html$/.exec(location.pathname);
  if (!m) return;                                     /* only the generated product pages (p/<slug>.html) */
  var slug = m[1], opened = 0, busy = false;

  var STAR = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.6 6.1 20.8l1.2-6.5L2.5 9.7l6.6-.9z"/></svg>';
  function stars(n) { var s = ''; for (var i = 1; i <= 5; i++) s += '<span class="' + (i <= Math.round(n) ? 'on' : '') + '">' + STAR + '</span>'; return '<span class="sm-stars" aria-hidden="true">' + s + '</span>'; }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function api(path, opts) { return fetch(ENDPOINT + path, opts).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.message || 'Request failed'); return j; }); }); }

  /* ---- styles (scoped to these components) ---- */
  if (!document.getElementById('sm-reviews-css')) {
    var css = document.createElement('style'); css.id = 'sm-reviews-css';
    css.textContent =
      '.sm-rv-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .8rem;margin:.6rem 0;font-size:.92rem}' +
      '.sm-stars{display:inline-flex;gap:1px;color:#d1d5db;vertical-align:middle}.sm-stars .on{color:#f5a623}' +
      '.sm-rv-bar button,.sm-rv-form button[type=submit]{cursor:pointer;border:1px solid #111;background:#fff;color:#111;border-radius:8px;padding:.45rem .9rem;font-weight:600}' +
      '.sm-rv-form button[type=submit]{background:#111;color:#fff}.sm-rv-form button[type=submit]:disabled{opacity:.6;cursor:wait}' +
      '.sm-rv-dlg{border:0;border-radius:14px;padding:1.2rem;width:min(460px,calc(100vw - 2rem));box-shadow:0 20px 50px rgba(0,0,0,.3)}' +
      '.sm-rv-dlg::backdrop{background:rgba(0,0,0,.5)}.sm-rv-dlg h3{margin:0 0 .6rem}' +
      '.sm-rv-form{display:grid;gap:.6rem}.sm-rv-form label{display:grid;gap:.25rem;font-size:.9rem;font-weight:600}' +
      '.sm-rv-form input,.sm-rv-form textarea{font:inherit;font-weight:400;padding:.55rem .65rem;border:1px solid #cbd5e1;border-radius:8px;width:100%;box-sizing:border-box}' +
      '.sm-rv-form .sm-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
      '.sm-rv-rate{display:flex;flex-direction:row-reverse;justify-content:flex-end;gap:2px}.sm-rv-rate input{position:absolute;opacity:0;pointer-events:none}' +
      '.sm-rv-rate label{cursor:pointer;color:#d1d5db;font-size:1.7rem;line-height:1;font-weight:400}' +
      '.sm-rv-rate input:checked ~ label,.sm-rv-rate label:hover,.sm-rv-rate label:hover ~ label{color:#f5a623}' +
      '.sm-rv-rate input:focus-visible + label{outline:2px solid #111;border-radius:4px}' +
      '.sm-rv-msg{font-size:.9rem;margin:0;min-height:1.2em}.sm-rv-msg.err{color:#b91c1c}.sm-rv-msg.ok{color:#15803d}' +
      '.sm-rv-section{margin-top:1.2rem}.sm-rv-list{list-style:none;padding:0;margin:.5rem 0 0;display:grid;gap:.8rem}' +
      '.sm-rv-list li{border-top:1px solid #e5e7eb;padding-top:.7rem}.sm-rv-list b{display:block;margin:.25rem 0 .15rem}.sm-rv-list small{color:#6b7280}' +
      '.sm-rv-list p{margin:.3rem 0 0;white-space:pre-line}';
    document.head.appendChild(css);
  }

  /* ---- summary bar under the price ---- */
  var bar = el('<div class="sm-rv-bar"><span class="sm-rv-sum">Loading reviews…</span><button type="button" class="sm-rv-open">Write a review</button></div>');
  var anchor = buy.querySelector('.sm-trust') || buy.querySelector('.buy-actions');
  if (anchor) buy.insertBefore(bar, anchor);
  else buy.appendChild(bar);

  /* ---- review modal (native dialog: focus trap and Esc key built in) ---- */
  var dlg = el('<dialog class="sm-rv-dlg" aria-labelledby="sm-rv-h"><h3 id="sm-rv-h">Write a review</h3>' +
    '<form class="sm-rv-form" novalidate>' +
    '<label>Your name<input name="name" maxlength="60" required autocomplete="name"></label>' +
    '<fieldset style="border:0;padding:0;margin:0"><legend style="font-size:.9rem;font-weight:600;margin-bottom:.25rem">Your rating</legend>' +
    '<div class="sm-rv-rate">' +
    [5, 4, 3, 2, 1].map(function (n) { return '<input type="radio" id="sm-rv-s' + n + '" name="rating" value="' + n + '"><label for="sm-rv-s' + n + '" title="' + n + ' star' + (n > 1 ? 's' : '') + '">★</label>'; }).join('') +
    '</div></fieldset>' +
    '<label>Your review<textarea name="text" rows="4" maxlength="1000" required></textarea><span class="sm-rv-count" style="font-weight:400;color:#6b7280;font-size:.8rem">0 / 1000</span></label>' +
    '<label>Email (optional, never shown)<input name="email" type="email" maxlength="120" autocomplete="email"></label>' +
    '<label class="sm-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>' +
    '<p class="sm-rv-msg" role="status" aria-live="polite"></p>' +
    '<div style="display:flex;gap:.5rem;justify-content:flex-end"><button type="button" class="sm-rv-cancel">Cancel</button><button type="submit">Submit review</button></div>' +
    '</form></dialog>');
  document.body.appendChild(dlg);
  var form = dlg.querySelector('form'), msg = dlg.querySelector('.sm-rv-msg'), sub = form.querySelector('button[type=submit]'), text = form.elements.text;

  function say(t, cls) { msg.textContent = t; msg.className = 'sm-rv-msg ' + (cls || ''); }
  bar.querySelector('.sm-rv-open').addEventListener('click', function () {
    opened = Date.now(); say(''); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    form.elements.name.focus();
  });
  dlg.querySelector('.sm-rv-cancel').addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   /* click on the backdrop closes it */
  text.addEventListener('input', function () { dlg.querySelector('.sm-rv-count').textContent = text.value.length + ' / 1000'; });

  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    var f = form.elements, rating = (form.querySelector('input[name=rating]:checked') || {}).value;
    var name = f.name.value.trim(), body = f.text.value.trim(), email = f.email.value.trim();
    if (name.length < 2) return say('Please enter your name.', 'err');
    if (!rating) return say('Please choose a star rating.', 'err');
    if (body.length < 10) return say('Please write at least 10 characters about the product.', 'err');
    busy = true; sub.disabled = true; say('Sending…');
    api('/product-reviews', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug, name: name, rating: Number(rating), text: body, email: email, website: f.website.value, elapsed: Date.now() - opened })
    }).then(function () {
      say('Thank you! Your review was received and will appear after our team checks it.', 'ok');
      form.reset(); dlg.querySelector('.sm-rv-count').textContent = '0 / 1000';
    }).catch(function (err) {
      say(err.message && err.message !== 'Request failed' ? err.message : 'Could not send your review right now. Please try again or message us on WhatsApp.', 'err');
    }).then(function () { busy = false; sub.disabled = false; });
  });

  /* ---- approved reviews: summary + list ---- */
  var section = el('<section class="sm-rv-section" aria-labelledby="sm-rv-list-h"><h2 id="sm-rv-list-h" style="font-size:1.15rem;margin:0">Customer reviews</h2><div class="sm-rv-body"></div></section>');
  var tabs = pdp.parentNode.querySelector('.sm-tabs');
  if (tabs) tabs.parentNode.insertBefore(section, tabs.nextSibling); else pdp.parentNode.insertBefore(section, pdp.nextSibling);

  api('/product-reviews?slug=' + encodeURIComponent(slug)).then(function (d) {
    var sum = bar.querySelector('.sm-rv-sum');
    sum.innerHTML = d.count ? stars(d.average) + ' <b>' + d.average + '</b> / 5 · ' + d.count + (d.count === 1 ? ' review' : ' reviews') : 'No reviews yet. Be the first to review this product.';
    var body = section.querySelector('.sm-rv-body');
    if (!d.count) { body.innerHTML = '<p style="margin:.4rem 0 0;color:#6b7280">No reviews yet.</p>'; return; }
    var ul = document.createElement('ul'); ul.className = 'sm-rv-list';
    d.items.forEach(function (r) {
      var li = document.createElement('li');
      li.innerHTML = stars(r.rating) + '<b></b><small></small><p></p>';
      li.querySelector('b').textContent = r.name;
      li.querySelector('small').textContent = r.date;
      li.querySelector('p').textContent = r.text;
      ul.appendChild(li);
    });
    body.innerHTML = ''; body.appendChild(ul);
  }).catch(function () {
    bar.querySelector('.sm-rv-sum').textContent = 'Reviews are unavailable right now.';
  });
})();
