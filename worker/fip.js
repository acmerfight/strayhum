// Keep the exact global address alongside the tested regional route. A changed
// station row or a new relay URL must earn its own regional playback evidence.
export const fip = {
  id: '1fbc9d0a-6a72-40c6-bebc-a4103073c76f',
  direct: 'https://icecast.radiofrance.fr/fip-hifi.aac?id=radiofrance%20%20%20format:%20aac,%20bitrate:%20192',
  upstream: 'https://icecast.radiofrance.fr/fip-hifi.aac',
  url: 'https://strayhum.com/live/fip.aac',
};

export async function relayFip(request, fetchOrigin = fetch) {
  const headers = {
    'Cache-Control': 'private, no-store',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
  };
  if (request.cf?.country !== 'CN') return new Response(null, { status: 403, headers });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  }
  if (new URL(request.url).search) return new Response(null, { status: 400, headers });
  try {
    const origin = await fetchOrigin(fip.upstream, {
      method: request.method, redirect: 'manual', signal: request.signal,
      cf: { cacheEverything: false, cacheTtl: 0 },
    });
    const type = origin.headers.get('Content-Type') ?? '';
    if (origin.status === 200 && /^audio\/aacp?(?:;|$)/i.test(type)) {
      return new Response(origin.body, { headers: { ...headers, 'Content-Type': type } });
    }
    await origin.body?.cancel();
  } catch { /* Report a failed station to the normal player retry logic. */ }
  return new Response(null, { status: 502, headers });
}
