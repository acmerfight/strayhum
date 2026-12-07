import { kbsCoolApi, playlistAddress } from './korean-radio.js';
import { fip, kbsCoolRelay, relaySources } from './relay-sources.js';

const paths = new Map(relaySources.map(source => [new URL(source.url).pathname, source]));
const headers = {
  'Cache-Control': 'private, no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
};

// KBS publishes a short live playlist with relative AAC segment names.
const kbsDirectory = new URL('.', kbsCoolRelay.url).pathname;
async function kbsAudio(url, request, fetchOrigin) {
  const file = url.pathname.slice(kbsDirectory.length);
  const options = { redirect: 'error', signal: request.signal, cache: 'no-store' };
  let upstream;
  if (file === 'stream.m3u8' && !url.search) {
    upstream = await playlistAddress(kbsCoolApi, await fetchOrigin(kbsCoolApi, options));
  } else if (/^2fm_ad_192_1_[0-9]+\.aac$/.test(file) && /^(?:\?m=[0-9]+)?$/.test(url.search)) {
    upstream = 'https://2fm-ad.gscdn.kbs.co.kr/' + file + url.search;
  } else {
    return new Response(null, { status: 404, headers });
  }
  const response = await fetchOrigin(upstream, { ...options, method: request.method });
  if (!response.ok) {
    await response.body?.cancel();
    return new Response(null, { status: 502, headers });
  }
  const type = file.endsWith('.aac') ? 'audio/aac' : 'application/vnd.apple.mpegurl';
  return new Response(response.body, { headers: { ...headers, 'Content-Type': type } });
}

export async function relayRadio(request, fetchOrigin = fetch) {
  const url = new URL(request.url);
  const source = paths.get(url.pathname);
  const kbs = url.pathname.startsWith(kbsDirectory);
  if (!source && !kbs) return new Response(null, { status: 404, headers });
  if (request.cf?.country !== 'CN') return new Response(null, { status: 403, headers });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  }
  if (!kbs && url.search) return new Response(null, { status: 400, headers });

  try {
    if (kbs) return await kbsAudio(url, request, fetchOrigin);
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
