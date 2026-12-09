// Keep the exact global address alongside the tested regional route. A changed
// station row or a new relay URL must earn its own regional playback evidence.
export const fip = {
  id: '1fbc9d0a-6a72-40c6-bebc-a4103073c76f',
  direct: 'https://icecast.radiofrance.fr/fip-hifi.aac?id=radiofrance%20%20%20format:%20aac,%20bitrate:%20192',
  upstream: 'https://icecast.radiofrance.fr/fip-hifi.aac',
  url: 'https://strayhum.com/live/radio/fip.aac',
};

// The release tests bind each path fingerprint to its measured upstream URL.
export const editorialSources = [
  { // 香港电台第二台
    id: "75958664-ebc5-42fc-b4b4-487bfdc39ea0",
    direct: "https://stm2.rthk.hk/radio2",
    url: "https://strayhum.com/live/radio/75958664-ebc5-42fc-b4b4-487bfdc39ea0-2b19fba4d1/stream",
  },
  { // NRK P3
    id: "17be0284-0ab4-453f-9e98-f674df46a919",
    direct: "https://lyd.nrk.no/nrk_radio_p3_mp3_h",
    url: "https://strayhum.com/live/radio/17be0284-0ab4-453f-9e98-f674df46a919-e10e591b9b/stream",
  },
  { // Radio Gladys Palmera
    id: "ac23484d-e67a-4562-8117-2e8657ac2b61",
    direct: "https://streamer.radio.co/sb28a7fb81/listen",
    url: "https://strayhum.com/live/radio/ac23484d-e67a-4562-8117-2e8657ac2b61-fe42f3f904/stream",
  },
  { // IBERO.2 90.9 (CDMX)
    id: "727216d6-8d5e-4e4a-83f7-1f5e097439d8",
    direct: "https://shaincast.caster.fm:20866/listen.mp3",
    url: "https://strayhum.com/live/radio/727216d6-8d5e-4e4a-83f7-1f5e097439d8-f58873a4a7/stream",
  },
  { // 95bFM - 256Kbps MP3
    id: "0df7ff35-422f-4599-be5d-b9d84599e0cb",
    direct: "https://streams.95bfm.com/stream95",
    url: "https://strayhum.com/live/radio/0df7ff35-422f-4599-be5d-b9d84599e0cb-40009f9bd8/stream",
  },
  { // Radio Fado de Coimbra
    id: "4694a5fd-c9e9-439d-94c6-c2aeb8f17171",
    direct: "https://nl.digitalrm.pt:8048/stream",
    url: "https://strayhum.com/live/radio/4694a5fd-c9e9-439d-94c6-c2aeb8f17171-857547c8b3/stream",
  },
  { // dublab
    id: "5975d184-c0dd-41a8-8da7-cb49a7c77a00",
    direct: "https://dublab.out.airtime.pro/dublab_a",
    url: "https://strayhum.com/live/radio/5975d184-c0dd-41a8-8da7-cb49a7c77a00-4be9ba4fda/stream",
  },
  { // KCRW ECLECTIC 24
    id: "18e31f25-53c8-4213-a1ec-dccc0443a788",
    direct: "https://streams.kcrw.com/e24_mp3",
    url: "https://strayhum.com/live/radio/18e31f25-53c8-4213-a1ec-dccc0443a788-e6d2ab88a3/stream",
  },
  { // Cashmere Radio
    id: "356a337d-4552-4b2d-bfdb-d381a6d85a9d",
    direct: "https://cashmereradio.out.airtime.pro/cashmereradio_b",
    url: "https://strayhum.com/live/radio/356a337d-4552-4b2d-bfdb-d381a6d85a9d-2ee89268da/stream",
  },
  { // Rinse FM
    id: "b8634a5a-6a46-432c-bc01-f1e3a3c4b2bf",
    direct: "https://admin.stream.rinse.fm/proxy/rinse_uk/stream",
    url: "https://strayhum.com/live/radio/b8634a5a-6a46-432c-bc01-f1e3a3c4b2bf-487da0186e/stream",
  },
  { // WBGO Jazz 88.3 FM
    id: "3487079b-91b1-4fb8-b315-c4150e705b7a",
    direct: "https://ais-sa8.cdnstream1.com/3629_128.mp3",
    url: "https://strayhum.com/live/radio/3487079b-91b1-4fb8-b315-c4150e705b7a-f9930aac5c/stream",
  },
  { // 2MBS Fine Music Sydney AAC 256
    id: "970e27a1-ca89-4e76-9343-96de20702a89",
    direct: "https://radio12.shoutcast.net.au:2020/stream/2MBS-ICE",
    url: "https://strayhum.com/live/radio/970e27a1-ca89-4e76-9343-96de20702a89-a6c01eae54/stream",
  },
  { // FBi Radio - Sydney - 94.5 FM (MP3)
    id: "9ce2440f-b279-4081-8226-f3ddddc80ea7",
    direct: "https://streamer.fbiradio.com/stream",
    url: "https://strayhum.com/live/radio/9ce2440f-b279-4081-8226-f3ddddc80ea7-fec25a5446/stream",
  },
  { // Dakar Musique
    id: "95b1f36c-6a28-4c0e-bbfb-9b3e9ebe9cf4",
    direct: "https://stream.dakarmusique.com/",
    url: "https://strayhum.com/live/radio/95b1f36c-6a28-4c0e-bbfb-9b3e9ebe9cf4-83eebb543e/stream",
  },
  { // ERT echo KOSMOS
    id: "b29e5a1b-8548-475e-bf01-1d9c45c03524",
    direct: "https://radiostreaming.ert.gr/ert-kosmos",
    url: "https://strayhum.com/live/radio/b29e5a1b-8548-475e-bf01-1d9c45c03524-3a919e00e2/stream",
  },
  { // CMBF – Radio Musical Nacional
    id: "995d2b4f-bf51-45df-89bf-9a50be55f3d5",
    direct: "https://icecast.teveo.cu/Nbtz7HT3",
    url: "https://strayhum.com/live/radio/995d2b4f-bf51-45df-89bf-9a50be55f3d5-99aa04e1ea/stream",
  },
  { // Rhythm 93.7 FM Lagos
    id: "fbb6eeb9-e895-4c69-ba15-9442b21dfb4d",
    direct: "https://rhythmfmlagos-atunwadigital.streamguys1.com/rhythmfmlagos",
    url: "https://strayhum.com/live/radio/fbb6eeb9-e895-4c69-ba15-9442b21dfb4d-64c209b4c9/stream",
  },
  { // Intergalactic FM
    id: "25a121e6-847d-4313-9572-3e0979a40845",
    direct: "https://radio.intergalactic.fm/1",
    url: "https://strayhum.com/live/radio/25a121e6-847d-4313-9572-3e0979a40845-dbfac3a7a5/stream",
  },
  { // Jazz24
    id: "81696bc0-c341-4533-a67f-4342ba73db8c",
    direct: "https://knkx-live-a.edge.audiocdn.com/6285_128k?aw_0_1st.playerid=knkx.org",
    url: "https://strayhum.com/live/radio/81696bc0-c341-4533-a67f-4342ba73db8c-ad58ad284d/stream",
  },
  { // Kiosk Radio
    id: "bae70c5c-9f3f-42fc-a83d-6c13920590e0",
    direct: "https://kioskradiobxl.out.airtime.pro/kioskradiobxl_b",
    url: "https://strayhum.com/live/radio/bae70c5c-9f3f-42fc-a83d-6c13920590e0-92994f79ee/stream",
  },
  { // NRK Jazz
    id: "974f6295-768a-4f71-afd7-6eef5a6e89b7",
    direct: "https://cdn0-47115-liveicecast0.dna.contentdelivery.net/jazz_mp3_h",
    url: "https://strayhum.com/live/radio/974f6295-768a-4f71-afd7-6eef5a6e89b7-44c573c5ab/stream",
  },
  { // RNZ Concert
    id: "d0af46a6-6292-11e9-a622-52543be04c81",
    direct: "https://stream-ice.radionz.co.nz/Concert_aac128",
    url: "https://strayhum.com/live/radio/d0af46a6-6292-11e9-a622-52543be04c81-a6b796e7f5/stream",
  },
  { // SOUND UP STATION NFRS
    id: "1bca74bf-82e7-4631-87b6-1e96be3bae43",
    direct: "https://stream2.rcast.net/70945",
    url: "https://strayhum.com/live/radio/1bca74bf-82e7-4631-87b6-1e96be3bae43-9fb06ffc62/stream",
  },
  { // Radio Swiss Classic
    id: "34edbcea-ce81-4e39-81ab-71e74745d544",
    direct: "https://stream.srg-ssr.ch/srgssr/rsc_de/mp3/128",
    url: "https://strayhum.com/live/radio/34edbcea-ce81-4e39-81ab-71e74745d544-daab995e87/stream",
  },
  { // Swiss Jazz HQ
    id: "5cf83211-02f6-4b16-b0d2-2cf327dfb04d",
    direct: "https://livestreaming-node-4.srg-ssr.ch/srgssr/rsj/aac/96",
    url: "https://strayhum.com/live/radio/5cf83211-02f6-4b16-b0d2-2cf327dfb04d-07eed1b87f/stream",
  },
  { // WFMU 91.1 FM
    id: "18972386-6d5e-47d0-8524-665f0b5cf90c",
    direct: "https://stream0.wfmu.org/freeform-extrahigh-primary.aac",
    url: "https://strayhum.com/live/radio/18972386-6d5e-47d0-8524-665f0b5cf90c-98b3fc46fb/stream",
  },
  { // Singapore Chinese POP YES FM 933
    id: "7122f761-9a93-48be-834c-a3c718bb54f5",
    direct: "https://playerservices.streamtheworld.com/api/livestream-redirect/YES933AAC.aac",
    url: "https://strayhum.com/live/radio/7122f761-9a93-48be-834c-a3c718bb54f5-891545ce0a/stream",
  },
  { // Radio alHara
    id: "cb9d0283-160c-40a6-8322-f59f90bc3975",
    direct: "https://stream.radioalhara.net/ra",
    url: "https://strayhum.com/live/radio/cb9d0283-160c-40a6-8322-f59f90bc3975-67bb3486c3/stream",
  },
  { // Refuge Worldwide
    id: "edb81cbf-0645-4944-a376-554b8299ff27",
    direct: "https://streaming.radio.co/s3699c5e49/listen",
    url: "https://strayhum.com/live/radio/edb81cbf-0645-4944-a376-554b8299ff27-87b1a37bb1/stream",
  },
];

