import { kbsCool } from '../../worker/relay-sources.js';

// Keep renewable playlist addresses out of the station directory.
export const kbsCoolApi = kbsCool.direct;
export const sbsPowerApi = 'https://apis.sbs.co.kr/play-api/1.0/livestream/powerpc/powerfm?protocol=hls&ssl=Y';

// Resolve only these two listings in the browser. The signed playlist and
// audio stay between the listener and the broadcaster's CDN.
export const tingStations = [
  {"id": "17", "post": 17, "path": "/62/radios/20356/index_20356.m3u8"},
  {"id": "58", "post": 58, "path": "/64/radios/21313/index_21313.m3u8"},
  {"id": "69", "post": 69, "path": "/70/radios/20607/index_20607.m3u8"},
  {"id": "121", "post": 121, "path": "/62/radios/20498/index_20498.m3u8"},
  {"id": "153", "post": 153, "path": "/82/radios/22518/index_22518.m3u8"},
  {"id": "206", "post": 206, "path": "/63/radios/20543/index_20543.m3u8"},
  {"id": "252", "post": 252, "path": "/81/radios/20767/index_20767.m3u8"},
  {"id": "330", "post": 330, "path": "/62/radios/20509/index_20509.m3u8"},
  {"id": "377", "post": 377, "path": "/65/radios/20592/index_20592.m3u8"},
  {"id": "386", "post": 386, "path": "/76/radios/22312/index_22312.m3u8"},
  {"id": "412", "post": 412, "path": "/78/radios/22300/index_22300.m3u8"},
  {"id": "507", "post": 507, "path": "/80/radios/21442/index_21442.m3u8"},
  {"id": "598", "post": 598, "path": "/65/radios/20717/index_20717.m3u8"},
  {"id": "622", "post": 622, "path": "/77/radios/21377/index_21377.m3u8"},
  {"id": "627", "post": 627, "path": "/67/radios/21005/index_21005.m3u8"},
  {"id": "970", "post": 970, "path": "/82/radios/20787/index_20787.m3u8"},
  {"id": "4041", "post": 4041, "path": "/55/radios/21701/index_21701.m3u8"},
  {"id": "11112", "post": 11112, "path": "/67/radios/21095/index_21095.m3u8"},
  {"id": "11418", "post": 11418, "path": "/86/radios/20916/index_20916.m3u8"},
  {"id": "13532", "post": 13532, "path": "/55/radios/21493/index_21493.m3u8"},
  {"id": "14137", "post": 14137, "path": "/79/radios/21650/index_21650.m3u8"},
  {"id": "16476", "post": 16476, "path": "/83/radios/20897/index_20897.m3u8"},
  {"id": "16711", "post": 16711, "path": "/78/radios/21328/index_21328.m3u8"},
  {"id": "57", "post": 57, "path": "/64/radios/21316/index_21316.m3u8"},
  {"id": "103", "post": 103, "path": "/74/radios/21897/index_21897.m3u8"},
  {"id": "159", "post": 159, "path": "/62/radios/20447/index_20447.m3u8"},
  {"id": "226", "post": 226, "path": "/63/radios/20534/index_20534.m3u8"},
  {"id": "243", "post": 243, "path": "/60/radios/20381/index_20381.m3u8"},
  {"id": "258", "post": 258, "path": "/89/radios/22132/index_22132.m3u8"},
  {"id": "341", "post": 341, "path": "/70/radios/20561/index_20561.m3u8"},
  {"id": "351", "post": 351, "path": "/70/radios/20572/index_20572.m3u8"},
  {"id": "446", "post": 446, "path": "/62/radios/20928/index_20928.m3u8"},
  {"id": "490", "post": 490, "path": "/60/radios/20414/index_20414.m3u8"},
  {"id": "534", "post": 534, "path": "/70/radios/20697/index_20697.m3u8"},
  {"id": "580", "post": 580, "path": "/71/radios/20637/index_20637.m3u8"},
  {"id": "617", "post": 617, "path": "/81/radios/21695/index_21695.m3u8"},
  {"id": "758", "post": 758, "path": "/84/radios/21135/index_21135.m3u8"},
  {"id": "789", "post": 789, "path": "/71/radios/20730/index_20730.m3u8"},
  {"id": "950", "post": 950, "path": "/65/radios/22399/index_22399.m3u8"},
  {"id": "976", "post": 976, "path": "/81/radios/21232/index_21232.m3u8"},
  {"id": "1078", "post": 1078, "path": "/76/radios/21251/index_21251.m3u8"},
  {"id": "1281", "post": 1281, "path": "/76/radios/21249/index_21249.m3u8"},
  {"id": "10983", "post": 10983, "path": "/65/radios/20819/index_20819.m3u8"},
  {"id": "11029", "post": 11029, "path": "/73/radios/20875/index_20875.m3u8"},
  {"id": "16488", "post": 16488, "path": "/67/radios/20923/index_20923.m3u8"},
  {"id": "16674", "post": 16674, "path": "/82/radios/21814/index_21814.m3u8"},
  {"id": "64", "post": 64, "path": "/70/radios/20601/index_20601.m3u8"},
  {"id": "428", "post": 428, "path": "/63/radios/20552/index_20552.m3u8"},
  {"id": "662", "post": 662, "path": "/74/radios/20992/index_20992.m3u8"},
  {"id": "664", "post": 664, "path": "/70/radios/20616/index_20616.m3u8"},
  {"id": "717", "post": 717, "path": "/73/radios/20590/index_20590.m3u8"},
  {"id": "11116", "post": 11116, "path": "/83/radios/20841/index_20841.m3u8"},
  {"id": "11247", "post": 11247, "path": "/133/radios/22262/index_22262.m3u8"},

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
