import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { handle as renderProduct, PAGES } from '../workers/global-pdp/worker.js';
import { resolveLegacyPath } from '../workers/product-recovery/worker.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2] ?? 8808);
const origin = `http://127.0.0.1:${port}`;
const production = 'https://sastamilaga.com';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.m3u': 'audio/x-mpegurl',
  '.txt': 'text/plain; charset=utf-8',
};

const localProduct = /^\/product\/([a-z0-9-]+)\/?$/i;
const supplierProduct = /^\/product\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/i;
const redirects = JSON.parse(await readFile(resolve(root, 'data/redirects/products.json'), 'utf8'));
const publicSource = new URL(PAGES);

function filePath(urlPath) {
  const decoded = decodeURIComponent(urlPath);
  if (decoded.split('/').some(part => part.startsWith('.')) || decoded.includes('\\')) return null;
  if (/^\/(?:backup|private|staging|storage|tools|wordpress|workers)(?:\/|$)/i.test(decoded)) return null;
  const result = resolve(root, '.' + decoded);
  return result === resolve(root) || result.startsWith(resolve(root) + sep) ? result : null;
}

// Run the production renderer against the checked-in template, bucket and
// related-product data. No supplier or WordPress credentials are needed.
async function snapshotFetch(input, options) {
  const url = new URL(input);
  const path = url.origin === publicSource.origin && url.pathname.startsWith(publicSource.pathname + '/')
    ? url.pathname.slice(publicSource.pathname.length)
    : url.origin === production ? url.pathname : '';
  const file = path && filePath(path);
  if (!file) return new Response(null, { status: 404 });
  try {
    const body = await readFile(file);
    return new Response(options?.method === 'HEAD' ? null : body, {
      headers: { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' },
    });
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') return new Response(null, { status: 404 });
    throw error;
  }
}

function send(request, response, result) {
  const headers = Object.fromEntries(result.headers);
  if (headers.location?.startsWith(production + '/')) {
    headers.location = headers.location.slice(production.length);
  }
  response.writeHead(result.status, headers);
  if (request.method === 'HEAD' || !result.body) response.end();
  else Readable.fromWeb(result.body).pipe(response);
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Robots-Tag', 'noindex');
  response.setHeader('Content-Security-Policy', "form-action 'self'");
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end('This local preview accepts read-only requests.');
    return;
  }

  try {
    const url = new URL(request.url, origin);
    const { pathname, search } = url;
    const alias = pathname.replace(/^\/travel\/destinations\/([a-z-]+)\/?$/i, '/travel/destination/$1/');
    if (/^\/my-account\/?$/.test(pathname) || alias !== pathname) {
      response.writeHead(302, { Location: (/^\/my-account/.test(pathname) ? '/account/' : alias) + search }).end();
      return;
    }
    if (pathname.startsWith('/global/p/')) {
      const destination = await resolveLegacyPath(pathname, snapshotFetch);
      if (destination) {
        response.writeHead(301, { Location: destination + search }).end();
        return;
      }
    }
    if (pathname.startsWith('/global-shop/p/') || supplierProduct.test(pathname)) {
      const route = pathname.startsWith('/global-shop/p/') ? pathname : pathname.replace('/product/', '/global-shop/p/');
      send(request, response, await renderProduct(new Request(origin + route + search, { method: request.method }), snapshotFetch));
      return;
    }
    const match = localProduct.exec(pathname);
    if (match && Object.hasOwn(redirects, match[1].toLowerCase())) {
      response.writeHead(301, { Location: '/p/' + redirects[match[1].toLowerCase()] + '.html' }).end();
      return;
    }

    let file = filePath(pathname === '/live-tv/playlist.m3u' ? '/data/livetv/playlist.m3u' : pathname);
    let metadata = file && await stat(file).catch(error => {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
      return null;
    });
    if (metadata?.isDirectory()) {
      if (!pathname.endsWith('/')) {
        response.writeHead(308, { Location: pathname + '/' + search }).end();
        return;
      }
      file = resolve(file, 'index.html');
      metadata = await stat(file).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
    }
    const status = metadata?.isFile() ? 200 : 404;
    if (status === 404) file = resolve(root, '404.html');
    response.writeHead(status, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).pipe(response);
  } catch (error) {
    console.error(error.message);
    if (!response.headersSent) response.writeHead(error instanceof URIError ? 400 : 500);
    response.end('Preview request could not be completed.');
  }
});

server.listen(port, '127.0.0.1', () => console.log(`Sasta Milaga storefront preview: ${origin} (PID ${process.pid})`));
