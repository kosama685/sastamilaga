// Read-only local preview: node tools/preview-storefront.mjs [port]
// Serves the repository the way GitHub Pages and the product Worker do. Supplier and order APIs are not available.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle as renderProduct, PAGES } from '../workers/global-pdp/worker.js';
import { resolveLegacyPath } from '../workers/product-recovery/worker.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2] ?? 8808);
const production = 'https://sastamilaga.com';
const redirects = JSON.parse(await readFile(join(root, 'data/redirects/products.json'), 'utf8'));
const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', xml: 'application/xml; charset=utf-8',
  txt: 'text/plain; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml',
  webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff2: 'font/woff2', m3u: 'audio/x-mpegurl',
};

/** A published file as a Response, or null when the path is missing or not public. */
async function serve(pathname, status = 200) {
  const path = decodeURIComponent(pathname);
  if (/(^|\/)\.|\\/.test(path) || /^\/(backup|private|staging|storage|tools|wordpress|workers)(\/|$)/i.test(path)) return null;
  const file = join(root, path, path.endsWith('/') ? 'index.html' : '');
  const info = await stat(file).catch(() => null);
  if (info?.isDirectory()) return redirect(pathname + '/', 308);
  if (!info) return null;
  return new Response(await readFile(file), { status, headers: { 'Content-Type': types[extname(file).slice(1)] ?? 'application/octet-stream' } });
}

const redirect = (location, status = 302) => new Response(null, { status, headers: { Location: location } });

/** Lets the production Workers read their templates and data from this checkout. */
async function snapshotFetch(input) {
  const url = String(input).split('?')[0];
  const base = [PAGES, production].find((prefix) => url.startsWith(prefix + '/'));
  return (base && await serve(url.slice(base.length))) || new Response(null, { status: 404 });
}

async function respond({ pathname, search, origin }) {
  if (/^\/my-account\/?$/.test(pathname)) return redirect('/account/' + search);
  const city = /^\/travel\/destinations\/([a-z-]+)\/?$/i.exec(pathname);
  if (city) return redirect(`/travel/destination/${city[1]}/${search}`);

  const legacy = pathname.startsWith('/global/p/') && await resolveLegacyPath(pathname, snapshotFetch);
  if (legacy) return redirect(legacy + search, 301);

  const product = /^\/(?:global-shop\/p|product)\/([^/]+)(?:\/([^/]+))?\/?$/.exec(pathname);
  const local = product && !product[2] && redirects[product[1].toLowerCase()];
  if (local) return redirect(`/p/${local}.html`, 301);
  if (product && (product[2] || pathname.startsWith('/global-shop/'))) {
    return renderProduct(new Request(origin + pathname.replace(/^\/product\//, '/global-shop/p/') + search), snapshotFetch);
  }
  return await serve(pathname === '/live-tv/playlist.m3u' ? '/data/livetv/playlist.m3u' : pathname) ?? serve('/404.html', 404);
}

createServer(async (request, response) => {
  const safety = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'content-security-policy': "form-action 'self'" };
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { ...safety, Allow: 'GET, HEAD' }).end('This local preview accepts read-only requests.');
    return;
  }
  try {
    const result = await respond(new URL(request.url, `http://127.0.0.1:${port}`));
    const headers = { ...Object.fromEntries(result.headers), ...safety };
    if (headers.location?.startsWith(production + '/')) headers.location = headers.location.slice(production.length);
    const body = Buffer.from(await result.arrayBuffer());
    response.writeHead(result.status, headers).end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error.message);
    response.writeHead(error instanceof URIError ? 400 : 500, safety).end('Preview request could not be completed.');
  }
}).listen(port, '127.0.0.1', () => console.log(`Sasta Milaga storefront preview: http://127.0.0.1:${port} (PID ${process.pid})`));
