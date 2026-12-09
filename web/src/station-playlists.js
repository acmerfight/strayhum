import { kbsCool } from '../../worker/relay-sources.js';

// Keep renewable playlist addresses out of the station directory.
export const kbsCoolApi = kbsCool.direct;
export const sbsPowerApi = 'https://apis.sbs.co.kr/play-api/1.0/livestream/powerpc/powerfm?protocol=hls&ssl=Y';

// Resolve only these two listings in the browser. The signed playlist and
// audio stay between the listener and the broadcaster's CDN.
export const tingStations = [
  { // Guangdong Music FM 99.3
    id: '2a196f5e-1a14-4f97-b1e3-c4b67d092cfe',
    post: 112, path: '/63/radios/20489/index_20489.m3u8',
  },
  { // Shanghai Dynamic 101 FM 101.7
    id: "5b9133a9-2fc6-4b96-ab0f-a6338a7938ad",
    post: 223, path: '/64/radios/21311/index_21311.m3u8',
  },
].map(station => ({
  ...station, url: `https://tingfm.net/wp-json/query/wndt_streams?post_id=${station.post}&in_web=true`,
}));

// Non-commercial directory integration. Only accept the reviewed programme;
// no signed URLs are persisted or served by the Worker.
const ting = new Map(tingStations.map(station => [station.url, station]));

function cloudRadio(result, station) {
  if (result?.status === 1 && String(result.data?.ID) === String(station.post) && Array.isArray(result.data.streams)) {
    for (const stream of result.data.streams) {
      if (stream?.type !== 'm3u8' || typeof stream.url !== 'string') continue;
      let url;
      try { url = new URL(stream.url); } catch { continue; }
      if (url.origin === 'https://ytcast.radio.cn' && url.pathname === station.path &&
          !url.username && !url.password && !url.hash && url.searchParams.get('key') && url.searchParams.get('time')) {
        return url.href;
      }
    }
  }
  throw new Error('Missing verified radio playlist');
}

export function needsStationPlaylist(endpoint) {
  return ting.has(endpoint) || endpoint === kbsCoolApi || endpoint === kbsCool.url || endpoint === sbsPowerApi;
}

export async function stationPlaylist(endpoint, fetchPlaylist = fetch, signal) {
  if (!needsStationPlaylist(endpoint)) throw new Error('Unknown station playlist');
  const station = ting.get(endpoint);
  const deadline = AbortSignal.timeout(6000);
  const response = await fetchPlaylist(endpoint, {
    ...(station && { credentials: 'omit', redirect: 'error' }),
    cache: 'no-store', signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
  });
  if (!response.ok) throw new Error('Station playlist unavailable');
  if (station) return cloudRadio(await response.json(), station);
  const kbs = endpoint !== sbsPowerApi;
  const address = kbs
    ? (await response.json()).channel_item?.find(item => item.media_type === 'radio' && item.channel_code === '25')?.service_url
    : (await response.text()).trim();
  const url = new URL(address);
  const expected = kbs ? 'https://2fm-ad.gscdn.kbs.co.kr/2fm_ad_192_1.m3u8'
    : 'https://radiolive.sbs.co.kr/powerpc/powerfm.stream/playlist.m3u8';
  if (url.origin + url.pathname !== expected || url.username || url.password) throw new Error('Invalid station playlist');
  return url.href;
}
