/* Sasta Milaga — customer bridge client.
 * One object: window.SMBridge. It is the only thing the static shells (/login/, /register/,
 * /refer/, /partner/, /resale/, /dropshipping/) call, so the WordPress plugin can change
 * shape without the pages changing.
 *
 * Contract (namespace is discovered, see resolve()):
 *   GET  <ns>/session                       -> { loggedIn, userId, nonce }
 *   GET  <ns>/rewards/summary               -> { points, lifetimeEarned, lifetimeSpent, tier, referralCount }
 *   GET  <ns>/rewards/history?page&per_page -> { items, total, pages }
 *   GET  <ns>/spin/config                   -> { segments, dailyLimit, claimedToday, nextSpinAt }
 *   POST <ns>/spin/claim                    -> { prize, ledgerId }
 *   GET  <ns>/referrals/summary             -> { code, shareToken, invited, paid, pending, paysOnFirstOrder }
 *   POST <ns>/share/claim                   -> { attributed, referralId }
 *   POST <ns>/partner/apply                 -> { applicationId, status }
 *   GET  <ns>/partner/status                -> { status, appliedAt, program }
 */
(function (window, document) {
  'use strict';
  var CONFIG = window.SM_CONFIG || {};
  var ROOT = String(CONFIG.wpRoot || 'https://sastamilaga.com/wp-json').replace(/\/+$/, '');
  var CANDIDATES = ['sm-bridge/v1', 'sastamilaga/v1', 'sm/v1', 'sm-earn/v1'];
  var TIMEOUT = 15000;
  var state = { namespace: null, nonce: null, session: null };

  function nonceFromDocument() {
    var m = document.querySelector('meta[name="sm-rest-nonce"]');
    return m ? m.getAttribute('content') : null;
  }
  state.nonce = nonceFromDocument();

  function BridgeError(kind, message, extra) {
    var e = new Error(message);
    e.name = 'SMBridgeError';
    e.kind = kind;
    if (extra) for (var k in extra) e[k] = extra[k];
    return e;
  }

  function url(path, query) {
    var u = ROOT + '/' + state.namespace + path;
    if (!query) return u;
    var qs = Object.keys(query)
      .filter(function (k) { return query[k] !== undefined && query[k] !== null && query[k] !== ''; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(query[k]); })
      .join('&');
    return qs ? u + '?' + qs : u;
  }

  function idempotencyKey(scope) {
    var store = 'sm_idem_' + scope;
    try {
      var kept = JSON.parse(sessionStorage.getItem(store) || 'null');
      if (kept && kept.at && Date.now() - kept.at < 6 * 60 * 60 * 1000) return kept.key;
    } catch (e) {}
    var key = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : 'k-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
    try { sessionStorage.setItem(store, JSON.stringify({ key: key, at: Date.now() })); } catch (e) {}
    return key;
  }

  function clearIdempotency(scope) {
    try { sessionStorage.removeItem('sm_idem_' + scope); } catch (e) {}
  }

  function request(method, path, opts) {
    opts = opts || {};
    var headers = { Accept: 'application/json' };
    var init = { method: method, credentials: 'include', headers: headers, cache: 'no-store' };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    if (state.nonce) headers['X-WP-Nonce'] = state.nonce;

    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, opts.timeout || TIMEOUT) : null;
    if (ctl) init.signal = ctl.signal;

    return fetch(url(path, opts.query), init).then(function (res) {
      if (timer) clearTimeout(timer);
      var type = res.headers.get('content-type') || '';
      var parse = /json/.test(type) ? res.json().catch(function () { return null; }) : res.text().then(function (t) { return { message: t }; });
      return parse.then(function (data) {
        if (res.ok) return data;
        var code = (data && (data.code || data.error)) || '';
        var message = (data && (data.message || (data.error && data.error.message))) || ('Request failed (' + res.status + ')');
        if (res.status === 401 || code === 'rest_not_logged_in') throw BridgeError('unauthorized', message, { status: 401, code: code });
        if (res.status === 403) throw BridgeError('forbidden', message, { status: 403, code: code });
        if (res.status === 409) throw BridgeError('conflict', message, { status: 409, code: code });
        if (res.status === 404) throw BridgeError('unavailable', message, { status: 404, code: code });
        if (res.status === 400 || res.status === 422) throw BridgeError('invalid', message, { status: res.status, code: code, fields: data && data.data && data.data.fields });
        throw BridgeError('server', message, { status: res.status, code: code });
      });
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === 'SMBridgeError') throw err;
      if (err && err.name === 'AbortError') throw BridgeError('network', 'The request timed out. Check your connection and try again.');
      throw BridgeError('network', 'Could not reach sastamilaga.com.');
    });
  }

  function resolve() {
    if (state.namespace) return Promise.resolve(state.namespace);
    var attempt = function (i) {
      if (i >= CANDIDATES.length) {
        return Promise.reject(BridgeError('unavailable', 'Rewards and referral services are not enabled on this store yet.'));
      }
      var ns = CANDIDATES[i];
      return fetch(ROOT + '/' + ns + '/rewards/summary', { method: 'GET', credentials: 'include', cache: 'no-store', headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (res.status === 404) return attempt(i + 1);
          state.namespace = ns;
          return ns;
        })
        .catch(function () { return attempt(i + 1); });
    };
    return attempt(0);
  }

  function call(method, path, opts) {
    return resolve().then(function () { return request(method, path, opts); });
  }

  function session() {
    if (state.session && Date.now() - state.session.at < 60000) return Promise.resolve(state.session.data);
    return resolve().then(function () { return request('GET', '/session'); }).then(function (data) {
      if (data && data.nonce) state.nonce = data.nonce;
      state.session = { data: data, at: Date.now() };
      return data;
    }).catch(function (err) {
      if (err.kind === 'unavailable') return { loggedIn: false, supported: false };
      if (err.kind === 'unauthorized' || err.kind === 'forbidden') return { loggedIn: false, supported: true };
      throw err;
    });
  }

  window.SMBridge = {
    version: '1.0.0',
    config: CONFIG,
    isResolved: function () { return !!state.namespace; },
    namespace: function () { return state.namespace; },
    session: session,
    setNonce: function (n) { state.nonce = n || null; },
    reset: function () { state.namespace = null; state.session = null; state.nonce = nonceFromDocument(); },
    idempotencyKey: idempotencyKey,
    clearIdempotency: clearIdempotency,
    rewardsSummary: function () { return call('GET', '/rewards/summary'); },
    rewardsHistory: function (page, perPage) {
      return call('GET', '/rewards/history', { query: { page: page || 1, per_page: perPage || 20 } });
    },
    spinConfig: function () { return call('GET', '/spin/config'); },
    spinClaim: function () {
      var key = idempotencyKey('spin');
      return call('POST', '/spin/claim', { body: { idempotency_key: key } })
        .then(function (r) { clearIdempotency('spin'); return r; });
    },
    referralsSummary: function () { return call('GET', '/referrals/summary'); },
    shareClaim: function (token, extra) {
      var body = { token: token, idempotency_key: idempotencyKey('share:' + token) };
      if (extra) for (var k in extra) body[k] = extra[k];
      return call('POST', '/share/claim', { body: body })
        .then(function (r) { clearIdempotency('share:' + token); return r; });
    },
    partnerApply: function (payload) {
      var body = {};
      for (var k in payload) body[k] = payload[k];
      var scope = 'partner:' + ((payload && payload.program) || 'partner');
      body.idempotency_key = idempotencyKey(scope);
      return call('POST', '/partner/apply', { body: body }).then(function (r) { clearIdempotency(scope); return r; });
    },
    partnerStatus: function (program) {
      return call('GET', '/partner/status', { query: { program: program || '' } });
    }
  };

  window.SMPortal = {
    explain: function (el, err) {
      if (!el) return;
      var map = {
        unauthorized: 'Please sign in to continue.',
        forbidden: 'That account is not allowed to do this.',
        conflict: 'This was already claimed today.',
        unavailable: 'This service is not enabled on the store yet.',
        invalid: (err && err.message) || 'Please check the details and try again.',
        network: (err && err.message) || 'Connection problem. Try again.',
        server: 'The store had a problem saving this. Please try again.'
      };
      el.textContent = map[err && err.kind] || (err && err.message) || 'Something went wrong.';
      el.dataset.state = err && err.kind === 'unavailable' ? 'pending' : 'error';
      el.hidden = false;
    },
    clear: function (el) { if (el) { el.textContent = ''; el.hidden = true; delete el.dataset.state; } },
    busy: function (form, on) {
      if (!form) return;
      var btn = form.querySelector('[type="submit"]');
      if (btn) { btn.disabled = !!on; btn.setAttribute('aria-busy', on ? 'true' : 'false'); }
      form.classList.toggle('is-busy', !!on);
    },
    formData: function (form) {
      var out = {};
      new FormData(form).forEach(function (v, k) { if (typeof v === 'string') out[k] = v.trim(); });
      return out;
    }
  };
})(window, document);
