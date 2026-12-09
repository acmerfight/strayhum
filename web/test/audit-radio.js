// Read-only playback diagnostics. No clips, signed URLs, headers or listener data are saved.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { buildCatalog } from '../cn-catalog.js';
import { listeningCatalog } from '../src/region.js';

const { REGION, PROXY, IDS, SCOPE = 'all', AUDIT_SECONDS = '10', JOBS = '4', CHANNEL } = process.env;
const seconds = Number(AUDIT_SECONDS), jobs = Number(JOBS);
if (!['cn', 'global'].includes(REGION) || !['all','picks'].includes(SCOPE) ||
    !Number.isInteger(seconds) || seconds < 8 || seconds > 1800 ||
    !Number.isInteger(jobs) || jobs < 1 || jobs > 12) throw Error('Invalid audit parameters');
const candidates = [
  {
    "id": "477",
    "post": 477,
    "path": "/84/radios/20929/index_20929.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=477&in_web=true"
  },
  {
    "id": "11032",
    "post": 11032,
    "path": "/78/radios/12306/index_12306.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=11032&in_web=true"
  },
  {
    "id": "489",
    "post": 489,
    "path": "/60/radios/20415/index_20415.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=489&in_web=true"
  },
  {
    "id": "11097",
    "post": 11097,
    "path": "/76/radios/21711/index_21711.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=11097&in_web=true"
  },
  {
    "id": "13657",
    "post": 13657,
    "path": "/90/radios/21325/index_21325.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=13657&in_web=true"
  },
  {
    "id": "16360",
    "post": 16360,
    "path": "/85/radios/21219/index_21219.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16360&in_web=true"
  },
  {
    "id": "269",
    "post": 269,
    "path": "/84/radios/20782/index_20782.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=269&in_web=true"
  },
  {
    "id": "16355",
    "post": 16355,
    "path": "/89/radios/22432/index_22432.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16355&in_web=true"
  },
  {
    "id": "125",
    "post": 125,
    "path": "/77/radios/21849/index_21849.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=125&in_web=true"
  },
  {
    "id": "13599",
    "post": 13599,
    "path": "/87/radios/21846/index_21846.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=13599&in_web=true"
  },
  {
    "id": "16543",
    "post": 16543,
    "path": "/90/radios/21076/index_21076.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16543&in_web=true"
  },
  {
    "id": "1259",
    "post": 1259,
    "path": "/87/radios/20940/index_20940.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=1259&in_web=true"
  },
  {
    "id": "753",
    "post": 753,
    "path": "/87/radios/21143/index_21143.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=753&in_web=true"
  },
  {
    "id": "16679",
    "post": 16679,
    "path": "/77/radios/21373/index_21373.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16679&in_web=true"
  },
  {
    "id": "16681",
    "post": 16681,
    "path": "/90/radios/21651/index_21651.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16681&in_web=true"
  },
  {
    "id": "588",
    "post": 588,
    "path": "/59/radios/21346/index_21346.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=588&in_web=true"
  },
  {
    "id": "16387",
    "post": 16387,
    "path": "/88/radios/21243/index_21243.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16387&in_web=true"
  },
  {
    "id": "730",
    "post": 730,
    "path": "/73/radios/20835/index_20835.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=730&in_web=true"
  },
  {
    "id": "16558",
    "post": 16558,
    "path": "/57/radios/20971/index_20971.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16558&in_web=true"
  },
  {
    "id": "16563",
    "post": 16563,
    "path": "/85/radios/21635/index_21635.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16563&in_web=true"
  },
  {
    "id": "560",
    "post": 560,
    "path": "/69/radios/21265/index_21265.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=560&in_web=true"
  },
  {
    "id": "20142",
    "post": 20142,
    "path": "/65/radios/20812/index_20812.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=20142&in_web=true"
  },
  {
    "id": "1083",
    "post": 1083,
    "path": "/59/radios/21299/index_21299.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=1083&in_web=true"
  },
  {
    "id": "16511",
    "post": 16511,
    "path": "/85/radios/21293/index_21293.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=16511&in_web=true"
  }
];
const queue = candidates.flatMap(({id,url}) => [
  {id,url,line:'endurance'}, {id,url,line:'minute-1'}
]);
const files = new Map(['../src/player.js','../src/listening.js','../src/station-playlists.js',
  '../../worker/relay-sources.js','../node_modules/hls.js/dist/hls.light.min.mjs'].map(file =>
  [file.endsWith('.mjs') ? '/hls.mjs' : '/' + file.replace(/^(\.\.\/)+/, ''), readFileSync(new URL(file, import.meta.url))]));
const file = '/src/station-playlists.js';
const code = files.get(file).toString();
const extra = candidates.filter(x => x.id !== '11032').map(x => JSON.stringify(x)).join(',');
files.set(file, code.replace('export const tingStations = [', 'export const tingStations = [' + extra + ','));
const browser = await chromium.launch({
  channel: CHANNEL || undefined, proxy: PROXY ? {server:PROXY} : undefined,
  args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding'],
});
async function trial({id, url, line}) {
  const seconds = line === 'endurance' ? 300 : 60;
  const page = await browser.newPage();
  const result = {id, line, region: REGION, seconds, source: createHash('sha256').update(url).digest('hex'), at: new Date().toISOString()};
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
    const done = await page.waitForFunction(() => window.done, null, {timeout:(seconds+35)*1000});
    Object.assign(result, await done.jsonValue());
  } catch { result.error = 'harness'; result.ok = false; }
  finally { await page.close(); }
  console.log(JSON.stringify(result, (_, x) => typeof x === 'number' ? Math.round(x * 1000) / 1000 : x));
  if (result.ok && ['minute-1','minute-2'].includes(line)) await trial({id,url,line:line === 'minute-1' ? 'minute-2' : 'minute-3'});
}
try {
  await Promise.all(Array.from({length:Math.min(queue.length, 16)},async (_,i) => {
    await wait(i*350);
    while (queue.length) { await trial(queue.shift()); await wait(350); }
  }));
} finally { await browser.close(); }
