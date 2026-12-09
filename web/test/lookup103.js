import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const a=[...JSON.parse(read('routes.json')),...JSON.parse(read('alternatives.json')).filter(s=>s.post)];
const src=read('../src/station-playlists.js').replace('export const tingStations = [','export const tingStations = ['+a.map(s=>JSON.stringify(s)).join(',')+',');
const browser=await chromium.launch({channel:'chrome',proxy:process.env.PROXY?{server:process.env.PROXY}:undefined});
try{
const page=await browser.newPage();
await page.route('https://strayhum.com/**',r=>{const p=new URL(r.request().url()).pathname; return r.fulfill(p==='/'?{contentType:'text/html',body:'<title>Check playlist headers</title>'}:{contentType:'text/javascript',body:p.endsWith('station-playlists.js')?src:read('../../worker/relay-sources.js')})});
await page.goto('https://strayhum.com/');
for(let i=0;i<a.length;i+=3){
 const records=await page.evaluate(async items=>{
 const {stationPlaylist}=await import('/src/station-playlists.js');
 return Promise.all(items.map(async ({id,url,post})=>{
 const r={id,post,at:new Date().toISOString()};let t=performance.now();
 try{
 const u=await stationPlaylist(url,async(...args)=>{const res=await fetch(...args);r.lookup=res.status;return res});
 r.ms=Math.round(performance.now()-t);r.valid=true;
 for(let j=0;j<2;j++){
 const res=await fetch(u,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6500)});
 const body=await res.text();
 const seq=body.match(/#EXT-X-MEDIA-SEQUENCE:(\d+)/)?.[1];
 r['manifest'+j]=res.status;r['segments'+j]=(body.match(/#EXTINF:/g)||[]).length;
 if(seq)r['seq'+j]=Number(seq);
 if(!res.ok||!seq||body.includes('#EXT-X-ENDLIST'))break;
 if(!j)await new Promise(done=>setTimeout(done,11500));
 }
 }catch(e){r.error=r.valid?'manifest':r.lookup===200?'validation':'lookup'}
 return r;
 }));
 },a.slice(i,i+3));for(const r of records)console.log(JSON.stringify(r));
}
}finally{await browser.close()}
