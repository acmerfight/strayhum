// TuneIn issues a signed Apple HLS playlist for each tune request. Keep that
// response out of caches; audio and subsequent playlists go directly to Apple.
const stations = new Map([
  ['/live/apple-music-1.m3u8', ['s345732', '978194965']],
  ['/live/apple-music-country.m3u8', ['s345725', '1498157166']],
  ['/live/apple-musica-uno.m3u8', ['s345727', '1740613864']],
  ['/live/apple-music-club.m3u8', ['s345726', '1740613859']],
  ['/live/apple-music-chill.m3u8', ['s345733', '1740614260']],
  ['/live/apple-music-hits.m3u8', ['s345724', '1498155548']],
]);

export async function appleRadio(request, fetchDirectory = fetch) {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  }
  const station = stations.get(new URL(request.url).pathname);
  if (!station) return new Response(null, { status: 404, headers });
  const [tuneInId, appleId] = station;
  const directory = `https://opml.radiotime.com/Tune.ashx?id=${tuneInId}&render=json&formats=mp3,aac,ogg,hls`;
  const playlist = `https://itsliveradio.apple.com/3p-tune-in/tune_in/${appleId}-ts/index-ts.m3u8`;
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
