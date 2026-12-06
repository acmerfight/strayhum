# 全球精选在北京电信的播放实测

2026-12-06，北京时间。全球 63 个精选中有 34 个此前没有大陆精选所需的一分钟记录，其中 4 个也是全球首播。使用站点真实播放器、新建 Chrome 页面和北京电信物理出口，分别测试目录原源与同域受限 Cloudflare 转发。海外对照使用日本出口。

每次要求同一次连接的媒体时间和实际时间均达到 60 秒，最长停顿小于 1 秒。可读波形时至少两个观测超过 −45 dBFS。表中 ✓ 后为起播秒数；¹ 表示浏览器只能核对媒体时钟，无法读取波形。失败栏的「停」后为最长停顿秒数。

大陆继续使用同一全球电台 ID 和原有精选、首播顺序。原源两次达标优先直连。原源表现不一致时，优先采用两次达标的广播机构备用直连源，其次才是两次达标的转发源。精选入选门槛仍是至少一次顺畅播满一分钟。

| 电台 | 全球首播 | 北京原源 | 北京转发 | 日本原源 | 大陆上线选择 |
|---|---|---|---|---|---|
| IBERO.2 90.9 (CDMX) | 是 | 停 3.46 / ✓ 3.77 | ✓ 2.07 / ✓ 2.11 | ✓ 2.61 | Cloudflare 转发 |
| 95bFM - 256Kbps MP3 | 是 | ✓ 6.45 / 超时 | ✓ 6.41 / ✓ 6.39 | ✓ 5.74 | Cloudflare 转发 |
| WWOZ - New Orleans Public Radio | 是 | ✓ 9.38¹ / ✓ 5.26¹ | ✓ 3.97 / ✓ 4.32 | ✓ 4.79¹ | 原源直连 |
| Radio Fado de Coimbra | 是 | ✓ 3.59 / 停 2.46 | ✓ 1.79 / ✓ 3.60 | ✓ 3.34 | Cloudflare 转发 |
| dublab | — | 停 4.52 / 停 3.49 | ✓ 2.17 / ✓ 2.68 | ✓ 3.32 | Cloudflare 转发 |
| KCRW ECLECTIC 24 | — | 停 4.40 / 停 6.62 | ✓ 2.46 / ✓ 2.40 | ✓ 2.64 | Cloudflare 转发 |
| Cashmere Radio | — | 停 5.44 / 停 6.09 | ✓ 1.98 / ✓ 1.36 | ✓ 2.95 | Cloudflare 转发 |
| Rinse FM | — | ✓ 6.13¹ / 停 4.39 | ✓ 4.95 / ✓ 2.02 | ✓ 3.99¹ | Cloudflare 转发 |
| WBGO Jazz 88.3 FM | — | 停 3.85 / 停 2.68 | ✓ 2.23 / ✓ 1.83 | ✓ 1.60 | Cloudflare 转发 |
| 2MBS Fine Music Sydney AAC 256 | — | 停播 / 停播 | ✓ 3.84 / ✓ 2.28 | ✓ 1.48 | Cloudflare 转发 |
| FBi Radio - Sydney - 94.5 FM (MP3) | — | 超时 / 超时 | ✓ 6.09 / ✓ 6.24 | ✓ 5.43 | Cloudflare 转发 |
| Radio Nova | — | ✓ 3.20 / ✓ 3.13 | ✓ 3.36 | ✓ 3.16 | 原源直连 |
| Cultura FM | — | 超时 / 超时 | 时钟跳变 / 超时 / 时钟跳变 | 时钟跳变 / 时钟跳变 | 暂未进入精选 |
| Dakar Musique | — | 停 7.96 / 流错误 | ✓ 10.45¹ / ✓ 2.17 | 流错误 / 流错误 | Cloudflare 转发 |
| ERT echo KOSMOS | — | 流错误 / 停 6.70 | ✓ 2.81 / ✓ 2.82 | ✓ 3.56 | Cloudflare 转发 |
| Rádio MEC FM | — | 停 3.04 / 停 3.91 | 停 3.45 / 停 3.38 / 停 3.22 | 停 4.30 / 停 4.37 | 暂未进入精选 |
| CMBF – Radio Musical Nacional | — | 停 3.58 / 超时 | ✓ 6.85 / ✓ 6.91 | ✓ 6.31 | Cloudflare 转发 |
| Radio Paradise | — | 停 6.78 / ✓ 2.33¹ | 流错误 / ✓ 2.49¹ | ✓ 2.77¹ | 区域备用源直连；北京 ✓ 2.79 / ✓ 2.28 |
| Rhythm 93.7 FM Lagos | — | 停 4.53 / 停 6.26 | ✓ 4.61 / ✓ 4.24 | ✓ 2.06 | Cloudflare 转发 |
| Intergalactic FM | — | 停 5.28 / ✓ 4.95 | ✓ 4.75 / ✓ 4.29 | ✓ 4.07 | Cloudflare 转发 |
| Jazz24 | — | 停 1.98 / 停 2.82 | ✓ 2.13 / ✓ 3.76 | ✓ 1.31 | Cloudflare 转发 |
| Kiosk Radio | — | 停 2.93 / 停 6.06 | ✓ 2.31 / ✓ 2.29 | ✓ 2.89 | Cloudflare 转发 |
| NRK Jazz | — | 停 5.21 / 超时 | ✓ 3.51 / ✓ 3.48 | ✓ 3.05 | Cloudflare 转发 |
| RNZ Concert | — | 流错误 / 流错误 | ✓ 3.72 / ✓ 2.48 | ✓ 1.62 | Cloudflare 转发 |
| OM Kalthom | — | 超时 / 超时 | 流错误 / 流错误 | ✓ 2.35 | 暂未进入精选 |
| Radio Meuh | — | ✓ 4.21 / ✓ 3.62 | ✓ 3.08 | ✓ 2.92 | 原源直连 |
| Radio Raheem | — | 停 4.66 / 停 5.24 | 停 3.38 / ✓ 2.06 / 停 2.65 / 停 3.09 | ✓ 2.68 | 暂未进入精选；官网 B 源直连 停 4.85 / 停 3.68，B 源转发 停 3.04 / ✓ 1.45 |
| Radio Swiss Classic | — | 流错误 / 停 3.32 | ✓ 2.08 / ✓ 2.09 | ✓ 3.39 | Cloudflare 转发 |
| Refuge Worldwide | — | 超时 / 超时 | 静音 / 静音 / 静音 | 静音 / 静音 | 暂未进入精选 |
| Singapore Chinese POP YES FM 933 | — | ✓ 4.95 / ✓ 4.46 / 超时 / 超时 | ✓ 3.27 / ✓ 3.23 / ✓ 2.82 | ✓ 2.33 | Cloudflare 转发 |
| Swiss Jazz HQ | — | 流错误 / 流错误 | ✓ 1.41 / ✓ 1.76 | ✓ 1.84 | Cloudflare 转发 |
| Vividh Bharati | — | 连接失败 | 连接失败 | 连接失败 | WAVES 新源直连；北京 ✓ 7.94 / ✓ 8.17，日本 ✓ 4.99 |
| WFMU 91.1 FM | — | 超时 / 超时 | ✓ 5.07 / ✓ 3.62 | ✓ 4.36¹ | Cloudflare 转发 |
| 台北古典廣播 | — | 超时 / 超时 | 流错误 / 流错误 | ✓ 2.46 | 暂未进入精选 |

