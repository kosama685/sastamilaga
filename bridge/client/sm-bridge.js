/* Sasta Milaga bridge client.
 * Loads only when the API is reachable; the storefront keeps working without it.
 * No cart, checkout, payment or shipping code is touched here.
 */
(function () {
  'use strict';

  var API = (window.SM_BRIDGE && window.SM_BRIDGE.base) || '/api/sm/v1';
  var TIMEOUT = 8000;
  var token = null;
  var inflight = Object.create(null);   // identical concurrent GETs share one request
  var refreshing = null;                // single-flight refresh

  function buildUrl(path) { return API + path; }

  function request(path, opts) {
    opts = opts || {};
    var method = opts.method || 'GET';
    var tag = method + ' ' + path;

    // Coalesce identical reads: a double click cannot fire two spins.
    if (method === 'GET' && inflight[tag]) return inflight[tag];

    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, opts.timeout || TIMEOUT) : 0;

    var headers = { 'Content-Type': 'application/json', 'X-SM-Client': 'web' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (opts.key) headers['Idempotency-Key'] = opts.key;

    var p = fetch(buildUrl(path), {
      method: method,
      headers: headers,
      credentials: 'include',
      keepalive: opts.keepalive !== false,
      signal: controller ? controller.signal : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (json) {
        if (res.status === 401 && !opts._retried && path.indexOf('/auth/') !== 0) {
          return refresh().then(function () {
            opts._retried = true;
            return request(path, opts);
          });
        }
        if (!res.ok) {
          var err = new Error(json.message || 'Request failed');
          err.code = json.code;
          err.status = res.status;
          throw err;
        }
        return json;
      });
    }).finally(function () {
      if (timer) clearTimeout(timer);
      delete inflight[tag];
    });

    if (method === 'GET') inflight[tag] = p;
    return p;
  }

  function refresh() {
    refreshing = refreshing || fetch(buildUrl('/auth/refresh'), { method: 'POST', credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('expired')); })
      .then(function (j) { token = j.access_token; })
      .finally(function () { refreshing = null; });
    return refreshing;
  }

  function setToken(j) { if (j && j.access_token) token = j.access_token; return j; }

  /* Warm a route on hover/focus so navigation feels instant. */
  var warmed = Object.create(null);
  function prefetch(path) {
    if (warmed[path] || !token) return;
    warmed[path] = true;
    request(path).catch(function () {});
  }

  window.SMBridge = {
    get token() { return token; },

    available: function () {
      return fetch(buildUrl('/health')).then(function (r) { return r.ok; }).catch(function () { return false; });
    },

    /* auth */
    register: function (payload) { return request('/auth/register', { method: 'POST', body: payload }).then(setToken); },
    login: function (email, password) { return request('/auth/login', { method: 'POST', body: { email: email, password: password } }).then(setToken); },
    me: function () { return request('/auth/me'); },
    logout: function () { return request('/auth/logout', { method: 'POST' }).then(function (j) { token = null; return j; }); },

    /* rewards */
    rewards: function () { return request('/rewards/summary'); },
    history: function (cursor) { return request('/rewards/history?cursor=' + (cursor || 0)); },

    /* spin — the server decides the prize; the wheel only animates to index */
    spinConfig: function () { return request('/spin/config'); },
    spin: function (channel) { return request('/spin/claim', { method: 'POST', body: { channel: channel || 'daily' } }); },

    /* referrals and share */
    referrals: function () { return request('/referrals/summary'); },
    share: function (channel, targetUrl) {
      return request('/share/claim', { method: 'POST', body: { channel: channel || 'link', target_url: targetUrl || location.href } });
    },

    /* partners */
    applyPartner: function (payload) { return request('/partner/apply', { method: 'POST', body: payload }); },
    partnerStatus: function () { return request('/partner/status'); },

    prefetch: prefetch
  };
}());
