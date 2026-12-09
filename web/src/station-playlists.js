import { tingStations, yuntingStations } from './radio-sources.js';
import { verifiedPlaylist } from './yunting-url.js';
import { kbsCool } from '../../worker/relay-sources.js';

// Keep renewable playlist addresses out of the station directory.
export const kbsCoolApi = kbsCool.direct;
export const sbsPowerApi = 'https://apis.sbs.co.kr/play-api/1.0/livestream/powerpc/powerfm?protocol=hls&ssl=Y';

const ting = new Map(tingStations.map(station => [station.url, station]));
const yunting = new Map(yuntingStations.map(s => [s.url, s]));

function tingPlaylist(result, station) {
  if (result?.status === 1 && String(result.data?.ID) === String(station.post) && Array.isArray(result.data.streams)) {
    for (const stream of result.data.streams) {
      if (stream?.type !== 'm3u8') continue;
      const url = verifiedPlaylist(stream.url, station.path);
      if (url) return url.href;
    }
  }
  throw new Error('Missing verified radio playlist');
}

export function isCloudRadio(endpoint) {
  return yunting.has(endpoint) || ting.has(endpoint);
}

export function needsStationPlaylist(endpoint) {
  return isCloudRadio(endpoint) || endpoint === kbsCoolApi || endpoint === kbsCool.url || endpoint === sbsPowerApi;
}

export async function stationPlaylist(endpoint, fetchPlaylist = fetch, signal) {
  if (!needsStationPlaylist(endpoint)) throw new Error('Unknown station playlist');
  const deadline = AbortSignal.timeout(6000);
  const lookupSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  if (yunting.has(endpoint)) {
    const { resolveYunting } = await import('./yunting.js');
    return resolveYunting(yunting.get(endpoint), fetchPlaylist, lookupSignal);
  }
  const station = ting.get(endpoint);
  const response = await fetchPlaylist(endpoint, {
    ...(station && { credentials: 'omit', redirect: 'error' }),
    cache: 'no-store', signal: lookupSignal,
  });
  if (!response.ok) throw new Error('Station playlist unavailable');
  if (station) return tingPlaylist(await response.json(), station);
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
