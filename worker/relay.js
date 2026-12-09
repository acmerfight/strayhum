import { fip, relaySources } from './relay-sources.js';
import { qingting, qingtingResponse } from './qingting.js';

const playlists = qingting.map(source => ({ source, prefix: new URL('.', source.url).pathname }));
const paths = new Map(relaySources.map(source => [new URL(source.url).pathname, source]));
const headers = {
  'Cache-Control': 'private, no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
};

export async function relayRadio(request, fetchOrigin = fetch) {
  const url = new URL(request.url);
  const source = paths.get(url.pathname);
  const hls = playlists.find(({ prefix }) => url.pathname.startsWith(prefix));
  if (!source && !hls) return new Response(null, { status: 404, headers });
  if (request.cf?.country !== 'CN') return new Response(null, { status: 403, headers });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  }
  if (url.search) return new Response(null, { status: 400, headers });

  try {
    if (hls) {
      return await qingtingResponse(hls.source, url.pathname.slice(hls.prefix.length), fetchOrigin,
        request.signal, headers, request.method === 'HEAD');
    }
    const origin = await fetchOrigin(source.upstream ?? source.direct, {
      method: request.method, redirect: source === fip ? 'manual' : 'follow', signal: request.signal,
      cf: { cacheEverything: false, cacheTtl: 0 },
    });
    const type = (origin.headers.get('Content-Type') ?? '').split(';')[0].trim().toLowerCase();
    const audio = source === fip ? /^audio\/aacp?$/.test(type) : type.startsWith('audio/') || type === 'application/ogg';
    if (origin.status === 200 && audio) {
      return new Response(origin.body, { headers: { ...headers, 'Content-Type': type } });
    }
    await origin.body?.cancel();
  } catch { /* The player retries through its normal station failure path. */ }
  return new Response(null, { status: 502, headers });
}