Vividh Bharati 原地址在转发回源时也返回 404。新地址保留原频道标识。Radio Paradise 的原源两轮有一轮卡顿，同一 Main Mix 的官方 64 kbps AAC 备用源两轮直连均达标。公开转发路径只对 Cloudflare 识别为中国大陆的请求开放。

这次新增 28 个大陆精选，其中 23 个走 Cloudflare，5 个直连。4 个缺少的全球首播都已达标。未进入大陆精选的 6 个中，Cultura FM、Rádio MEC FM 和 Radio Raheem 在大陆普通目录仍可搜索。OM Kalthom 与台北古典廣播的转发回源返回 401，Refuge Worldwide 返回音频但连续波形采样为静音。Dakar Musique 的北京转发两轮达标，日本原源两次返回 503。

本表记录一次上线前的抽样。电台实时节目、运营商和跨境线路会影响下次收听。原始大陆入库观测见 [分钟测试记录](../scripts/cn-minute-trials.jsonl)。广播机构来源见 [Prasar Bharati WAVES](https://prasarbharati.gov.in/en/waves/) 和 [Radio Paradise](https://radioparadise.com/listen/stream-links)。

首版发布后从正式目录逐一播放新增的 28 台，首轮 26 台达到一分钟标准。Radio Swiss Classic 首轮最长停顿 6.38 秒，单独复测达标。YES 933 的原源连续两次起播超时，随后同一节目转发两次均达标，起播分别为 3.23 和 2.82 秒，已切换大陆选源。
