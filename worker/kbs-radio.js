// KBS rotates its live URL. Resolve channel 25 as radio, then relay only its
// rolling AAC playlist and the relative audio segments listed by the station.
export const kbsCool = {
  id: '2672e98d-b642-456e-8d77-e331ab4e007c',
  direct: 'https://cfpwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/25',
  url: 'https://strayhum.com/live/radio/kbs-cool-fm/stream.m3u8',
};
const directory = 'https://pwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/25';
const playlist = 'https://2fm-ad.gscdn.kbs.co.kr/2fm_ad_192_1.m3u8';
const segment = /^2fm_ad_192_1_\d{1,12}\.aac(?:\?m=\d{1,16})?$/;
const headers = {
  'Cache-Control': 'private, no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
};

export async function kbsRadio(request, fetchOrigin = fetch) {
  const url = new URL(request.url);
  const file = url.pathname.slice('/live/radio/kbs-cool-fm/'.length) + url.search;
  if (request.cf?.country !== 'CN') return new Response(null, { status: 403, headers });
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  const manifest = file === 'stream.m3u8';
  if (!manifest && !segment.test(file)) return new Response(null, { status: 404, headers });
  const options = { redirect: 'manual', signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]) };
  try {
    if (!manifest) {
      const audio = await fetchOrigin(new URL(file, playlist).href, { ...options, method: request.method });
      if (audio.status !== 200) throw Error('Missing audio segment');
      return new Response(audio.body, { headers: { ...headers, 'Content-Type': 'audio/aac' } });
    }
    const metadata = await fetchOrigin(directory, options);
    if (!metadata.ok) throw Error('Station metadata unavailable');
    const item = (await metadata.json()).channel_item?.find(i => i.media_type === 'radio' && i.channel_code === '25');
    const addr = new URL(item?.service_url);
    if (addr.origin + addr.pathname !== playlist || addr.username || addr.password) throw Error('Unexpected station URL');
    const response = await fetchOrigin(addr.href, { ...options, cache: 'no-store' });
    if (!response.ok) throw Error('Playlist unavailable');
    const body = await response.text();
    const lines = body.trim().split(/\r?\n/);
    const files = lines.filter(line => line && !line.startsWith('#'));
    if (lines[0] !== '#EXTM3U' || !files.length || !files.every(line => segment.test(line)) || /\bURI\s*=/i.test(body)) {
      throw Error('Unexpected playlist format');
    }
    return new Response(request.method === 'HEAD' ? null : body, { headers: { ...headers, 'Content-Type': 'application/vnd.apple.mpegurl' } });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
