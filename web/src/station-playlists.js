import { kbsCool } from '../../worker/relay-sources.js';

// Keep renewable playlist addresses out of the station directory.
export const kbsCoolApi = kbsCool.direct;
export const sbsPowerApi = 'https://apis.sbs.co.kr/play-api/1.0/livestream/powerpc/powerfm?protocol=hls&ssl=Y';

// Resolve only these two listings in the browser. The signed playlist and
// audio stay between the listener and the broadcaster's CDN.
export const tingStations = [
  {"id": "436", "post": 436, "path": "/74/radios/12465/index_12465.m3u8"},
  {"id": "16611", "post": 16611, "path": "/67/radios/21531/index_21531.m3u8"},
  {"id": "11552", "post": 11552, "path": "/67/radios/21851/index_21851.m3u8"},
  {"id": "16472", "post": 16472, "path": "/59/radios/22397/index_22397.m3u8"},
  {"id": "11410", "post": 11410, "path": "/83/radios/20764/index_20764.m3u8"},
  {"id": "20202", "post": 20202, "path": "/81/radios/21583/index_21583.m3u8"},
  {"id": "11521", "post": 11521, "path": "/57/radios/22303/index_22303.m3u8"},
  {"id": "7458", "post": 7458, "path": "/74/radios/20991/index_20991.m3u8"},
  {"id": "16458", "post": 16458, "path": "/62/radios/21600/index_21600.m3u8"},
  {"id": "17", "post": 17, "path": "/62/radios/20356/index_20356.m3u8"},
  {"id": "57", "post": 57, "path": "/64/radios/21316/index_21316.m3u8"},
  {"id": "58", "post": 58, "path": "/64/radios/21313/index_21313.m3u8"},
  {"id": "103", "post": 103, "path": "/74/radios/21897/index_21897.m3u8"},
  {"id": "598", "post": 598, "path": "/65/radios/20717/index_20717.m3u8"},
  {"id": "11418", "post": 11418, "path": "/86/radios/20916/index_20916.m3u8"},
  {"id": "970", "post": 970, "path": "/82/radios/20787/index_20787.m3u8"},
  {"id": "717", "post": 717, "path": "/73/radios/20590/index_20590.m3u8"},
  {"id": "377", "post": 377, "path": "/65/radios/20592/index_20592.m3u8"},
  {"id": "789", "post": 789, "path": "/71/radios/20730/index_20730.m3u8"},
  {"id": "351", "post": 351, "path": "/70/radios/20572/index_20572.m3u8"},
  {"id": "330", "post": 330, "path": "/62/radios/20509/index_20509.m3u8"},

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
