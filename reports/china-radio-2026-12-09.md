# 中国音乐电台线路复核 · 2026-12-09

以 a07b7179 的 CN、HK、MO、TW 共 376 条为起点。按节目资料、广播机构和频道标识核对身份，未听音判别内容。北京联通为真实本地出口，境外为美国托管浏览器，IAD、MSP、PDX 是网络观测点。地区参数只控制目录，不替代异地网络。

## 目录变更

- 66 个节目沿用原 ID 换线。[逐台结果](china-radio-2026-12-09.tsv) 的 off 前缀代表广播机构直连，数字是 TingFM 的节目编号。后者只查当次云听地址，清单与音频直连云听。大陆 12 条、境外 9 条首选广播机构直连，分别有 11 条、8 条同节目备用。没有新增转发或提升编辑等级。
- 移除 267 条在两地重复失败且未找到合格替代的旧记录、12 条重复或被取代的记录和 3 条错台。失败仅说明受测地址在测试期间不可用，不能推断电台停播。另有 6 条更正为葡萄牙或智利。未设置旧 ID 重定向。全球目录 14,930 条，原四地范围剩 88 条，其中 80 条列入大陆目录。
- 新主线在北京至少有两次完整分钟记录，并通过五分钟验证。境外 41 条最长验证一分钟，25 条五分钟。媒体时间和墙钟都须达到目标，最长停顿小于一秒，起播不超过八秒。北京音乐广播的 BRTV 直连在美国西部约 258 秒出现停顿，故仅大陆优先。北京三个原有首播台另通过半小时测试。数据反映媒体进度，未测量响度或人工确认声音。

## 云听官网独立核对

从[官网地区列表](https://www.radio.cn/pc-portal/erji/radioStation.html)直接取 playUrlLow，升级到 HTTPS。北京的 78 个不同候选中 69 个有分片，另 9 个虽为 HTTP 200 但未见 EXTINF。去掉查询参数，78 个均返回 403。官网清单路径与 TingFM 返回的码流路径不同，不能互换签名。上海列表本次未列出动感 101，保留已验证的取址方式。

北京音乐广播、经典 947、Love Radio、广东音乐之声、广州金曲和深圳飞扬 971 两地各重新打开官网取址两轮，24 次都连续走满一分钟。拿到清单地址后到播放器启动，北京 0.125–0.295 秒，美国东部 1.238–2.641 秒，未包含打开官网和取址时间。没有验证签名最长寿命。官网交互仅用于运维核对，未把网页脚本或临时签名嵌入线上站点。

## 可追溯记录

[原目录](https://github.com/acmerfight/strayhum/actions/runs/48241575457) · [低并发复核](https://github.com/acmerfight/strayhum/actions/runs/48245988172) · [第一组](https://github.com/acmerfight/strayhum/actions/runs/48242858808) · [第二组](https://github.com/acmerfight/strayhum/actions/runs/48243280463) · [五分钟](https://github.com/acmerfight/strayhum/actions/runs/48243977631) · [补测](https://github.com/acmerfight/strayhum/actions/runs/48244767886) · [美国官网直取](https://github.com/acmerfight/strayhum/actions/runs/48248235527)。临时构件保留 14 天，表内为长期汇总。北京按稳定入口记录在 scripts/cn-minute-trials.jsonl。
