# 音乐精选验收 · 2026-12-07

30 项提名中的两项各包含两个频道。按频道核对已有精选和首播，只晋级新通过的频道。格式依据为电台官方介绍与节目表。下表链接指向各频道的编辑依据，播放测试独立进行。

使用相同站点播放器，从北京联通与台北网络出口实测。两列数字为起播耗时 / 随后媒体推进秒数，每轮实际播放至少 60 秒、最长停顿小于 1 秒。转发地址在北京用两次独立连接验收。北京完整观测见 [分钟记录](../scripts/cn-minute-trials.jsonl)。

| 电台与官方来源 | 台北（秒） | 北京（秒） | 北京线路 |
|---|---:|---:|---|
| [KUTX 98.9](https://kutx.org/about-kutx-music/) | 2.75 / 62.06 | 3.02 / 62.04 | 直连 |
| [FluxFM](https://www.fluxfm.de/show-slots/02ed4d4b-6c22-4677-b3f5-2c399ebf51ca) | 4.85 / 62.05 | 4.08 / 62.03 | 直连 |
| [IRIE FM](https://iriefm.net/about-us/) | 3.66 / 62.03 | 3.67 / 62.02 | 直连 |
| [triple j](https://www.abc.net.au/triplej/about-page/8651702) | 2.91 / 62.03 | 4.26 / 62.03 | 直连 |
| [HOT 97](https://www.hot97.com/about/) | 4.17 / 62.05 | 3.41 / 62.04 | 直连 |
| [香港电台第二台](https://www.rthk.hk/radio/radio2) | 1.69 / 62.04 | 1.41 / 62.05 | Cloudflare，两轮达标 |
| [Double J](https://www.abc.net.au/listen/doublej/about/9375236) | 4.08 / 62.03 | 5.14 / 62.02 | 直连 |
| [NRK P3](https://info.nrk.no/radio/) | 5.54 / 62.05 | 4.99 / 62.04 | Cloudflare，两轮达标 |
| [CKUA](https://ckua.com/our-story/library/getting-airplay/) | 2.17 / 62.06 | 2.04 / 62.06 | 直连 |
| [Radio Gladys Palmera · Gladys Beats](https://gladyspalmera.com/) | 3.72 / 62.05 | 3.61 / 62.05 | Cloudflare，两轮达标 |
| [SBS Power FM](https://www.sbs.co.kr/live/S07) | 2.42 / 62.02 | 2.77 / 62.02 | 直连 |

港台第二台涵盖粤语流行音乐与娱乐节目。[港台的频道定位](https://webstatic.rthk.hk/assets/about/pdf/CEDB-1-c1_2627.pdf#page=18)。KCRW 89.9 主频同时编播 NPR 新闻与音乐，已有精选 Eclectic 24 是其全天音乐频道。[KCRW 节目表](https://www.kcrw.com/schedule)。

Red Light Radio 未找到持续直播，J-WAVE 与 interfm 的官方网络直播依赖限日本国内收听的 radiko。叱咤903 的独立播放地址未通过台北测试。均未晋级。[Red Light Radio 停止日常播出报道](https://3voor12.vpro.nl/artikelen/red-light-radio-stopt-met-dagelijkse-radioshows) · [radiko 官方说明](https://help.radiko.jp/--67aeb821095dd84936fc30c3) · [商台节目表](https://www.881903.com/program)。

[KBS Cool FM](https://radio.kbs.co.kr/frequency.html) 仅进入全球精选。台北直连 2.42 秒起播，媒体连续推进 62.03 秒。北京直连取址失败，本站为其测试的固定 Cloudflare 转发也未能载入直播列表（HTTP 502）。大陆目录按电台 ID 和实测地址排除该频道。SBS Power FM 使用 SBS 官方接口，在每次点播时取得有效的直播列表。

北京到本站转发的不同连接存在波动。港台第二台曾有一次在 62 秒内媒体仅推进 32.49 秒；其余成功、失败样本均按实际地址计入。若两条独立连接恰在同一毫秒请求同一 URL，分钟记录按仓库唯一键只保留一条。
