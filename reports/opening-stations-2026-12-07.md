# 音乐发现首播验收 · 2026-12-07

使用同一份站点播放器测量北京联通出口和台湾出口。从开始连接到浏览器播放事件计起播时间，持续采集媒体时钟、实际时间和波形。下表列出通过的一轮；两地每项媒体推进、实际播放都超过 60 秒，观测到的最长停顿均小于 1 秒。WWOZ 使用原生播放时以媒体时钟验收。北京各次成功与失败均记入 [分钟记录](../scripts/cn-minute-trials.jsonl)，来源含 opening-audit-20261207。

| 频道 | 北京起播（秒） | 台湾起播（秒） | 北京线路 |
|---|---:|---:|---|
| NTS Channel 1 | 1.19 | 1.60 | 原源直连 |
| Fip | 2.54 | 1.63 | Cloudflare 转发 |
| Radio Paradise | 1.24 | 1.47 | 原源直连 |
| WWOZ - New Orleans Public Radio | 4.68 | 5.28 | 原源直连 |
| KEXP | 2.91 | 2.35 | 原源直连 |
| NTS Channel 2 | 1.14 | 1.56 | 原源直连 |
| BBC Radio 6 Music | 3.61 | 2.87 | 原源直连 |
| SomaFM · Groove Salad | 1.70 | 1.95 | 原源直连 |
| SomaFM · Drone Zone | 1.40 | 1.64 | 原源直连 |
| Classic FM UK | 1.80 | 1.62 | 原源直连 |
| Worldwide FM | 2.22 | 1.50 | 原源直连 |

**FIP。** 北京直连失败，现有 Cloudflare 转发在一个 DNS 返回地址上有起播超时和长停顿。在同一北京出口通过域名的另一个公开 DNS 地址回测，原转发连续播放 62 秒。网站沿用域名，实际路径由听众网络决定。

**SomaFM。** Groove Salad 和 Drone Zone 在无界面 Chromium 里不能起播，北京的临时转发路径也未通过。用带界面的 Chrome 点播后，两个原源在北京和台湾都顺畅满一分钟，采到了音频波形。核验了[官方 Groove Salad](https://somafm.com/groovesalad/) 与 [Drone Zone](https://somafm.com/dronezone/) 的频道身份，并从两地复测了官方另一组 128 kbps 地址。正式站保留通过测试的原源，使用原有电台 ID。

## Dakar Musique、WBGO 与 Folk Alley

三台均使用电台直连。下表记录同一次连接的起播用时和随后媒体时钟推进的秒数。

| 电台 | 北京起播 | 北京播放 | 台北起播 | 台北播放 |
|---|---:|---:|---:|---:|
| Dakar Musique | 3.18 | 62.04 | 3.07 | 62.05 |
| WBGO Jazz 88.3 FM | 1.99 | 62.05 | 1.49 | 61.57 |
| Folk Alley | 3.66 | 62.03 | 4.10 | 62.02 |

Folk Alley 原目录地址指向 Irish Music 分台。沿用电台 ID，改用官网主播放器的民谣主频道。浏览器采用原生播放，两地全程均未观测到停顿；另从相同出口抽样解码 MP3，平均音量分别为 −15.7 和 −15.6 dB。频道与播放列表见[Folk Alley 官方收听说明](https://folkalley.com/how-to-listen/)。
