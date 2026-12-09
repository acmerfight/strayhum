// Read-only playback diagnostics. No clips, signed URLs, headers or listener data are saved.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import {visit,inspect} from './yunting-origin.js';
const {CHANNEL,PROXY,REGION,SHARD='0',SHARDS='1',JOBS='10',MODE='official'}=process.env;
const part=(arr)=>arr.filter((x,i)=>i%Number(SHARDS)===Number(SHARD));
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const jobs=Number(JOBS);
const files = new Map(['../src/player.js','../src/yunting.js','../src/listening.js','../src/station-playlists.js',
  '../../worker/relay-sources.js','../node_modules/hls.js/dist/hls.light.min.mjs'].map(file =>
  [file.endsWith('.mjs') ? '/hls.mjs' : '/' + file.replace(/^(\.\.\/)+/, ''), readFileSync(new URL(file, import.meta.url))]));
for (const name of ['legacy', '_md', '_u64', 'utils']) {
  files.set('/hashes/' + name + '.js', readFileSync(new URL('../node_modules/@noble/hashes/' + name + '.js', import.meta.url)));
}
const browser = await chromium.launch({
  channel: CHANNEL || undefined, proxy: PROXY ? {server:PROXY} : undefined,
  args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding'],
});
async function trial({id, url, line,seconds=60}) {
  const page = await browser.newPage();
  const result = {id, line, region: REGION, seconds, source: createHash('sha256').update(url.split("?key=")[0]).digest('hex'), at: new Date().toISOString()};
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
            const add=MediaSource.prototype.addSourceBuffer;
            MediaSource.prototype.addSourceBuffer=function(mime){const b=add.call(this,mime);report.codec=mime;return b};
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
  if (line==='official') delete result.source;
  console.log(JSON.stringify(result,(_,x)=>typeof x==='number'?Math.round(x*1000)/1000:x));
  return result.ok;
}
async function run(queue, task) {
 await Promise.all(Array.from({length:Math.min(jobs,queue.length)},async(_,i)=>{
   await wait(250*i);
   while(queue.length)await task(queue.shift());
 }));
}
try{
 if(MODE==='official'){
 const targets=part(read('batch.json')),queue=[];
 await visit(browser,targets,async(s,url)=>{
   if(!url){console.log(JSON.stringify({id:s.id,region:REGION,line:'official',ok:false,error:'directory'}));return}
   queue.push({id:s.id,url:url.href,line:'official'});
 });
 await run(queue,trial);
 }else{
 const candidates=read('five.json');
 const file='/src/station-playlists.js',code=files.get(file).toString();
 const extra=candidates.filter(x=>x.post).map(x=>JSON.stringify(x)).join(',');
 if(extra)files.set(file,code.replace('export const tingStations = [','export const tingStations = ['+extra+','));
 const routes=part(candidates).filter(x=>!process.env.ONLY||process.env.ONLY.split(',').includes(x.id));
 const queue=routes.flatMap(x=>[{...x,line:'minute1'},{...x,line:'long',seconds:300}]);
 await run(queue,async x=>{if(await trial(x)&&x.line==='minute1'){if(await trial({...x,line:'minute2'}))await trial({...x,line:'minute3'})}});
 }
}finally{await browser.close()}
