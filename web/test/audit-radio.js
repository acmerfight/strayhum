// Read-only playback diagnostics. No clips, signed URLs, headers or listener data are saved.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
const {REGION, CHANNEL, PROXY} = process.env;
const seconds=60, jobs=6, queue=[];
const files = new Map(['../src/player.js','../src/listening.js','../src/station-playlists.js',
  '../../worker/relay-sources.js','../node_modules/hls.js/dist/hls.light.min.mjs'].map(file =>
  [file.endsWith('.mjs') ? '/hls.mjs' : '/' + file.replace(/^(\.\.\/)+/, ''), readFileSync(new URL(file, import.meta.url))]));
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
}
try {
for (let round=1;round<=2;round++){
const p=await browser.newPage();p.setDefaultTimeout(19000);
await p.route('**/*',r=>{let u=new URL(r.request().url());return (/\.radio\.cn$/.test(u.hostname)&&!['media','image','font'].includes(r.request().resourceType())&&!/\.(mp3|m3u8|ts|flv|aac)/.test(u.pathname))?r.continue():r.abort()});
await p.goto('https://www.radio.cn/pc-portal/erji/radioStation.html',{waitUntil:'domcontentloaded',timeout:45000});await p.getByText('上海',{exact:true}).first().waitFor();await p.waitForTimeout(1800);
const wanted=new Set(['356','1313','1316','489','730','498','1311']);
for(let s of '北京 上海 广东'.split(' ')){try{
const [r]=await Promise.all([p.waitForResponse(r=>r.url().includes('appBroadcast/list?')&&r.request().method()==='GET',{timeout:16000}),p.getByText(s,{exact:true}).first().click()]);
let ls=[];function find(a){if(!a||typeof a!=='object')return;if(a.title&&a.contentId)ls.push(a);else Object.values(a).forEach(find)}find(await r.json());
for(let a of ls.filter(x=>wanted.has(String(x.contentId))||/动感101|上海流行/.test(x.title))){
const v=a.playUrlLow;if(!v)continue;const url=new URL(v);url.protocol='https:';if(!['ytcast.radio.cn','ytlive.radio.cn'].includes(url.hostname))continue;
queue.push({id:'yt'+a.contentId,url:url.href,line:'round'+round});
}
}catch{console.error('Directory unavailable:',s)}await p.waitForTimeout(800)}
await p.close();
if(!queue.length)throw Error('No addresses');
  await Promise.all(Array.from({length:Math.min(queue.length,jobs)},async (_,i) => {
    await wait(i*350);
    while (queue.length) { await trial(queue.shift()); await wait(350); }
  }));
}} finally { await browser.close(); }
