// Secure order intake proxy for Sasta Milaga.
// The Apps Script ORDER_TOKEN stays in a Cloudflare secret binding and is never sent to browsers.
export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Access-Control-Max-Age': '86400'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method === 'GET') {
      return new Response(JSON.stringify({ ok: true, service: 'sasta-milaga-order-proxy', version: 1 }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ ok: false, error: 'method_not_allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    let body;
    try {
      const contentType = request.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        body = await request.json();
      } else {
        const formData = await request.formData();
        body = Object.fromEntries(formData.entries());
      }
    } catch (error) {
      return new Response(JSON.stringify({ ok: false, error: 'invalid_request' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (!env.APPS_SCRIPT_URL || !env.ORDER_TOKEN) {
      return new Response(JSON.stringify({ ok: false, error: 'proxy_not_configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    body = body || {};
    body.server_token = env.ORDER_TOKEN;
    body.sheet_token = env.ORDER_TOKEN;

    let upstreamResponse;
    try {
      upstreamResponse = await fetch(env.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (error) {
      return new Response(JSON.stringify({ ok: false, error: 'upstream_unreachable' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const text = await upstreamResponse.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      data = { ok: false, error: 'invalid_upstream_response' };
    }

    return new Response(JSON.stringify(data), {
      status: data && data.ok === true && upstreamResponse.ok ? 200 : upstreamResponse.ok ? 502 : upstreamResponse.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
};
