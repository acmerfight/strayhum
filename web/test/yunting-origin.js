// Server-side diagnostic. A first-party page performs its own request signing.
// Keep the resulting URLs in memory and outside the static catalog and logs.
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const directory = 'https://www.radio.cn/pc-portal/erji/radioStation.html';
export const stations = JSON.parse(readFileSync(new URL('./yunting-stations.json', import.meta.url)))
  .map(([id, province, channel, title, path, category = '0']) => ({id, province, channel, title, path, category}));

export function playlist(station, data) {
  if (!Array.isArray(data)) return null;
  const matches = data.filter(item => String(item?.contentId) === station.channel);
  if (matches.length !== 1 || matches[0].title !== station.title) return null;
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

export async function visit(browser, targets, onStation) {
  // A province's “all” view can omit stations visible in a specific category.
  for (const category of new Set(targets.map(s => s.category))) {
    await visitCategory(browser, category, targets.filter(s => s.category === category), onStation);
  }
}

async function visitCategory(browser, category, targets, onStation) {
  if (!/^\d+$/.test(category)) throw Error('Invalid Yunting category');
  const page = await browser.newPage();
  try {
    await page.route('**/*', route => {
      const request = route.request(), url = new URL(request.url());
      const allowed = url.protocol === 'https:' && url.hostname.endsWith('.radio.cn') &&
        !['media','font','image'].includes(request.resourceType()) &&
        !/\.(m3u8|ts|aac|mp3|flv)$/i.test(url.pathname);
      return allowed ? route.continue() : route.abort();
    });
    await page.goto(directory, {waitUntil:'domcontentloaded'});
    if (category !== '0') {
      await page.locator(`[onclick*="chooseType('${category}')"]`).click({timeout:12000});
    }
    for (const province of new Set(targets.map(s => s.province))) {
      if (!/^\d{6}$/.test(province)) throw Error('Invalid Yunting province');
      const option = page.locator(`[onclick*="chooseLocal('${province}')"]`);
      let data;
      try {
        const [response] = await Promise.all([
          page.waitForResponse(r => {
            const u = new URL(r.url());
            return r.request().method() === 'GET' && u.origin === 'https://ytmsout.radio.cn' &&
              u.pathname === '/web/appBroadcast/list' && u.searchParams.get('provinceCode') === province &&
              u.searchParams.get('categoryId') === category;
          }, {timeout:12000}),
          option.click({timeout:12000}),
        ]);
        if (response.ok()) data = (await response.json()).data;
      } catch { /* A directory failure affects only this province. */ }
      for (const station of targets.filter(s => s.province === province)) {
        await onStation(station, playlist(station, data));
      }
      await wait(400);
    }
  } finally { await page.close(); }
}

export async function inspect(request, url) {
  let response;
  try {
    response = await request.get(url.href, {timeout:8000, maxRedirects:0});
    if (!response.ok()) return null;
    const text = await response.text();
    const seq = text.match(/^#EXT-X-MEDIA-SEQUENCE:(\d+)\s*$/m)?.[1];
    if (!text.startsWith('#EXTM3U') || !/^#EXTINF:/m.test(text) ||
        text.includes('#EXT-X-ENDLIST') || !Number.isSafeInteger(Number(seq))) return null;
    return Number(seq);
  } catch { return null; }
  finally { await response?.dispose(); }
}
