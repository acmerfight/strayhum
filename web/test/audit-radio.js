// Read-only playback diagnostics. No clips, signed URLs, headers or listener data are saved.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { buildCatalog } from '../cn-catalog.js';

const { REGION, PROXY, IDS, SCOPE = 'all', SECONDS = '10', JOBS = '4', CHANNEL } = process.env;
const seconds = Number(SECONDS), jobs = Number(JOBS);
if (!['cn', 'global'].includes(REGION) || !['all','picks'].includes(SCOPE) ||
    !Number.isInteger(seconds) || seconds < 8 || seconds > 1800 ||
    !Number.isInteger(jobs) || jobs < 1 || jobs > 12) throw Error('Invalid audit parameters');
const catalog = JSON.parse(buildCatalog());
const ids = IDS && new Set(IDS.split(','));
const queue = [
 [
  "530",
  "530",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=530&in_web=true"
 ],
 [
  "967",
  "967",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=967&in_web=true"
 ],
 [
  "1011",
  "1011",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=1011&in_web=true"
 ],
 [
  "1012",
  "1012",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=1012&in_web=true"
 ],
 [
  "1025",
  "1025",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=1025&in_web=true"
 ],
 [
  "11066",
  "11066",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11066&in_web=true"
 ],
 [
  "11069",
  "11069",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11069&in_web=true"
 ],
 [
  "11422",
  "11422",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11422&in_web=true"
 ],
 [
  "11426",
  "11426",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11426&in_web=true"
 ],
 [
  "11457",
  "11457",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11457&in_web=true"
 ],
 [
  "11493",
  "11493",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11493&in_web=true"
 ],
 [
  "11501",
  "11501",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11501&in_web=true"
 ],
 [
  "11533",
  "11533",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11533&in_web=true"
 ],
 [
  "13284",
  "13284",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=13284&in_web=true"
 ],
 [
  "13516",
  "13516",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=13516&in_web=true"
 ],
 [
  "13534",
  "13534",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=13534&in_web=true"
 ],
 [
  "16396",
  "16396",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16396&in_web=true"
 ],
 [
  "16468",
  "16468",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16468&in_web=true"
 ],
 [
  "16564",
  "16564",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16564&in_web=true"
 ],
 [
  "16605",
  "16605",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16605&in_web=true"
 ],
 [
  "16623",
  "16623",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16623&in_web=true"
 ],
 [
  "436",
  "436",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=436&in_web=true"
 ],
 [
  "16611",
  "16611",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16611&in_web=true"
 ],
 [
  "11552",
  "11552",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11552&in_web=true"
 ],
 [
  "16472",
  "16472",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16472&in_web=true"
 ],
 [
  "11410",
  "11410",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11410&in_web=true"
 ],
 [
  "20202",
  "20202",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=20202&in_web=true"
 ],
 [
  "11521",
  "11521",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11521&in_web=true"
 ],
 [
  "7458",
  "7458",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=7458&in_web=true"
 ],
 [
  "16458",
  "16458",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=16458&in_web=true"
 ],
 [
  "xm1011",
  "xm1011",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/1340/64.m3u8?transcode=ts"
 ],
 [
  "xm1012",
  "xm1012",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/596/64.m3u8?transcode=ts"
 ],
 [
  "xm1025",
  "xm1025",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/656/64.m3u8?transcode=ts"
 ],
 [
  "xm11066",
  "xm11066",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/1126/64.m3u8?transcode=ts"
 ],
 [
  "xm11069",
  "xm11069",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/1148/64.m3u8?transcode=ts"
 ],
 [
  "xm11422",
  "xm11422",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/731/64.m3u8?transcode=ts"
 ],
 [
  "xm11426",
  "xm11426",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/770/64.m3u8?transcode=ts"
 ],
 [
  "xm11457",
  "xm11457",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/1434/64.m3u8?transcode=ts"
 ],
 [
  "xm11493",
  "xm11493",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/2358/64.m3u8?transcode=ts"
 ],
 [
  "xm11501",
  "xm11501",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/2542/64.m3u8?transcode=ts"
 ],
 [
  "xm11533",
  "xm11533",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/2768/64.m3u8?transcode=ts"
 ],
 [
  "xm11521",
  "xm11521",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://live.ximalaya.com/radio-first-page-app/live/2703/64.m3u8?transcode=ts"
 ]
];
if (!queue.length || (ids && ids.size !== queue.length)) throw Error('Check audit IDs');
const priority = r => catalog.picks.includes(r[0]) ? 0 : r[1] === '北京音乐广播' ? 1 : 2;
queue.sort((a,b) => priority(a) - priority(b));
const files = new Map(['../src/player.js','../src/listening.js','../src/station-playlists.js',
  '../../worker/relay-sources.js','../node_modules/hls.js/dist/hls.light.min.mjs'].map(file =>
  [file.endsWith('.mjs') ? '/hls.mjs' : '/' + file.replace(/^(\.\.\/)+/, ''), readFileSync(new URL(file, import.meta.url))]));
