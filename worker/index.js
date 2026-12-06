import { relayRadio } from './relay.js';

// stations.json carries a private hint about this visitor's edge, so no shared
// cache may keep it; the browser keeps it and revalidates by ETag. Clients that
// accept brotli get the copy the build compressed at the highest quality.
const CATALOG = '/stations.json';
const BROTLI = /(^|[\s,])br($|[\s,;])/;

function conditional(request) {
  // The stored file is already brotli; nothing may encode it a second time.
  const headers = new Headers({ 'Accept-Encoding': 'identity' });
  for (const name of ['If-None-Match', 'If-Modified-Since']) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  return headers;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/live/fip.aac' || url.pathname.startsWith('/live/radio/')) return relayRadio(request);
    if (url.pathname !== CATALOG) return env.ASSETS.fetch(request);
    const brotli = BROTLI.test(request.cf?.clientAcceptEncoding ?? request.headers.get('Accept-Encoding') ?? '');
    const asset = brotli
      ? await env.ASSETS.fetch(new Request(new URL(`${CATALOG}.br`, url), { method: request.method, headers: conditional(request) }))
      : await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    headers.set('X-Strayhum-Region', env.CN_AUTOMATIC === 'on' && request.cf?.country === 'CN' ? 'cn' : 'global');
    headers.set('Cache-Control', 'private, no-cache');
    headers.set('Vary', 'Accept-Encoding');
    if (brotli && asset.status === 200) {
      headers.set('Content-Encoding', 'br');
      headers.set('Content-Type', 'application/json');
    }
    return new Response(asset.body, {
      status: asset.status, statusText: asset.statusText, headers, encodeBody: brotli ? 'manual' : 'automatic',
    });
  },
};
