import {chromium} from 'playwright';import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});try{
const p=await b.newPage();p.setDefaultTimeout(19000);
await p.route('**/*',r=>{let u=new URL(r.request().url());return (/\.radio\.cn$/.test(u.hostname)&&!['media','image','font'].includes(r.request().resourceType())&&!/\.(mp3|m3u8|ts|flv|aac)/.test(u.pathname))?r.continue():r.abort()});
await p.goto('https://www.radio.cn/pc-portal/erji/radioStation.html',{waitUntil:'domcontentloaded',timeout:45000});await p.getByText('上海',{exact:true}).first().waitFor();await p.waitForTimeout(1800);
const wanted=new Set(["1005", "1028", "1095", "1135", "1173", "1232", "1249", "1313", "1316", "1328", "1377", "1442", "1447", "1455", "1461", "1493", "1531", "1549", "1583", "1600", "1610", "1650", "1719", "1748", "1761", "1782", "1806", "1814", "1851", "1854", "1949", "2070", "2132", "2140", "2255", "2300", "2312", "2465", "3369", "356", "381", "414", "435", "447", "489", "498", "509", "534", "543", "552", "561", "572", "590", "592", "601", "607", "616", "637", "697", "709", "717", "730", "764", "781", "787", "819", "841", "862", "875", "880", "886", "906", "916", "923", "925", "928", "991", "992"].map(String));
for(let s of '北京 上海 广东 河北 湖南 海南 湖北 吉林 河南 江苏 山东 陕西 浙江 四川 安徽 重庆 福建 甘肃 广西 贵州 黑龙江 江西 辽宁 内蒙古 宁夏 青海 山西 西藏 新疆 云南 新疆兵团'.split(' ')){
try{
const [r]=await Promise.all([p.waitForResponse(r=>r.url().includes('appBroadcast/list?')&&r.request().method()==='GET',{timeout:16000}),p.getByText(s,{exact:true}).first().click()]);
let ls=[];function find(a){if(!a||typeof a!=='object')return;if(a.title&&a.contentId)ls.push(a);else Object.values(a).forEach(find)}find(await r.json());
console.error(s,ls.length);
for(let a of ls.filter(x=>wanted.has(String(x.contentId))||/动感101|上海流行/.test(x.title))){
const v=a.playUrlLow;if(!v)continue;const url=new URL(v);url.protocol='https:';if(!['ytcast.radio.cn','ytlive.radio.cn'].includes(url.hostname))continue;
let entry={at:new Date().toISOString(),s,title:a.title,id:a.contentId,path:url.pathname,stamp:hash(url.href)};
for(let mode of ['official']){let link=new URL(url);if(mode==='plain')link.search='';try{const h=await p.request.get(link.href,{maxRedirects:0,timeout:6000});let text=await h.text();entry[mode]=[h.status(),text.startsWith('#EXTM3U')&&text.includes('#EXTINF'),text.length];await h.dispose()}catch{entry[mode]=['error']}}
entry.ok = entry.official[1] === true;console.log(JSON.stringify(entry));await p.waitForTimeout(260);
}
}catch(e){console.error(s,'error')}await p.waitForTimeout(900)}
}finally{await b.close()}})()
