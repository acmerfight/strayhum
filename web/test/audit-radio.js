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
  "off17",
  "off17",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://brtv-radiolive.rbc.cn/alive/fm974.m3u8"
 ],
 [
  "17",
  "17",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=17&in_web=true"
 ],
 [
  "off69",
  "off69",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wxahxqgb/playlist.m3u8"
 ],
 [
  "off121",
  "off121",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wxszfy971/playlist.m3u8"
 ],
 [
  "off206",
  "off206",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wxhainyygb/playlist.m3u8"
 ],
 [
  "off243",
  "off243",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://radio.pull.hebtv.com/live/hebyy.m3u8"
 ],
 [
  "off490",
  "off490",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://lzlive.vojs.cn/2wtSfrS/92/live.m3u8"
 ],
 [
  "off64",
  "off64",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wxahyygb/playlist.m3u8"
 ],
 [
  "off226",
  "off226",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wx32hubyygb/playlist.m3u8"
 ],
 [
  "off341",
  "off341",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wxsxxyygb/playlist.m3u8"
 ],
 [
  "off351",
  "off351",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wx32nmgyygb/playlist.m3u8"
 ],
 [
  "off758",
  "off758",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://stream3.xiancity.cn/4/sd/live.m3u8"
 ],
 [
  "off4041",
  "off4041",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://satellitepull.cnr.cn/live/wxnxyygb/playlist.m3u8"
 ],
 [
  "57",
  "57",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=57&in_web=true"
 ],
 [
  "58",
  "58",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=58&in_web=true"
 ],
 [
  "103",
  "103",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=103&in_web=true"
 ],
 [
  "598",
  "598",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=598&in_web=true"
 ],
 [
  "11418",
  "11418",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=11418&in_web=true"
 ],
 [
  "970",
  "970",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=970&in_web=true"
 ],
 [
  "717",
  "717",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=717&in_web=true"
 ],
 [
  "377",
  "377",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=377&in_web=true"
 ],
 [
  "789",
  "789",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=789&in_web=true"
 ],
 [
  "351",
  "351",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=351&in_web=true"
 ],
 [
  "330",
  "330",
  "",
  "CN",
  null,
  null,
  null,
  null,
  "https://tingfm.net/wp-json/query/wndt_streams?post_id=330&in_web=true"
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
