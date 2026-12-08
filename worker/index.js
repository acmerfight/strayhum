import { appleMusicOne } from './apple-radio.js';
import { share } from './share.js';
import { regionalPage } from './region-page.js';
import { relayRadio } from './relay.js';

// stations.json carries a private hint about this visitor's edge, so no shared
// cache may keep it; the browser keeps it and revalidates by ETag.
const CATALOG = '/stations.json';
// The land outline is hashed with its build, so it is cached for good, as
// every other file under /assets/ (web/public/_headers).
const LAND = /^\/assets\/land-50m-[\w-]+\.json$/;
const IMMUTABLE = 'public, max-age=31536000, immutable';
const BROTLI = /(^|[\s,])br($|[\s,;])/;

function conditional(request) {
  // The stored file is already brotli; nothing may encode it a second time.
  const headers = new Headers({ 'Accept-Encoding': 'identity' });
  for (const name of ['If-None-Match', 'If-Modified-Since']) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  return headers;
}

// Clients that accept brotli get the copy the build compressed at the highest
// quality (web/precompress.js); others, or a build without that copy, get the file.
async function precompressed(request, env, url, cacheControl, extraHeaders = {}) {
  const accepts = BROTLI.test(request.cf?.clientAcceptEncoding ?? request.headers.get('Accept-Encoding') ?? '');
  let asset = accepts
    ? await env.ASSETS.fetch(new Request(new URL(`${url.pathname}.br`, url), { method: request.method, headers: conditional(request) }))
    : null;
  const brotli = !!asset && asset.status !== 404;
  if (!brotli) asset = await env.ASSETS.fetch(request);
  const headers = new Headers(asset.headers);
  for (const [name, value] of Object.entries(extraHeaders)) headers.set(name, value);
  headers.set('Cache-Control', cacheControl);
  headers.set('Vary', 'Accept-Encoding');
  if (brotli && asset.status === 200) {
    headers.set('Content-Encoding', 'br');
    headers.set('Content-Type', 'application/json');
  }
  return new Response(asset.body, {
    status: asset.status, statusText: asset.statusText, headers, encodeBody: brotli ? 'manual' : 'automatic',
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const region = env.CN_AUTOMATIC === 'on' && request.cf?.country === 'CN' ? 'cn' : 'global';
    if (url.pathname === '/' && ['GET', 'HEAD'].includes(request.method)) {
      // Fetch the common asset without the visitor's range or conditional headers.
      const home = await env.ASSETS.fetch(url.origin + '/');
      if (!home.ok) return home;
      return regionalPage(home, region, request.method);
    }
    if (url.pathname.startsWith('/s/') || url.pathname.startsWith('/og/')) return share(request, env, ctx, url, region);
    if (url.pathname === '/live/apple-music-1.m3u8') return appleMusicOne(request);
    if (url.pathname === '/live/fip.aac' || url.pathname.startsWith('/live/radio/')) return relayRadio(request);
    if (url.pathname === CATALOG) {
      return precompressed(request, env, url, 'private, no-cache', {
        'X-Strayhum-Region': region,
      });
    }
    if (LAND.test(url.pathname)) return precompressed(request, env, url, IMMUTABLE);
    return env.ASSETS.fetch(request);
  },
};
