/* Sasta Milaga bridge client.
 * Loads only when the API is reachable; the storefront keeps working without it.
 * No cart, checkout, payment or shipping code is touched here.
 */
(function () {
  'use strict';
  var API = (window.SM_BRIDGE && window.SM_BRIDGE.base) || '/api/sm/v1';
  var token = null;

  function request(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json', 'X-SM-Client': 'web' };
    if (token) headers.Authorization = 'Bearer ' + token;

    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      credentials: 'include',
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (json) {
        if (res.status === 401 && !opts._retried) {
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
    });
  }

  function refresh() {
    return fetch(API + '/auth/refresh', { method: 'POST', credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('expired')); })
      .then(function (j) { token = j.access_token; });
  }

  window.SMBridge = {
    get token() { return token; },
    available: function () {
      return fetch(API + '/health').then(function (r) { return r.ok; }).catch(function () { return false; });
    },
    register: function (payload) { return request('/auth/register', { method: 'POST', body: payload }).then(function (j) { token = j.access_token; return j; }); },
    login: function (email, password) { return request('/auth/login', { method: 'POST', body: { email: email, password: password } }).then(function (j) { token = j.access_token; return j; }); },
    me: function () { return request('/auth/me'); },
    logout: function () { return request('/auth/logout', { method: 'POST' }).then(function (j) { token = null; return j; }); },
    rewards: function () { return request('/rewards/summary'); },
    spinConfig: function () { return request('/spin/config'); },
    spin: function (channel) { return request('/spin/claim', { method: 'POST', body: { channel: channel || 'daily' } }); },
    referrals: function () { return request('/referrals/summary'); },
    applyPartner: function (payload) { return request('/partner/apply', { method: 'POST', body: payload }); }
  };
}());
