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
    "id": "990",
    "post": 990,
    "path": "/71/radios/20703/index_20703.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=990&in_web=true"
  },
  {
    "id": "989",
    "post": 989,
    "path": "/71/radios/20702/index_20702.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=989&in_web=true"
  },
  {
    "id": "639",
    "post": 639,
    "path": "/82/radios/21979/index_21979.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=639&in_web=true"
  },
  {
    "id": "11430",
    "post": 11430,
    "path": "/64/radios/21395/index_21395.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=11430&in_web=true"
  },
  {
    "id": "11500",
    "post": 11500,
    "path": "/90/radios/21959/index_21959.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=11500&in_web=true"
  },
  {
    "id": "11519",
    "post": 11519,
    "path": "/65/radios/20713/index_20713.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=11519&in_web=true"
  },
  {
    "id": "11238",
    "post": 11238,
    "path": "/65/radios/22400/index_22400.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=11238&in_web=true"
  },
  {
    "id": "409",
    "post": 409,
    "path": "/64/radios/21158/index_21158.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=409&in_web=true"
  },
  {
    "id": "417",
    "post": 417,
    "path": "/57/radios/22033/index_22033.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=417&in_web=true"
  },
  {
    "id": "419",
    "post": 419,
    "path": "/74/radios/21954/index_21954.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=419&in_web=true"
  },
  {
    "id": "14114",
    "post": 14114,
    "path": "/74/radios/21887/index_21887.m3u8",
    "url": "https://tingfm.net/wp-json/query/wndt_streams?post_id=14114&in_web=true"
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