export const relaySources = [fip, ...editorialSources];

// Both KBS endpoints return fresh, signed URLs for the same radio channel.
export const kbsCool = {
  id: '2672e98d-b642-456e-8d77-e331ab4e007c',
  direct: 'https://cfpwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/25',
  url: 'https://pwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/25',
};

// Resolve only these two listings in the browser. The signed playlist and
// audio stay between the listener and the broadcaster's CDN.
export const tingStations = [
  { // Guangdong Music FM 99.3
    id: '2a196f5e-1a14-4f97-b1e3-c4b67d092cfe',
    direct: 'https://lhttp.qtfm.cn/live/1260/64k.mp3',
    post: 112, path: '/63/radios/20489/index_20489.m3u8',
  },
  { // Shanghai Dynamic 101 FM 101.7
    id: "5b9133a9-2fc6-4b96-ab0f-a6338a7938ad",
    direct: "https://lhttp-hw.qtfm.cn/live/274/64k.mp3",
    post: 223, path: '/64/radios/21311/index_21311.m3u8',
  },
].map(station => ({
  ...station, url: `https://tingfm.net/wp-json/query/wndt_streams?post_id=${station.post}&in_web=true`,
}));

export const regionalSources = [...relaySources, kbsCool, ...tingStations,
  { // Radio Paradise main mix: use AAC only to recover an interrupted MP3 stream.
    recoveryOnly: true,
    id: "e33244cc-4fa9-11e8-a4d1-52543be04c81",
    direct: "https://stream-uk1.radioparadise.com/mp3-192",
    url: "https://stream.radioparadise.com/aac-64",
  },
];
