// Operator diagnostic only. A normal visit to the first-party site supplies
// the short-lived playlist. Never save the query or send it to CI logs.
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';

const [province, ...ids] = process.argv.slice(2);
if (!province || !ids.length || !ids.every(id => /^\d+$/.test(id))) {
  throw Error('Usage: node test/yunting-directory.js 北京 356');
}
const browser = await chromium.launch({
  channel: process.env.CHANNEL || undefined,
  proxy: process.env.PROXY ? {server: process.env.PROXY} : undefined,
  args: ['--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    const allowed = url.protocol === 'https:' && url.hostname.endsWith('.radio.cn') &&
      !['image', 'media', 'font'].includes(request.resourceType()) &&
      !/\.(mp3|m3u8|ts|flv|aac)$/i.test(url.pathname);
    return allowed ? route.continue() : route.abort();
  });
  await page.goto('https://www.radio.cn/pc-portal/erji/radioStation.html', {waitUntil: 'domcontentloaded'});
  const option = page.getByText(province, {exact:true}).first();
  await option.waitFor();
  const code = (await option.locator('..').getAttribute('onclick'))?.match(/chooseLocal\('(\d+)'\)/)?.[1];
  if (!code) throw Error('Unrecognized province selector');
  const [response] = await Promise.all([
    page.waitForResponse(r => {
      const u = new URL(r.url());
      return r.request().method() === 'GET' && u.origin === 'https://ytmsout.radio.cn' &&
        u.pathname === '/web/appBroadcast/list' && u.searchParams.get('provinceCode') === code;
    }),
    option.click(),
  ]);
  const {data} = await response.json();
  if (!Array.isArray(data)) throw Error('Directory unavailable');
  for (const id of new Set(ids)) {
    const item = data.find(entry => String(entry.contentId) === id);
    const report = {province, id, title: item?.title, ok:false};
    try {
      if (!item?.playUrlLow) throw Error();
      const url = new URL(item.playUrlLow);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
          !['ytlive.radio.cn','ytcast.radio.cn'].includes(url.hostname) || url.port ||
          !url.pathname.endsWith('.m3u8')) throw Error();
      url.protocol = 'https:';
      report.path = url.pathname;
      report.fingerprint = createHash('sha256').update(url.href).digest('hex').slice(0,12);
      const manifest = await page.request.get(url.href, {maxRedirects:0, timeout:8000});
      report.status = manifest.status();
      const text = await manifest.text();
      await manifest.dispose();
      report.ok = report.status === 200 && text.startsWith('#EXTM3U') && text.includes('#EXTINF');
    } catch { report.error = item ? 'playlist unavailable' : 'not listed'; }
    console.log(JSON.stringify(report));
    if (!report.ok) process.exitCode = 1;
    await wait(300);
  }
} finally { await browser.close(); }
