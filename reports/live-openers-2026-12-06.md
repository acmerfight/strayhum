# 直播音乐首播核验 · 2026-12-06

使用本站 Chrome 播放器，经北京电信物理出口和日本代理出口分别连接实际播放地址。下表列出各次达标连接的起播秒数。每次均观测到至少 60 秒实际时间和 60 秒媒体推进，且无达到 1 秒的停顿。可读波形时另要求至少两次有声采样。日本出口的 Rinse FM 和 WFMU 使用原生音频，浏览器仅能观测媒体时钟；另用相同日本出口独立解码 5 秒，平均电平分别为 −7.0 和 −30.5 dBFS。海外结果只代表本次日本出口。

| 频道 | 首播变更 | 北京起播（秒） | 日本起播（秒） | 北京音源 |
| --- | --- | ---: | ---: | --- |
| 广东音乐之声 FM 99.3 | 原有 | 3.76 | 2.58 | [直连](https://lhttp.qtfm.cn/live/1260/64k.mp3) |
| 央广 MusicRadio 音乐之声 | 原有 | 2.84 | 2.44 | [直连](https://satellitepull.cnr.cn/live/wxyyzs/playlist.m3u8) |
| NTS 1 | 原有 | 1.69 | 2.13 | [直连](https://audio-edge-3mayu.fra.h.radiomast.io/nts1) |
| NTS 2 | 新增频道 | 3.10 / 1.82 | 2.48 / 2.19 | [直连](https://audio-edge-3mayu.fra.h.radiomast.io/nts2) |
| The Lot Radio | 新增频道 | 5.68 / 5.75 | 4.02 / 3.81 | [直连](https://live-test.thelotradio.com/live/vaudio/index.m3u8) |
| Rinse FM | 从精选提升 | 6.88 | 4.23 | [本站转发](https://strayhum.com/live/radio/b8634a5a-6a46-432c-bc01-f1e3a3c4b2bf-487da0186e/stream) |
| Kiosk Radio | 从精选提升 | 2.95 | 2.52 | [本站转发](https://strayhum.com/live/radio/bae70c5c-9f3f-42fc-a83d-6c13920590e0-92994f79ee/stream) |
| dublab | 从精选提升 | 2.67 | 2.72 | [本站转发](https://strayhum.com/live/radio/5975d184-c0dd-41a8-8da7-cb49a7c77a00-4be9ba4fda/stream) |
| KEXP | 原有 | 4.82 | 3.35 | [直连](https://kexp-mp3-128.streamguys1.com/kexp128.mp3) |
| WFMU 主频道 | 从精选提升 | 4.27 | 4.14 | [本站转发](https://strayhum.com/live/radio/18972386-6d5e-47d0-8524-665f0b5cf90c-98b3fc46fb/stream) |
| FIP 主频道 | 原有 | 1.83 | 2.27 | [本站转发](https://strayhum.com/live/fip.aac) |
| Radio Paradise 主频道 | 从精选提升 | 2.90 | 1.79 | [官方备用直连](https://stream.radioparadise.com/aac-64) |
| BBC Radio 6 Music | 新增频道 | 8.51 / 5.90 | 5.72 / 5.47 | [直连](https://as-hls-ww-live.akamaized.net/pool_81827798/live/ww/bbc_6music/bbc_6music.isml/bbc_6music-audio=128000.norewind.m3u8) |

NTS 两个频道各有独立节目表和电台 ID。第二频道的地理调度入口在北京起播超时，法兰克福同节目源在两地各通过两轮。The Lot Radio 使用官网直播清单声明的纯音频轨，BBC 使用 6 Music 面向海外的 128 kbps AAC 直播。两地共用这三个频道的地址。[NTS 节目表](https://www.nts.live/schedule) · [The Lot Radio](https://www.thelotradio.com/) · [BBC Radio 6 Music](https://www.bbc.co.uk/6music)

## 本次未提升的频道

- **Worldwide FM** 已在两地精选。官网公布的 320 kbps MP3 源在日本顺畅播满一分钟，在北京三轮最长停顿分别为 3.83、7.38、3.54 秒。取得转发授权后，在同一北京出口对本站 Cloudflare 转发地址进行了两次独立测试。两轮都有声音，最长停顿分别为 4.86、3.09 秒，均未达到转发启用门槛。保留全球与大陆原有的精选身份和直连地址。[官方直播源说明](https://www.worldwidefm.net/about)
- **byyb.radio（表演一波）** 的直播页使用当前站点的 `/api/stream/live.m3u8`。测试了 byyb.radio 和 byyb.live 两个入口，均未能在本站播放器起播，直播清单请求返回 403。未把节目回放作为首播源。[官方直播页](https://byyb.radio/live)
- **SomaFM** 选测 Groove Salad。不同服务器的官方 MP3 和 AAC 直播均在站内返回 403。广播机构还明确限制第三方网站嵌入。[官方直播链接](https://somafm.com/groovesalad/directstreamlinks.html) · [SomaFM 使用条款](https://somafm.com/legal/tos.html)

北京逐次记录见 [cn-minute-trials.jsonl](../scripts/cn-minute-trials.jsonl)，此次记录的 `source` 为 `opening-audit`。

## 正式站复验

发布后，北京和日本出口自动获得对应地区目录。在两边分别点击首页落针选中 NTS 2、The Lot Radio、BBC Radio 6 Music，共六次真实播放。每次均观测到 60 秒以上媒体推进与实际播放、有声波形，最长停顿记录均为 0 秒。

## KCRW Eclectic24、Radio alHara 与百会

在北京电信和日本出口，用同一版本的站点播放器分别建立两次独立连接。下表中的成功连接均录得超过 60 秒实际播放、超过 60 秒媒体推进和可测的声音，最长停顿记录为 0 秒。

| 频道 | 北京起播时间（秒） | 日本起播时间（秒） | 收录结果 |
| --- | --- | --- | --- |
| KCRW Eclectic24 | 3.415 / 3.463，已有本站转发 | 2.690 / 2.546，官方直连 | 两地从精选提升为首播，沿用各自地址 |
| Radio alHara 主频道 | 原源两轮超时。获准的本站转发 2.459 / 2.779 | 2.410 / 2.026，官方直连 | 两地从普通目录提升为精选 |
| 百会 BAIHUI | 官网直播状态为 `publish_done` | 官网直播状态为 `publish_done` | 本次未收录。官网直播按钮在推流时才取得 HLS 地址，节目页仍提供单集回听。 |

[KCRW 音乐频道](https://www.kcrw.com/live-now?channel=kcrwmusic) · [Radio alHara 主频道](https://yamakan.place/palestine/) · [百会直播入口](https://baihui.live/home/cn/)
