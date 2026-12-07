// SBS Power FM supplies a fresh signed playlist to each listener.
export const sbsPowerApi = 'https://apis.sbs.co.kr/play-api/1.0/livestream/powerpc/powerfm?protocol=hls&ssl=Y';

export async function powerFmPlaylist(fetchPlaylist = fetch) {
  const response = await fetchPlaylist(sbsPowerApi, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error('SBS playlist unavailable');
  const url = new URL((await response.text()).trim());
  if (url.origin !== 'https://radiolive.sbs.co.kr' || url.pathname !== '/powerpc/powerfm.stream/playlist.m3u8' ||
      url.username || url.password) throw new Error('Invalid SBS Power FM playlist');
  return url.href;
}
