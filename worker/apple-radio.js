// TuneIn issues a signed Apple HLS playlist for each tune request. Keep that
// response out of caches; audio and subsequent playlists go directly to Apple.
const directory = 'https://opml.radiotime.com/Tune.ashx?id=s345732&render=json&formats=mp3,aac,ogg,hls';
const playlist = 'https://itsliveradio.apple.com/3p-tune-in/tune_in/978194965-ts/index-ts.m3u8';

export async function appleMusicOne(request, fetchDirectory = fetch) {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  }
  try {
    const response = await fetchDirectory(directory, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const data = await response.json();
      const audio = data.body?.find(item => item.element === 'audio');
      const url = new URL(audio?.url);
      if (url.origin + url.pathname === playlist && !url.username && !url.password && url.searchParams.get('accessKey')) {
        return new Response(null, { status: 302, headers: { ...headers, Location: url.href } });
      }
    }
  } catch { /* A directory failure follows the normal failed-station path. */ }
  return new Response(null, { status: 502, headers });
}