const browser = await chromium.launch({
  channel: CHANNEL || undefined, proxy: PROXY ? {server:PROXY} : undefined,
  args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding'],
});
async function trial([id,,,,,,,,direct]) {
  const url = (REGION === 'cn' && catalog.cnSources?.[id]) || direct;
  const page = await browser.newPage();
  const result = {id, region: REGION, seconds, source: createHash('sha256').update(url).digest('hex'), at: new Date().toISOString()};
  try {
    await page.route('https://strayhum.com/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith('/live/')) return route.continue();
      if (path === '/') return route.fulfill({contentType:'text/html',body:
        '<script type="importmap">{"imports":{"hls.js/light":"/hls.mjs"}}</script><button>Test</button><script type="module">import {Player} from "/src/player.js";window.Player=Player</script>'});
      return files.has(path) ? route.fulfill({contentType:'text/javascript',body:files.get(path)}) : route.abort();
    });
    await page.goto('https://strayhum.com/',{timeout:12000});
    await page.waitForFunction(() => !!window.Player, null, {timeout:8000});
    await page.evaluate(({id,url,seconds}) => {
      window.done = new Promise(resolve => {
        document.querySelector('button').onclick = async () => {
          const player = new window.Player(), begin = performance.now();
          const clock = () => (performance.now() - begin)/1000;
          const report = {ok:false};
          try {
            player.setNeedleSound(false);
            player.unlock();
            const c = await player.connect({id,url});
            if (!c) { report.error = 'connect'; return; }
            report.start = clock();
            let base = c.el.currentTime, pos = base, last = clock(), gap = 0;
            player.fadeIn(1, {quick:true});
            while (clock() - report.start < seconds + 2) {
              await new Promise(r => setTimeout(r,100));
              const t = clock(), next = c.el.currentTime;
              if (next > pos + 0.001) last = t;
              else gap = Math.max(gap,t-last);
              pos = next;
              report.media = pos - base;
              report.wall = t - report.start;
              report.gap = gap;
              if (c.el.error || c.el.ended || c.el.paused || player.current !== c || gap >= 3) break;
              if (report.media >= seconds && report.wall >= seconds) {
                report.ok = gap < 1;
                break;
              }
            }
          } catch { report.error = 'player'; }
          finally { player.stop(); resolve(report); }
        };
      });
    }, {id,url,seconds});
    await page.click('button',{timeout:8000});
    await page.waitForFunction(() => window.done, null, {timeout:(seconds+35)*1000});
    Object.assign(result,await page.evaluate(() => window.done));
  } catch { result.error = 'harness'; result.ok = false; }
  finally { await page.close(); }
  console.log(JSON.stringify(result));
}
try {
  await Promise.all(Array.from({length:Math.min(queue.length,jobs)},async (_,i) => {
    await wait(i*350);
    while (queue.length) { await trial(queue.shift()); await wait(350); }
  }));
} finally { await browser.close(); }
