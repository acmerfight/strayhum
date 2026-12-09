import { kbsCool } from '../../worker/relay-sources.js';

// Keep renewable playlist addresses out of the station directory.
export const kbsCoolApi = kbsCool.direct;
export const sbsPowerApi = 'https://apis.sbs.co.kr/play-api/1.0/livestream/powerpc/powerfm?protocol=hls&ssl=Y';

// Resolve only these reviewed listings in the browser. The signed playlist and
// audio stay between the listener and the broadcaster's CDN.
export const tingStations = [
  { // Guangdong Music FM 99.3
    id: '2a196f5e-1a14-4f97-b1e3-c4b67d092cfe',
    post: 112, path: '/63/radios/20489/index_20489.m3u8',
  },
  { // Shanghai Dynamic 101 FM 101.7
    id: '5b9133a9-2fc6-4b96-ab0f-a6338a7938ad',
    post: 223, path: '/64/radios/21311/index_21311.m3u8',
  },
  { // 北京音乐广播
    id: 'f82a41ce-251d-459a-bee9-4e2efd5c3982',
    post: 17,
    path: '/62/radios/20356/index_20356.m3u8',
    mainlandDirect: 'https://brtv-radiolive.rbc.cn/alive/fm974.m3u8',
  },
  { // 上海经典音乐广播 FM94.7
    id: '0c2da55a-4ea0-45a6-b3a9-b8281dca1b2f',
    post: 57,
    path: '/64/radios/21316/index_21316.m3u8',
  },
  { // 上海流行音乐广播 Love Radio FM103.7
    id: 'c05ff130-8e23-43fa-b44b-d9c4da056041',
    post: 58,
    path: '/64/radios/21313/index_21313.m3u8',
  },
  { // 安徽音乐广播
    id: 'e62533b7-b404-433e-a388-26c5fc519002',
    post: 64,
    path: '/70/radios/20601/index_20601.m3u8',
    direct: 'https://satellitepull.cnr.cn/live/wxahyygb/playlist.m3u8',
  },
  { // 安徽戏曲广播
    id: '96653f00-59ed-4ecb-9682-bc5fd55f8b92',
    post: 69,
    path: '/70/radios/20607/index_20607.m3u8',
    direct: 'https://satellitepull.cnr.cn/live/wxahxqgb/playlist.m3u8',
  },
  { // 厦门音乐广播
    id: '598d4b07-238a-437a-9d4e-bb26215f4385',
    post: 103,
    path: '/74/radios/21897/index_21897.m3u8',
  },
  { // 深圳飞扬971 FM97.1
    id: 'b48bcc35-0e45-4ee9-8e4e-439dfe07fb31',
    post: 121,
    path: '/62/radios/20498/index_20498.m3u8',
    direct: 'https://satellitepull.cnr.cn/live/wxszfy971/playlist.m3u8',
  },
  { // 怀集音乐之声
    id: '24711f7f-8ff5-4141-8e0f-ab17f3da1b89',
    post: 153,
    path: '/82/radios/22518/index_22518.m3u8',
  },
  { // 四川岷江音乐广播
    id: '2dd8574f-d5bf-4015-94a6-5ac32c61bff3',
    post: 159,
    path: '/62/radios/20447/index_20447.m3u8',
  },
  { // 海南音乐广播
    id: 'dcd3e0d8-9bdc-4e0b-8ab2-4204659c3537',
    post: 206,
    path: '/63/radios/20543/index_20543.m3u8',
    direct: 'https://satellitepull.cnr.cn/live/wxhainyygb/playlist.m3u8',
  },
  { // 河北音乐广播
    id: 'eef8daa9-1fbb-4544-acc1-19cb44091268',
    post: 243,
    path: '/60/radios/20381/index_20381.m3u8',
    direct: 'https://radio.pull.hebtv.com/live/hebyy.m3u8',
  },
  { // 石家庄音乐广播
    id: '95ad11ab-923d-48ea-bc07-f26f15632d11',
    post: 252,
    path: '/81/radios/20767/index_20767.m3u8',
  },
  { // 唐山音乐广播
    id: 'cb7b77ed-bf66-4fc3-8da9-82ac508c59ce',
    post: 258,
    path: '/89/radios/22132/index_22132.m3u8',
  },
  { // 江西音乐广播
    id: '1e6a56c3-d5c3-45a7-8292-2b4cc01e1131',
    post: 330,
    path: '/62/radios/20509/index_20509.m3u8',
  },
  { // 陕西音乐广播
    id: 'b1ac53da-6e94-41f4-95c1-fcd9bf1cc4a4',
    post: 341,
    path: '/70/radios/20561/index_20561.m3u8',
    direct: 'https://satellitepull.cnr.cn/live/wxsxxyygb/playlist.m3u8',
  },
  { // 内蒙古音乐之声
    id: 'cb51cc7b-b78d-4ecd-a84e-5743286f1582',
    post: 351,
    path: '/70/radios/20572/index_20572.m3u8',
    direct: 'https://satellitepull.cnr.cn/live/wx32nmgyygb/playlist.m3u8',
  },
  { // 云南音乐广播
    id: 'e6738a6d-977d-46b6-a2a6-11dff5f6109f',
    post: 377,
    path: '/65/radios/20592/index_20592.m3u8',
  },
  { // 昆明汽车音乐广播 FM95.4
    id: '0dd8200b-e378-4416-a58f-6f6ddf5877bd',
    post: 386,
    path: '/76/radios/22312/index_22312.m3u8',
  },
  { // 黑龙江音乐广播
    id: '4559582e-6dcb-4e3c-b20f-bbd9d87a66f8',
    post: 428,
    path: '/63/radios/20552/index_20552.m3u8',
  },
  { // 大庆音乐广播
    id: '76f06d15-fadf-44f4-96d3-b562c08639cd',
    post: 436,
    path: '/74/radios/12465/index_12465.m3u8',
  },
  { // 浙江音乐调频
    id: '64124c98-bcd4-4a6a-a5c3-089c0b0f512d',
    post: 446,
    path: '/62/radios/20928/index_20928.m3u8',
  },
  { // 江苏经典流行音乐广播
    id: 'd3eda505-e9d9-4c43-bb42-dae83d9566f6',
    post: 490,
    path: '/60/radios/20414/index_20414.m3u8',
    mainlandDirect: 'https://lzlive.vojs.cn/2wtSfrS/92/live.m3u8',
  },
  { // 无锡音乐广播
    id: 'ff4cde12-7513-11e9-af37-52543be04c81',
    post: 507,
    path: '/80/radios/21442/index_21442.m3u8',
  },
  { // 常州音乐广播
    id: '97085316-0ef6-4560-a71c-9c6d264929a1',
    post: 530,
    path: '/78/radios/21610/index_21610.m3u8',
  },
  { // 苏州都市音乐广播
    id: '3e52700f-c0ed-4c30-b53b-ae1912a2164b',
    post: 534,
    path: '/70/radios/20697/index_20697.m3u8',
  },
  { // 山西音乐广播
    id: 'e662b67d-971e-4969-ba52-6932e9581e1f',
    post: 580,
    path: '/71/radios/20637/index_20637.m3u8',
  },
  { // 郑州音乐广播
    id: '346be08a-3a56-428f-a0ef-885ad60c2920',
    post: 598,
    path: '/65/radios/20717/index_20717.m3u8',
  },
  { // 济南音乐广播
    id: '4260076d-e6d9-4e49-a3b2-d554f4cb0a7e',
    post: 617,
    path: '/81/radios/21695/index_21695.m3u8',
  },
  { // 青岛音乐•体育广播
    id: 'e826269f-751c-11e9-af37-52543be04c81',
    post: 627,
    path: '/67/radios/21005/index_21005.m3u8',
  },
  { // 东营交通音乐广播
    id: '4da2ad4e-853f-4c33-ac55-ce6a7dc1c0f5',
    post: 662,
    path: '/74/radios/20992/index_20992.m3u8',
  },
  { // 青海交通音乐广播 FM97.2
    id: '81c5e1b3-d01e-4ca3-b1cc-59e2a1fbaa83',
    post: 664,
    path: '/70/radios/20616/index_20616.m3u8',
  },
  { // 广西文艺广播 FM950广西音乐台
    id: 'f544ee28-180e-4b6a-9c28-d19188857334',
    post: 717,
    path: '/73/radios/20590/index_20590.m3u8',
  },
  { // 西安音乐广播
    id: 'e9892d85-f351-460e-9578-7c715595528a',
    post: 758,
    path: '/84/radios/21135/index_21135.m3u8',
    mainlandDirect: 'https://stream3.xiancity.cn/4/sd/live.m3u8',
  },
  { // 广州汽车音乐电台金曲音乐广播
    id: '1d955c18-a5b3-4263-9a2d-e66b81a1ae61',
    post: 789,
    path: '/71/radios/20730/index_20730.m3u8',
  },
  { // 涿州综合广播年代音乐959
    id: '607c81fe-1537-4afa-bd1c-24f801db8d4c',
    post: 950,
    path: '/65/radios/22399/index_22399.m3u8',
  },
  { // 太原音乐广播
    id: '47881417-36f8-4fe0-ab6a-c6e5cf2d1a58',
    post: 970,
    path: '/82/radios/20787/index_20787.m3u8',
  },
  { // 杭州 FM90.7 音乐台
    id: '096ab895-df1f-4bcd-8d02-e8f55a9ade7a',
    post: 976,
    path: '/81/radios/21232/index_21232.m3u8',
  },
  { // 湖州交通文艺广播
    id: 'f38439f5-ccf6-4878-893a-9ab8bdb2f2d7',
    post: 1025,
    path: '/81/radios/20709/index_20709.m3u8',
  },
  { // 郑州经典音乐广播
    id: '82474b99-d140-4dfa-a40d-560b9979beec',
    post: 1078,
    path: '/76/radios/21251/index_21251.m3u8',
  },
  { // 洛阳音乐广播
    id: 'a7b77a3d-409c-4597-b309-c8c04e239e94',
    post: 1281,
    path: '/76/radios/21249/index_21249.m3u8',
  },
  { // 宁夏音乐广播
    id: '55eadfe3-1c31-4f8d-992a-58085f97acef',
    post: 4041,
    path: '/55/radios/21701/index_21701.m3u8',
    direct: 'https://satellitepull.cnr.cn/live/wxnxyygb/playlist.m3u8',
  },
  { // FM90.7 威海音乐广播
    id: '7c500c14-4a64-4bac-9db0-dfa988527029',
    post: 7458,
    path: '/74/radios/20991/index_20991.m3u8',
  },
  { // 辽宁经典音乐广播
    id: 'f4f2db19-3924-45c3-b6d0-ca14d8812713',
    post: 10983,
    path: '/65/radios/20819/index_20819.m3u8',
  },
  { // 南通音乐生活广播
    id: '12642a45-98ae-4f42-a3d7-fe51a23ed43d',
    post: 11029,
    path: '/73/radios/20875/index_20875.m3u8',
  },
  { // 哈尔滨古典音乐广播
    id: '9bb3c006-3495-4f59-b3bd-eed3a549b1cf',
    post: 11116,
    path: '/83/radios/20841/index_20841.m3u8',
  },
  { // 秦皇岛体育音乐广播
    id: '2c054f44-b146-4525-aa60-8f08505eeaf5',
    post: 11410,
    path: '/83/radios/20764/index_20764.m3u8',
  },
  { // 温州音乐之声
    id: '4e7b7913-6775-40b0-9050-6d7b9843868d',
    post: 11418,
    path: '/86/radios/20916/index_20916.m3u8',
  },
  { // 十堰交通音乐广播
    id: 'f6388e49-c142-43da-88b8-5c1e6da1b48b',
    post: 11422,
    path: '/79/radios/21447/index_21447.m3u8',
  },
  { // 攀枝花交通音乐广播
    id: 'c3b3b7b0-6c79-4ca3-a56b-d2db2a2fcc78',
    post: 11426,
    path: '/73/radios/21719/index_21719.m3u8',
  },
  { // 恩施交通音乐广播
    id: '4fa391d6-9654-47ad-a587-bab68bae6c90',
    post: 11457,
    path: '/80/radios/21461/index_21461.m3u8',
  },
  { // 眉山交通音乐广播
    id: 'f00db133-5e11-4cc8-8429-04a429f6dc5c',
    post: 11493,
    path: '/59/radios/21549/index_21549.m3u8',
  },
  { // 扬州经济音乐广播 YES FM94.9
    id: 'ce0ebc93-bcf4-4ee0-ad1f-790e6c887e65',
    post: 11501,
    path: '/73/radios/20862/index_20862.m3u8',
  },
  { // AsiaFM 成都 FM96.5
    id: '9fed76be-4d4f-4956-a766-7eae9647f025',
    post: 11552,
    path: '/67/radios/21851/index_21851.m3u8',
  },
  { // 新疆990音乐广播
    id: '09bd8dac-b544-4613-b284-717737e1dbc9',
    post: 13284,
    path: '/71/radios/21761/index_21761.m3u8',
  },
  { // AI 潮流音乐台 · Big Radio
    id: 'a056df5d-5c4b-11ea-be63-52543be04c81',
    post: 13516,
    path: '/76/radios/21173/index_21173.m3u8',
  },
  { // 武安融媒综合广播
    id: 'ba0b483f-f7df-4b19-82ad-79c927677816',
    post: 13532,
    path: '/55/radios/21493/index_21493.m3u8',
  },
  { // 鹿泉区FM87.3犀牛电台
    id: '3c6b5916-ddf3-4815-b639-b9df7f548286',
    post: 13534,
    path: '/67/radios/22070/index_22070.m3u8',
  },
  { // 北海交通音乐广播 BTR FM99.1
    id: '79c39964-7e15-4362-a91d-621b3b3af8c2',
    post: 14137,
    path: '/79/radios/21650/index_21650.m3u8',
  },
  { // 双流FM100.9空港之声
    id: 'a8c3e23a-cd9f-4277-8a85-09b8e6734d87',
    post: 16468,
    path: '/57/radios/22255/index_22255.m3u8',
  },
  { // 宁波音乐广播
    id: '8f141196-fa26-4e1d-ac3f-d52dbec88e84',
    post: 16488,
    path: '/67/radios/20923/index_20923.m3u8',
  },
  { // 鹰潭交通音乐广播
    id: 'b11f884b-391c-4914-acf6-63f0cc6ff421',
    post: 16564,
    path: '/77/radios/21748/index_21748.m3u8',
  },
  { // 阳泉最爱音乐台
    id: '7ed6fa69-00d0-405c-a223-63a732f5015b',
    post: 16605,
    path: '/90/radios/22140/index_22140.m3u8',
  },
  { // 乌海交通音乐广播
    id: '4bd536f0-9f2a-4cd7-a09f-cfad256f5eff',
    post: 16674,
    path: '/82/radios/21814/index_21814.m3u8',
  },
  { // 安庆交通音乐广播
    id: 'd6399d4e-c49c-4985-9fd3-40e84e04ec13',
    post: 16711,
    path: '/78/radios/21328/index_21328.m3u8',
  },
  { // FM89.8烟台汽车音乐广播
    id: 'e3000cbd-7464-11e9-af37-52543be04c81',
    post: 20202,
    path: '/81/radios/21583/index_21583.m3u8',
  },
].map(station => ({
  ...station, url: `https://tingfm.net/wp-json/query/wndt_streams?post_id=${station.post}&in_web=true`,
}));

