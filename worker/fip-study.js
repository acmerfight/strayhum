import catalogWorker from './index.js';
import { fipStudySource } from './fip-study-source.js';

const prefix = '/fip-study/';
const encoder = new TextEncoder();

async function authenticated(request, password) {
  if (!password) return false;
  const digest = value => crypto.subtle.digest('SHA-256', encoder.encode(value));
  const [actual, expected] = await Promise.all([
    digest(request.headers.get('Authorization') ?? ''),
    digest('Basic ' + btoa('listener:' + password)),
  ]);
  return crypto.subtle.timingSafeEqual(actual, expected);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Cross-Origin-Resource-Policy': 'same-origin' };
    if (!url.pathname.startsWith(prefix)) return new Response(null, { status: 404, headers });
    if (!await authenticated(request, env.STUDY_PASSWORD)) {
      return new Response(null, { status: 401, headers: { ...headers, 'WWW-Authenticate': 'Basic realm="FIP private study"' } });
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
    }
    if (url.pathname === new URL(fipStudySource.url).pathname) {
      if (url.search) return new Response(null, { status: 400, headers });
      try {
        const source = await fetch(fipStudySource.upstream, {
          method: request.method, redirect: 'manual', cf: { cacheTtl: 0, cacheEverything: false },
        });
        const type = source.headers.get('Content-Type') ?? '';
        if (source.status === 200 && /^audio\/aac(?:p)?(?:;|$)/i.test(type)) {
          return new Response(source.body, { headers: { ...headers, 'Content-Type': type } });
        }
        await source.body?.cancel();
      } catch { /* A failed origin is a failed station for the regular retry logic. */ }
      return new Response(null, { status: 502, headers });
    }
    url.pathname = '/' + url.pathname.slice(prefix.length);
    const assetRequest = new Request(url, request);
    assetRequest.headers.delete('Authorization');
    assetRequest.headers.delete('Cookie');
    const asset = await catalogWorker.fetch(assetRequest, env);
    const result = new Response(asset.body, { status: asset.status, headers: asset.headers,
      encodeBody: asset.headers.has('Content-Encoding') ? 'manual' : 'automatic' });
    for (const [name, value] of Object.entries(headers)) result.headers.set(name, value);
    return result;
  },
};
