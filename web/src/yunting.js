// Read the public web client's configuration as text only. Never execute third-party JS.
const config = 'https://www.radio.cn/pc-portal/js/api.js?062';
const directory = 'https://ytmsout.radio.cn/web/appBroadcast/list';
const request = { credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' };

export function playlist(station, data) {
  if (!Array.isArray(data)) return null;
  const matches = data.filter(item => String(item?.contentId) === station.channel);
  if (matches.length !== 1 || typeof matches[0].title !== 'string' ||
      matches[0].title.trim() !== station.title.trim()) return null;
  let url;
  try { url = new URL(matches[0].playUrlLow); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol) || url.hostname !== 'ytcast.radio.cn' ||
      url.port || url.username || url.password || url.hash || url.pathname !== station.path) return null;
  for (const field of ['key', 'time']) {
    if (!url.searchParams.get(field) || url.searchParams.getAll(field).length !== 1) return null;
  }
  url.protocol = 'https:';
  return url;
}

export function createResolver() {
  let cached;
  async function configuration(fetcher, signal, refresh) {
    if (!refresh && cached?.expires > Date.now()) return cached.value;
    const response = await fetcher(config, { ...request, signal, cache: refresh ? 'reload' : 'default' });
    if (!response.ok) throw Error('Yunting configuration unavailable');
    const matches = [...(await response.text()).matchAll(/^\s*var\s+key\s*=\s*['"]([a-zA-Z0-9]{32})['"]\s*;?\s*$/gm)];
    if (matches.length !== 1) throw Error('Unexpected Yunting configuration');
    cached = { value: matches[0][1], expires: Date.now() + 600000 };
    return cached.value;
  }
  return async function resolve(station, fetcher, signal) {
    const params = new URLSearchParams({ categoryId: '5', provinceCode: station.province });
    const [{ md5 }, initial] = await Promise.all([
      import('@noble/hashes/legacy.js'), configuration(fetcher, signal, false),
    ]);
    for (const refresh of [false, true]) {
      const key = refresh ? await configuration(fetcher, signal, true) : initial;
      const timestamp = String(Date.now());
      // MD5 is required by the provider's web protocol, not used for integrity checks.
      const bytes = md5(new TextEncoder().encode(params + '&timestamp=' + timestamp + '&key=' + key));
      const sign = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
      const response = await fetcher(directory + '?' + params, {
        ...request, signal, cache: 'no-store',
        headers: { equipmentId: '0000', platformCode: 'WEB', timestamp, sign },
      });
      if (!response.ok) throw Error('Yunting directory unavailable');
      const result = await response.json();
      if (!refresh && String(result?.code) === '1001') continue;
      if (result?.code !== 0) break;
      const url = playlist(station, result.data);
      if (url) return url.href;
      break;
    }
    throw Error('Missing verified Yunting playlist');
  };
}
export const resolveYunting = createResolver();