// Non-commercial directory integration. Only accept the reviewed programme;
// no signed URLs are persisted or served by the Worker.
const ting = new Map(tingStations.map(station => [station.url, station]));

function cloudRadio(result, station) {
  if (result?.status === 1 && String(result.data?.ID) === String(station.post) && Array.isArray(result.data.streams)) {
    for (const stream of result.data.streams) {
      if (stream?.type !== 'm3u8' || typeof stream.url !== 'string') continue;
      let url;
      try { url = new URL(stream.url); } catch { continue; }
      if (url.origin === 'https://ytcast.radio.cn' && url.pathname === station.path &&
          !url.username && !url.password && !url.hash && url.searchParams.get('key') && url.searchParams.get('time')) {
        return url.href;
      }
    }
  }
  throw new Error('Missing verified radio playlist');
}

export function needsStationPlaylist(endpoint) {
  return ting.has(endpoint) || endpoint === kbsCoolApi || endpoint === kbsCool.url || endpoint === sbsPowerApi;
}

export async function stationPlaylist(endpoint, fetchPlaylist = fetch, signal) {
  if (!needsStationPlaylist(endpoint)) throw new Error('Unknown station playlist');
  const station = ting.get(endpoint);
  const deadline = AbortSignal.timeout(6000);
  const response = await fetchPlaylist(endpoint, {
    ...(station && { credentials: 'omit', redirect: 'error' }),
    cache: 'no-store', signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
  });
  if (!response.ok) throw new Error('Station playlist unavailable');
  if (station) return cloudRadio(await response.json(), station);
  const kbs = endpoint !== sbsPowerApi;
  const address = kbs
    ? (await response.json()).channel_item?.find(item => item.media_type === 'radio' && item.channel_code === '25')?.service_url
    : (await response.text()).trim();
  const url = new URL(address);
  const expected = kbs ? 'https://2fm-ad.gscdn.kbs.co.kr/2fm_ad_192_1.m3u8'
    : 'https://radiolive.sbs.co.kr/powerpc/powerfm.stream/playlist.m3u8';
  if (url.origin + url.pathname !== expected || url.username || url.password) throw new Error('Invalid station playlist');
  return url.href;
}
