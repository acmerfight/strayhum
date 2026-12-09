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
const catalog = JSON.parse(buildCatalog());
const ids = IDS && new Set(IDS.split(',').map(id => id.trim()));
const {stations, selection} = listeningCatalog(catalog, [], {edgeRegion: REGION});
const selected = stations.filter(({id, cc}, index) =>
  ['CN','HK','MO','TW'].includes(cc) && (!ids || ids.has(id)) && (SCOPE === 'all' || selection.picks.has(index)));
if (!selected.length || (ids && ids.size !== selected.length)) throw Error('Check audit IDs');
const queue = selected.map(({id, url}) => ({id, url, line:'primary'}));
if (process.env.INCLUDE_BACKUPS === '1') {
  for (const {id, backupUrl} of selected) {
    if (backupUrl) queue.push({id, url:backupUrl, line:'backup'});
  }
}
const files = new Map([
  '../src/player.js','../src/listening.js','../src/station-playlists.js',
  '../src/radio-sources.js','../src/yunting-url.js','../src/yunting.js',
  '../../worker/relay-sources.js','../node_modules/hls.js/dist/hls.light.min.mjs'].map(file =>
  [file.endsWith('.mjs') ? '/hls.mjs' : '/' + file.replace(/^(\.\.\/)+/, ''), readFileSync(new URL(file, import.meta.url))]));
for (const name of ['legacy', '_md', '_u64', 'utils']) {
  files.set('/hashes/' + name + '.js', readFileSync(new URL('../node_modules/@noble/hashes/' + name + '.js', import.meta.url)));
}
const browser = await chromium.launch({
  channel: CHANNEL || undefined, proxy: PROXY ? {server:PROXY} : undefined,
  args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding'],
});
async function trial({id, url, line}) {
  const page = await browser.newPage();
  const result = {id, line, region: REGION, seconds, source: createHash('sha256').update(url).digest('hex'), at: new Date().toISOString()};
  try {
    await page.route('https://strayhum.com/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith('/live/')) return route.continue();
      if (path === '/') return route.fulfill({contentType:'text/html',body:
        '<script type="importmap">{"imports":{"hls.js/light":"/hls.mjs","@noble/hashes/legacy.js":"/hashes/legacy.js"}}</script><button>Test</button><script type="module">import {Player} from "/src/player.js";window.Player=Player</script>'});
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
                report.ok = report.start <= 8 && gap < 1;
                if (!report.ok) report.error = gap >= 1 ? 'stall' : 'slow start';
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
}
try {
  await Promise.all(Array.from({length:Math.min(queue.length,jobs)},async (_,i) => {
    await wait(i*350);
    while (queue.length) { await trial(queue.shift()); await wait(350); }
  }));
} finally { await browser.close(); }
