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
  { // 苏州交通广播
    id: 'd09dc899-4d3e-47f1-abca-6553b0cefa06',
    post: 535,
    path: '/70/radios/20698/index_20698.m3u8',
  },
  { // 大庆交通广播
    id: '79ab918a-043f-466c-bd60-bc7604fc49ad',
    post: 435,
    path: '/74/radios/12466/index_12466.m3u8',
  },
  { // 绵阳交通广播
    id: '7c324c51-e328-4401-91b0-241ea01909f0',
    post: 11032,
    path: '/78/radios/12306/index_12306.m3u8',
  },
  { // 宿迁交通广播
    id: '54227eea-2472-44bd-a8ad-92127f41128a',
    post: 11003,
    path: '/78/radios/21321/index_21321.m3u8',
  },
  { // 常州交通广播
    id: '12885e21-63c8-4707-9a28-26baeb5f83f7',
    post: 528,
    path: '/78/radios/21607/index_21607.m3u8',
  },
  { // 东营生活广播 FM96.9
    id: '4621dc9c-f4aa-44d0-a347-fbbe213cc7b9',
    post: 16576,
    path: '/88/radios/21577/index_21577.m3u8',
  },
  { // 枣庄交通文艺广播
    id: 'bb0dcca9-0248-480d-92b6-34374f2af47e',
    post: 651,
    path: '/70/radios/21001/index_21001.m3u8',
  },
  { // 海宁大潮之声 FM96
    id: '5b94045f-e088-460b-9480-e181219d777e',
    post: 16501,
    path: '/73/radios/21629/index_21629.m3u8',
  },
  { // 邯郸交通广播
    id: 'ecd818c7-08e0-406e-b506-44e2ffe26c33',
    post: 264,
    path: '/89/radios/20775/index_20775.m3u8',
  },
  { // 长春城市生活广播 FM106.3
    id: '04dde234-7c54-11ea-8a3b-52543be04c81',
    post: 11554,
    path: '/83/radios/20830/index_20830.m3u8',
  },
  { // 泉州交通广播 FM90.4
    id: '6b2860e0-8253-4cf6-a834-4da7d0af7804',
    post: 1016,
    path: '/69/radios/21205/index_21205.m3u8',
  },
  { // 周口综合广播
    id: '183c03ce-2f2f-4908-8783-90be6b817284',
    post: 16393,
    path: '/86/radios/21519/index_21519.m3u8',
  },
  { // 包头交通广播
    id: '51ff0c65-86bf-444d-abc4-9bd3318ee4b7',
    post: 363,
    path: '/78/radios/20804/index_20804.m3u8',
  },
  { // 宜昌音乐广播 FM100.6
    id: '3f8bbb0a-3764-468b-a717-2e70ac9e3112',
    post: 13844,
    path: '/75/radios/21033/index_21033.m3u8',
  },
  { // 南宁交通广播 FM107.4
    id: '4996a5dd-0eaa-4268-a35d-6251ea0d80b9',
    post: 11256,
    path: '/82/radios/21090/index_21090.m3u8',
  },
  { // 阳泉交通广播
    id: '0b95579d-fdce-44e0-8262-006c83b01da1',
    post: 16597,
    path: '/90/radios/20799/index_20799.m3u8',
  },
  { // 四川城市之音
    id: '7dcaf0ff-6dbc-4881-a2d7-48731adcad26',
    post: 164,
    path: '/62/radios/20450/index_20450.m3u8',
  },
  { // 上海戏曲广播
    id: '739a3d6b-5c50-472f-8f0a-6f2d6158a19b',
    post: 55,
    path: '/69/radios/21314/index_21314.m3u8',
  },
  { // 徐州音乐广播 FM91.9
    id: 'f4e04ea4-c270-44b9-9bf7-5ed72cd587b3',
    post: 11220,
    path: '/76/radios/21503/index_21503.m3u8',
  },
  { // 宿迁汽车音乐台
    id: 'e243ceba-015e-4f06-9c0e-c1fc67f368b6',
    post: 16416,
    path: '/78/radios/21323/index_21323.m3u8',
  },
  { // 吴江综合广播 FM89.1
    id: 'e9cdb8b4-8f6b-46aa-8438-459c613e4715',
    post: 20023,
    path: '/80/radios/21624/index_21624.m3u8',
  },
  { // 衡阳综合广播 FM98.9
    id: '69b063aa-fd65-45dc-9047-b1a50cd46ffc',
    post: 11072,
    path: '/79/radios/21417/index_21417.m3u8',
  },
  { // 宿州交通音乐广播 FM96.1
    id: 'd20646c9-df84-4fbf-a418-6936abb21af5',
    post: 11102,
    path: '/86/radios/21335/index_21335.m3u8',
  },
  { // 潍坊城市之声 FM100.8
    id: '079b1fb9-3cfa-4d63-b0c2-80b728bcb194',
    post: 11251,
    path: '/79/radios/11774/index_11774.m3u8',
  },
  { // 靖江交通音乐广播
    id: '4c48f89d-f88c-41d0-8d7d-bd8f024b20fc',
    post: 11412,
    path: '/67/radios/20432/index_20432.m3u8',
  },
  { // 济宁交通文艺广播
    id: '01ddf936-2eba-4ecb-ae73-abbbf59bc6d3',
    post: 11429,
    path: '/78/radios/21237/index_21237.m3u8',
  },
  { // 衡水文艺广播 FM96.1
    id: '4b54d874-1337-441b-8348-e3a87d46e809',
    post: 13459,
    path: '/60/radios/20389/index_20389.m3u8',
  },
  { // 江西潮台969
    id: '44fbcc1f-c631-4607-ba0e-0cd178d36de0',
    post: 13684,
    path: '/64/radios/21235/index_21235.m3u8',
  },
  { // 杭州交通广播 FM91.8
    id: '078035fb-1bb2-44bd-87d7-1044b18b9e67',
    post: 16489,
    path: '/81/radios/20924/index_20924.m3u8',
  },
  { // 济宁生活广播 FM107
    id: '63c5d94b-2acb-42a6-b961-fa4250a5a4ee',
    post: 16571,
    path: '/74/radios/21011/index_21011.m3u8',
  },
  { // 太原老年之声广播
    id: 'ac2453f0-fb06-4f69-8580-c5fddff042e9',
    post: 16598,
    path: '/82/radios/21227/index_21227.m3u8',
  },
  { // 山西文艺广播 FM101.5
    id: '14ca09aa-9291-4ebc-b0f9-0ff427a93f1b',
    post: 583,
    path: '/71/radios/20636/index_20636.m3u8',
  },
  { // 太原交通广播 FM107
    id: 'ba4e687f-d644-4db7-acd8-64c02e8b9137',
    post: 585,
    path: '/72/radios/20797/index_20797.m3u8',
  },
  { // 周口交通广播 FM89.3
    id: '8b6a9237-6669-4a2b-968f-3a65c9dc99b4',
    post: 609,
    path: '/89/radios/21015/index_21015.m3u8',
  },
  { // 烟台音乐广播 FM105.9
    id: 'd063d8b6-e0cc-45e5-a94d-76a917286d88',
    post: 622,
    path: '/77/radios/21377/index_21377.m3u8',
  },
  { // 青海经济生活广播
    id: '45241a46-ec21-4f0d-998d-4b4fb82f7313',
    post: 665,
    path: '/70/radios/20617/index_20617.m3u8',
  },
  { // 海南国际旅游岛之声
    id: '4e8a35e1-0081-4bbb-9908-9537e7cafb03',
    post: 1075,
    path: '/69/radios/21099/index_21099.m3u8',
  },
  { // 长沙新闻广播 FM105
    id: '6cca27c2-7ce8-4b12-b908-f54f7c70fc95',
    post: 1036,
    path: '/out/CSXWGB-H/index.m3u8',
  },
  { // 台州音乐广播 FM100.1
    id: '6270f3ce-e90d-45bf-9a3c-a8bd992a275f',
    post: 16481,
    path: '/87/radios/20906/index_20906.m3u8',
  },
  { // 合肥文艺广播 FM87.6
    id: '8e4e5c5d-2aac-4a3c-9cea-10b56ad644f8',
    post: 16709,
    path: '/81/radios/21277/index_21277.m3u8',
  },
  { // 重庆永川之声 FM100.7
    id: '05575706-4776-42e1-a760-2ca2f8dd5def',
    post: 11222,
    path: '/85/radios/21451/index_21451.m3u8',
  },
  { // 南阳交通广播
    id: '24053de2-301c-47ad-80b8-3c3f0fbfe9c6',
    post: 601,
    path: '/77/radios/21408/index_21408.m3u8',
  },
  { // 南昌交通广播 FM95.1
    id: '1d1d39a0-9653-471f-af01-45a390e74308',
    post: 724,
    path: '/67/radios/20975/index_20975.m3u8',
  },
  { // 广州GZFM88.0
    id: '1b3f96d9-d1f8-11e9-a861-52543be04c81',
    post: 791,
    path: '/71/radios/20729/index_20729.m3u8',
  },
  { // 邯郸都市生活广播
    id: '7b19084a-18f8-4c9f-8b2b-190a23274570',
    post: 16361,
    path: '/89/radios/21222/index_21222.m3u8',
  },
  { // 嘉兴音乐广播
    id: '4d6f68f8-8574-4a4b-9ab0-453b39738bd3',
    post: 477,
    path: '/84/radios/20929/index_20929.m3u8',
  },
  { // 江苏音乐广播
    id: '2f380320-0fdf-4225-8498-810c65879867',
    post: 489,
    path: '/60/radios/20415/index_20415.m3u8',
  },
  { // 淮安汽车音乐广播
    id: '61f4b617-2dfc-5b72-bd70-1906f9d74210',
    post: 11097,
    path: '/76/radios/21711/index_21711.m3u8',
  },
  { // 丽水交通音乐广播
    id: '151db960-d13e-4627-a5e7-229bb95a19a8',
    post: 13657,
    path: '/90/radios/21325/index_21325.m3u8',
  },
  { // 沧州交通音乐广播
    id: '5e19d89f-20a5-419a-bc23-e1a00efd6b9a',
    post: 269,
    path: '/84/radios/20782/index_20782.m3u8',
  },
  { // 顺义人民广播电台
    id: '61e3dd70-ac19-48c4-ac54-92e9d33b4626',
    post: 16355,
    path: '/89/radios/22432/index_22432.m3u8',
  },
  { // 东莞交通音乐广播
    id: '363361a3-302b-5b83-8b42-c490a3bf8899',
    post: 125,
    path: '/77/radios/21849/index_21849.m3u8',
  },
  { // 惠州音乐广播FM907
    id: 'c2879273-e2e8-5ec1-b727-b8f93e7dd139',
    post: 13599,
    path: '/87/radios/21846/index_21846.m3u8',
  },
  { // 汕头音乐广播
    id: 'cee5c21e-8c2d-5cbb-8254-bed2819e779d',
    post: 16543,
    path: '/90/radios/21076/index_21076.m3u8',
  },
  { // 芜湖音乐故事广播
    id: '045413e8-89f9-4398-804b-7fd4903022b4',
    post: 1259,
    path: '/87/radios/20940/index_20940.m3u8',
  },
  { // 兰州交通音乐广播
    id: '6621d0a4-395e-4d1e-8821-f40622bd5429',
    post: 753,
    path: '/87/radios/21143/index_21143.m3u8',
  },
  { // 钦州海豚之声
    id: '09d9dd85-0630-4315-ad2c-da8333bf32e5',
    post: 16679,
    path: '/77/radios/21373/index_21373.m3u8',
  },
  { // 梧州交通音乐广播
    id: '875b72cc-5f94-5147-84f2-be0f0494b23b',
    post: 16681,
    path: '/90/radios/21651/index_21651.m3u8',
  },
  { // 魅力881河南音乐广播
    id: 'ed7933a8-7e80-4e95-a0b8-401db45c4ff7',
    post: 588,
    path: '/59/radios/21346/index_21346.m3u8',
  },
  { // 哈尔滨音乐广播
    id: '8bcd92c2-ab19-4ff3-b9cf-9edf29211219',
    post: 730,
    path: '/73/radios/20835/index_20835.m3u8',
  },
  { // 赣州交通音乐广播
    id: 'ada157bf-dc7d-47c9-8fa9-ab4eaa4267b2',
    post: 16558,
    path: '/57/radios/20971/index_20971.m3u8',
  },
  { // 宜春交通音乐广播
    id: '538757cd-3cbd-4f26-92f9-c331e2a46454',
    post: 16563,
    path: '/85/radios/21635/index_21635.m3u8',
  },
  { // 大连少儿音乐广播
    id: '3d3c045f-84c4-4058-ab51-b4ffac53ca44',
    post: 560,
    path: '/69/radios/21265/index_21265.m3u8',
  },
  { // 营口音乐之声
    id: '408aa71a-a4ae-4192-a6e2-1ffaca81d64f',
    post: 20142,
    path: '/65/radios/20812/index_20812.m3u8',
  },
  { // FM100.1包头汽车音乐广播
    id: '9c1ca726-d843-4f02-aa75-b43d0408882d',
    post: 1083,
    path: '/59/radios/21299/index_21299.m3u8',
  },
  { // 银川交通音乐广播
    id: 'e7a5c02e-f993-41ad-82ed-def42020c814',
    post: 16511,
    path: '/85/radios/21293/index_21293.m3u8',
  },
  { // 山东经典音乐广播
    id: '6c5edef4-6a79-4ec7-84f7-b8430bcd0e4f',
    post: 990,
    path: '/71/radios/20703/index_20703.m3u8',
  },
  { // 山东音乐广播
    id: 'b9122011-21f1-4a11-937c-642dbab29635',
    post: 989,
    path: '/71/radios/20702/index_20702.m3u8',
  },
  { // 潍坊经济广播
    id: 'b4b27599-0813-40de-9212-f04108182ce3',
    post: 639,
    path: '/82/radios/21979/index_21979.m3u8',
  },
  { // 淄博交通音乐广播
    id: '7373cb57-a2e4-5b20-a225-427b1f2f8863',
    post: 11430,
    path: '/64/radios/21395/index_21395.m3u8',
  },
  { // 临汾音乐广播
    id: 'b0a9d1cc-dd57-4c87-9953-19b6873315a4',
    post: 11500,
    path: '/90/radios/21959/index_21959.m3u8',
  },
  { // 延安交通音乐广播
    id: '8e5128e0-0db7-406b-81c4-554594b936c3',
    post: 11519,
    path: '/65/radios/20713/index_20713.m3u8',
  },
  { // 成都潮台88.7
    id: 'e07fb62f-19cf-4395-9294-2bd0d50e2221',
    post: 11238,
    path: '/65/radios/22400/index_22400.m3u8',
  },
  { // 新疆音乐广播
    id: 'f1a9186a-c686-4691-a47f-20783c8536ca',
    post: 409,
    path: '/64/radios/21158/index_21158.m3u8',
  },
  { // 克拉玛依融媒FM97.1音乐广播
    id: 'cc589f96-86e5-4611-901d-a75cbb4d851d',
    post: 417,
    path: '/57/radios/22033/index_22033.m3u8',
  },
  { // 伊犁交通音乐广播
    id: '652dfbb1-06d3-4546-ad18-47925b22d6b0',
    post: 419,
    path: '/74/radios/21954/index_21954.m3u8',
  },
  { // 伊犁之声汽车音乐电台
    id: '8e879af8-6ae7-4f00-89a2-a498c4aa023e',
    post: 14114,
    path: '/74/radios/21887/index_21887.m3u8',
  },
  { // 临海人民广播电台
    id: '89fc2191-e11f-4007-a206-28ef2a1033bf',
    post: 11144,
    path: '/62/radios/22160/index_22160.m3u8',
  },
  { // 宜昌魅力930
    id: '2f89772b-0ec5-5853-aadb-d8fd658128d5',
    post: 11250,
    path: '/71/radios/12281/index_12281.m3u8',
  },
  { // 保定经典964
    id: '239166b8-b833-57ef-8cba-316c099a4e11',
    post: 16360,
    path: '/85/radios/21219/index_21219.m3u8',
  },
  { // 北京969经典调频
    id: '6c208291-5890-5cf0-9b6f-016c2d133f58',
    post: 946,
    path: '/76/radios/21254/index_21254.m3u8',
  },
  { // 郑州文体旅游广播
    id: '75e8a270-df28-419e-9c1d-4e4b91bd229b',
    post: 13518,
    path: '/76/radios/21247/index_21247.m3u8',
  },
  { // 长春UFM880
    id: 'e18a1d86-7c54-11ea-8a3b-52543be04c81',
    post: 16638,
    path: '/85/radios/21274/index_21274.m3u8',
  },
  { // 德阳经济生活广播
    id: '1d7d4de8-c2f1-47fe-81c8-7cadd6c1e0e2',
    post: 11450,
    path: '/72/radios/21545/index_21545.m3u8',
  },
  { // 渭南交通广播
    id: '46b06bb7-69e7-57bd-82d8-f672909d99b8',
    post: 16658,
    path: '/89/radios/21920/index_21920.m3u8',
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

// Stable catalog identifiers only. A fresh first-party playlist is required per connection.
export const yuntingStations = [
  { channel: '3292', province: '130000', title: '经典913', path: '/84/radios/13292/index_13292.m3u8' },
  { channel: '2207', province: '500000', title: '开州区广播电视台广播节目', path: '/64/radios/12207/index_12207.m3u8' },
  { channel: '3464', province: '230000', title: '北安综合广播', path: '/65/radios/13464/index_13464.m3u8' },
  { channel: '2492', province: '320000', title: '徐州铜山经典942音乐广播', path: '/55/radios/12492/index_12492.m3u8' },
  { channel: '2179', province: '370000', title: '潍坊音乐广播', path: '/82/radios/12179/index_12179.m3u8' },
].map(s => ({ ...s, url: 'https://www.radio.cn/pc-portal/erji/radioStation.html#channel=' + s.channel }));
const yunting = new Map(yuntingStations.map(s => [s.url, s]));

export function needsStationPlaylist(endpoint) {
  return yunting.has(endpoint) || ting.has(endpoint) || endpoint === kbsCoolApi || endpoint === kbsCool.url || endpoint === sbsPowerApi;
}

export async function stationPlaylist(endpoint, fetchPlaylist = fetch, signal) {
  if (!needsStationPlaylist(endpoint)) throw new Error('Unknown station playlist');
  const station = ting.get(endpoint);
  const deadline = AbortSignal.timeout(6000);
  if (yunting.has(endpoint)) {
    const { resolveYunting } = await import('./yunting.js');
    return resolveYunting(yunting.get(endpoint), fetchPlaylist, signal ? AbortSignal.any([signal, deadline]) : deadline);
  }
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
