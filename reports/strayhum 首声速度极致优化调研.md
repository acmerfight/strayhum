# 让唱针在指尖落下的瞬间出声

**结论先行：** strayhum 首访首声慢，主要原因是页面自己加的两段等待，电台本身拖得不多。**第一段在轻触之前。** 按钮要等 940 KB 的 `stations.json` 和 180 KB 的陆地数据全部下载、解析完才会响应。在模拟大陆的链路上（2 Mbps、350 ms），`ready` 落在 **7.7 s**，丢包代理条件下是 **30 s**。按钮早在第一次绘制后 2.2 s 就开始显现，这之间的轻触会被**静默丢弃**。**第二段在轻触之后。** 首次转盘固定转 **3.4 s**，之后才落针、发出第一声；音乐再从 −80 dB 淡入 2.4 s，轻触后约 **4.9 s** 才听得见。而 20 个开场电台的流中位 **0.7–1.4 s** 就已 `playing`，40 次启动里只有 2–3 次慢过转盘。这个页面的"行业最佳"可以定为两个数：**轻触后 100 ms 内必须有声音**，依据是触屏音频反馈 20–70 ms 和 Nielsen 的 0.1 s；**音乐可闻 p50 ≤ 2 s**，依据是视频研究中 2 s 开始流失、此后每秒多流失约 5.8%，以及 Triton 给电台定的 1–2 s 常态。排名最前的四项修复都便宜，也都不加任何视觉元素：开场电台内联加早期轻触排队、轻触即出声、落针时机随流就绪（设最短转盘时长）、淡入从约 −40 dB 起步。四项合起来的估算效果：模拟大陆链路上"导航到第一声"从约 12 s 降到约 4 s，此时瓶颈变成按钮自身的显现动画；"轻触到音乐"从 4.9 s 降到约 2.1–2.6 s。仪式时机的证据最支持 **B + D**，并且从不忽略早期轻触。A 与每一条时延阈值都冲突；C 单独用仍是固定时长，要么白白压住已就绪的音乐，要么在流未就绪时暴露等待。所有大陆数字都是在美国东部用节流模拟出来的。既没有真机，也没有大陆测点，丢包也只能用限速近似。所以动手之前的第一步，应该是加上真实用户计时（RUM）。

> 说明：本文"实测"指 2026-12-06 在 Cloudflare IAD 机房虚拟机上用 Playwright（Chrome 156，360×640，4× CPU 节流视作中端手机）对生产等同构建的测量，原始数据在 `/tmp/speed-research/`（临时目录，建议另存）。DevTools 节流不模拟 DNS/TCP/TLS 握手，因此每个页面数字和每个新流源站都要再加约 3 个 RTT：4g 约 +0.18 s，cn 约 +1.05 s。"（推断）"表示由已引用事实推得、未经直接测量。8 s 的 `ATTEMPT_MS` 不在讨论范围内，文中所有建议都在这个窗口不变的前提下提出。

## 首访时间被字节和仪式吃掉，电台只占一小段

把首访拆成"轻触前"和"轻触后"两段，问题就清楚了。轻触前，首访共传输 **1.40 MB**，其中 `stations.json` 占 **67%**，`land-50m.json` 占 13%，JS 166 KB，5 个首屏字体 105 KB ([实测 runs-repeat](/tmp/speed-research/runs-repeat.jsonl))。目录请求要等 JS 下载、执行、`new Record()` 建好 WebGL 场景之后才发出 (`web/src/main.js` 末尾的 `boot()`)。在 3g、cn、cnloss 三种条件下，`ready` 基本等于"字节数 ÷ 带宽 + 约 1 s 延迟空隙 + 0.6–1 s CPU"。在 4g 下瓶颈是主线程：陆地遮罩绘制约 530 ms，`setStations` 约 475 ms，把 2.8 MB 正文读成字符串约 170–300 ms ([实测 analysis-matrix](/tmp/speed-research/analysis-matrix.txt))。生产站点与本地构建的结果相差不到 0.15 s：cn/4× 下生产 `ready` 为 7562 和 7610 ms，本地 7664 ms ([实测 runs-prod](/tmp/speed-research/runs-prod.jsonl))。

| 4× CPU，ms | 4g | 3g | cn | cnloss |
|---|---|---|---|---|
| 首次内容绘制 FCP | 336 | 888 | 958 | 1222 |
| JS 下载完 | 292 | 2072 | 1882 | 6448 |
| `stations.json` 下载完 | 1331 | 8172 | 6958 | 29413 |
| **`ready`（按钮开始响应）** | **2730** | **8970** | **7664** | **30288** |
| 按钮开始显现（FCP + 2.2 s） | ≈2540 | ≈3090 | ≈3160 | ≈3420 |
| 轻触被静默丢弃的窗口 | ≈0 | ≈4–6 s | ≈2.7–4.5 s | ≈25 s |
| 在 `ready` 时轻触，第一声 | 6180 | 12372 | 11068 | 33692 |

（来源：[实测 analysis-matrix](/tmp/speed-research/analysis-matrix.txt)；按钮显现时间来自 `web/src/style.css` 中 `.r3 { animation-delay: 2.2s }` 和 1.8 s 的 `reveal` 动画；丢弃来自 `dropOpening()` 在 `state.stations` 为空时直接 `return`。）

轻触之后，机器其实动得很快：`go()` 在 1–10 ms 内开始，AudioContext 在 **32–51 ms** 进入 running，流请求在 40–85 ms 内发出。可第一声被代码钉死在转盘结束之后：`needleDrop()` 写在 `await record.drop(...)` 后面 (`web/src/main.js` 288–291 行)，而首次转盘的目标时长是 `want = 3.4` (`web/src/record.js` 677 行)。音乐的 `fadeIn(2.4)` 又要等 `connecting` 完成后才开始，增益从 0.0001 指数爬升到 1，对分贝而言是线性的：1.2 s 时 −40 dB，**1.5 s 时 −30 dB**，1.8 s 时 −20 dB (`web/src/player.js` 275–284 行)。结果是，约 **93%** 的开场启动在 +3.40 s 准时报出地名，在约 **+4.9 s** 才真正听得见。决定这个时间的是转盘和淡入曲线，网络只占其中一小段 ([实测 analysis-matrix](/tmp/speed-research/analysis-matrix.txt))。

电台本身的启动分布如下表，统计的是从发起连接到 `playing` ([实测 analysis-streams](/tmp/speed-research/analysis-streams.txt))。

| 网络 | 次数 | 中位 | p75 | p90 | 最大 | 慢于 3.4 s |
|---|---|---|---|---|---|---|
| 无节流 | 40 | 713 ms | 1499 | 2291 | 5286 | 3 |
| 4g | 40 | 820 ms | 1660 | 1973 | 4883 | 2 |
| 3g | 40 | 1418 ms | 1945 | 2938 | 4898 | 3 |
| cn | 20 | 1288 ms | 2072 | 4607 | 4906 | 2 |

长尾集中在少数几个电台：95bFM 每次都要约 4.9 s，原因在它的服务器端；央广音乐之声走 HLS，要 1.9–5.3 s；PBS FM 要 2.0–2.8 s。`?region=cn` 时的开场池只包含 cn rank ≥ 3 的 12 个电台，这些慢电台大多不在其中。用同一组 cn 条件数据推算，这 12 个电台的中位约 **1.0 s**，最慢约 2.6 s（One World Radio 和 PBS FM），但这只是推断。真实的大陆路径要更糟。Cloudflare 自己承认，大陆用户访问境外机房"may experience more latency and packet loss" ([Cloudflare](https://www.cloudflare.com/en-us/china-network))。ThousandEyes 测到中国到美国约 **218 ms、6.9% 丢包**，到香港约 81 ms、0.2% ([ThousandEyes](https://www.thousandeyes.com/blog/benchmarking-network-performance-China))。2026 年 7 月有一条成都移动访问 Cloudflare Free 的记录：TCP 连接 **1.28 s**，TLS 完成 2.27 s，TTFB 3.08 s，即使缓存命中，整页也要 6.07 s ([shuijingwanwq](https://www.shuijingwanwq.com/2026/07/05/18913/))。按这些数据推断，每多一个跨境 HTTPS 源站，就要付出 1–3 s 才能拿到首字节。HTML、JS、目录各走一轮，再加上流源站的握手，正好能解释站长体感的"约 10 s 到第一声"。

## 行业最佳的数字：100 ms 有声，2 s 有乐，零丢弃

"行业最佳"要拆成三个层次。最快的是**因果感知**。Nielsen 定义的瞬时界限是 0.1 s ([NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/))。Kaaresoja 对触屏按钮的研究建议，音频反馈在 **20–70 ms** 内到达，视觉在 30–85 ms 内 ([Glasgow 论文](https://theses.gla.ac.uk/7075))。INP 的"良好"标准是 p75 ≤ 200 ms ([web.dev](https://web.dev/articles/inp))。其次是**内容到达**。Spotify 2010 年的点播中位是 **265 ms**，p90 1047 ms，但这个数字含本地缓存与 P2P，不适合拿来要求直连境外电台 ([Kreitz & Niemelä](https://www.csc.kth.se/~gkreitz/spotify-p2p10/kreitz-spotify-p2p10.pdf))。真正对标的是 Triton：电台"realistically"1–2 s 起播，"持续超过 2–3 s"就该排查 ([Triton](https://help.tritondigital.com/docs/why-does-my-stream-not-start-immediately-after-i-press-play))。Krishnan 与 Sitaraman 基于 Akamai 数据的准实验研究发现，起播超过 **2 s** 观众开始流失，此后每多 1 s 流失增加约 **5.8%**，而且短内容的观众最没耐心 ([论文](https://groups.cs.umass.edu/ramesh/wp-content/uploads/sites/3/2019/12/Video-stream-quality-impacts-viewer-behavior-inferring-causality-using-quasi-experimental-designs.pdf))。Mux 的起播评分在 500 ms 后加速衰减 ([Mux](https://www.mux.com/docs/guides/data-startup-time-metric))。最后是**页面可用**。Alex Russell 2026 年的预算以 Galaxy A24 级手机、9/3 Mbps、100 ms RTT 为基准，要求 3 秒内可交互，JS 为主的页面关键路径 ≤ 1.2 MiB ([Infrequently Noted](https://infrequently.org/2025/11/performance-inequality-gap-2026/))。

据此给 strayhum 定下面这组目标。它们是由上述来源推导出来的，没有哪一个来源直接给出这组数字。大陆一栏放宽，是因为每个跨境源站多出 1–3 s 握手，这部分不在页面控制之内。

| 指标 | 今天（实测/估算） | 目标：基准档（A24 级，9/3/100） | 目标：大陆移动 |
|---|---|---|---|
| 轻触 → 第一声（任何声音） | +3.40 s | **≤ 100 ms**（可行：AudioContext 32–51 ms 就绪） | **≤ 100 ms**（与网络无关） |
| 轻触 → 音乐可闻（−30 dB 点） | ≈ +4.9 s | **p50 ≤ 2.0 s，p90 ≤ 3.0 s** | **p50 ≤ 2.5–3.0 s，p90 ≤ 5 s** |
| 设计附加延迟（可闻 − `playing`） | 2–4 s | **≤ 0.5 s** | **≤ 0.5 s** |
| 被丢弃的轻触 | cn 上 2.7–4.5 s 窗口 | **0** | **0** |
| 第一声之前的关键路径字节 | 1.40 MB | **≤ 约 300 KB br** | 同左 |
| 导航 → 能出第一声（显现时即轻触） | cn 约 12 s | ≤ 3 s | ≤ 4–5 s |
| 回访目录字节 | 940 KB | **0（不可变 URL）或 304** | 同左 |
| 交互响应 | `ready` 前长任务合计约 1.9 s（4×），`setStations` 单次 0.38–0.50 s | INP ≤ 200 ms，首帧后无 > 50 ms 任务 | 同左 |

其中最值得盯住的是第三行"设计附加延迟"。它完全由页面控制，与网络无关，今天却是总时长的最大来源。"≤ 300 KB"这一行并不难：HTML、CSS、JS 166 KB、字体 105 KB，再加约 2 KB 的开场电台数据，合计约 280 KB，只要把目录和陆地数据移出关键路径就能达到。"导航 → 第一声"一行在开场数据内联之后，主要受按钮显现动画约束（FCP + 2.2 s 起显，+4.0 s 才完全不透明）。缩短这个延迟不算新增视觉元素，但它属于编排上的审美决定，交给站长定。

## 仪式时机的证据指向 B + D，并且从不忽略早期轻触

四个选项可以放进同一套证据里比较。**A（保持现状）** 只有一条支持：劳动错觉。Buell 与 Norton 在五个实验中发现，展示"系统在为你工作"能提高感知价值 ([HBS](https://dash.harvard.edu/server/api/core/bitstreams/7312037d-8844-6bd4-e053-0100007fdf3b/content))。但 Bray 的批评指出，真正的透明也会暴露"闲置"，而且顾客对服务**如何结束**格外敏感 ([Bray](https://www.kellogg.northwestern.edu/faculty/bray/doc/transparency/transparency.pdf))。流在 1 s 左右已经就绪，转盘却还要再转 2 s 多，这就是看不见的"磨洋工"。用户察觉不到流已就绪，但能感到总等待变长了。A 同时与这些标准冲突：音频通道的 100 ms 因果窗口（今天约 3.5 s，约为它的 35 倍）、Krishnan 的 2 s 门槛、NN/g 的规则（动画超过 500 ms"开始像拖沓"，越常出现越该短）([NN/g](https://www.nngroup.com/articles/animation-duration/))，甚至物理真实感。Technics SL-1200 从静止到 33⅓ rpm 只要 **0.7 s**，约转 0.4 圈 ([Stereophile](https://www.stereophile.com/content/technics-sl-1200gmesl-1210gme-turntable-specifications)；[Panasonic 规格表](https://help.na.panasonic.com/wp-content/uploads/2024/11/SL1200MK7_Specifications_US_1.pdf))。起转加满一圈约 **1.8 s**，现在 3.4 s 的首转比真唱机慢一倍，读起来像皮带唱机或慢动作（推断，由规格计算）。

**B（轻触即出声）** 的证据最强，成本也最低。在同一个手势处理函数里同步启动马达低鸣或唱面底噪，能落进 20–70 ms 的音频因果窗口。它还把"手势前的空等"变成 Maister 所说的"进行中、被占据、有解释"的等待：占据的时间比空闲短，进行中的等待比开始前短 ([Maister](https://davidmaister.com/articles/the-psychology-of-waiting-lines/))。它也强化了"机器在工作"的劳动错觉，而且一个视觉元素都不加。Radio Garden 用的就是这个模型：靠近电台时，"broadcast-band static … morphs into the station's audio" ([Radio World](https://www.radioworld.com/global/radio-garden-turns-earth-into-radio-tuner))。实测估算，B 让第一声在所有网络条件下提前 **3.36 s**，从 +3.40 s 变成约 +0.04 s。有两条声画同步的约束：按 ITU-R BT.1359，声音领先画面超过约 **45 ms** 就会被察觉，落后到 125 ms 以内察觉不到 ([ITU-R BT.1359-1](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf))。所以马达声应与转盘同时或稍晚起，"咚"和唱针噼啪仍跟着视觉上的落针走。另外，B 本身不缩短音乐到达的真实时间。

**C（缩短首转）** 有物理学和动效规范撑腰：约 1.8–2 s 恰好是"一台真唱机起转并转一圈"。它的缺陷是时长固定。流先就绪时，它照样压着音乐；流慢时（cn 下 p90 为 4.6 s，真实大陆还要加握手），转盘停了却没声，等待被暴露出来。实测还提醒了一点：真实高 RTT 链路下，3g 的 p90 会被推过 3.4 s，所以越短的固定转盘越容易落空 ([实测 analysis-matrix](/tmp/speed-research/analysis-matrix.txt))。**D（随流就绪落针，设最短时长）** 同时满足 Bray（不磨洋工）、Maister（等待有内容填充）和 Krishnan（常见情况落在 2 s 附近）。DJ 只要盘面到速（0.7 s），任何时刻都能落针，所以 D 并不破坏隐喻。Harrison 等人的进度条研究还发现，**结尾加速**的进程更受欢迎，结尾放慢被评为最差；"减速肋纹"进度条能让感知时长缩短 11% ([Harrison 2007](https://kilthub.cmu.edu/articles/journal_contribution/Rethinking_the_Progress_Bar/6470396/1)；[Harrison 2010](https://chrisharrison.net/index.php/Research/ProgressBars2))。这正是反对现在那条从 −80 dB 起步、2.4 s 慢尾淡入的理由。

推荐的组合是：**轻触即出马达声与底噪（B）。首次落针取 max(约 1.8 s, 流 `playing`)，后续换台最短约 0.7–1.2 s（D）。淡入从约 −40 dB 起步，或把不可闻段压到几百毫秒。** 按实测分布估算，首次"轻触 → 音乐可闻"在 4g 下 p50 约 **2.1 s**、p90 约 2.3 s。在大陆模拟条件下，加上未建模的握手，p50 约 2.4–2.6 s。今天两者都是约 4.9 s。剩下的长尾取决于开场电台怎么选（见后文）。

**从不忽略早期轻触**是独立的一条，而且对首访最重要。按 Maister 的标准，被丢弃的轻触同时占了三项最差：空闲、开始前、无解释。Google 的 Wiz/JSAction 和 Angular 的 `withEventReplay` 已经证明了做法：在根节点挂一个极小的内联监听器，就绪前先缓存事件，就绪后重放 ([Angular 博客](https://blog.angular.io/event-dispatch-in-angular-89d868d2351c)；[angular.dev](https://angular.dev/api/platform-browser/withEventReplay))。音频这边，iOS 要求 `play()` 或 `resume()` 直接发生在手势之内，网络回调里调用不算 ([WebKit 博客](https://webkit.org/blog/6784/))。WebKit 的手势跟踪在异步处理函数里也出过问题 ([WebKit bug 254580](https://onbugs.webkit.org/show_bug.cgi?id=254580))。因此内联监听器要在任何 `await` 之前同步完成三件事：resume AudioContext、对共享元素调用 `play()`、播放马达声，然后把"落针意图"入队。代码里已经对 iOS 设置了 `navigator.audioSession.type = 'playback'` (`web/src/player.js` 48–50 行)，静音拨片导致"永远无声"的风险已经排除。实测揭示了一个细节：只要开场数据内联，cn/4× 下应用在约 2.2 s 就能落针，**早于**按钮约 3.2 s 的显现。到那时内联监听器只是安全网，只在 cnloss 这类 JS 6.4 s 才到的链路上才真正发挥作用：在那种条件下，它能让第一声从约 34 s 提到按钮显现的约 3.5 s。

## 十五项修复按收益、成本与风险排序

下表按"大陆移动首访的首声与音乐"综合排序。收益栏注明是实测、模型估算还是推断，所有数值都在 4× CPU 下取得。各项收益有重叠：第 1 项落地后，第 5–7 项主要影响"灯光与搜索何时完整"，不再决定第一声。

| # | 改动 | 收益 | 成本 | 风险 |
|---|---|---|---|---|
| 1 | **开场不等目录**：20 个开场电台（br 后约 2 KB）或 62 个精选（约 5 KB）内联进 HTML/JS，再加早期轻触排队 | 可落针时刻 4g/3g/cn/cnloss 从 2.7/9.0/7.7/30.3 s 提到约 0.5/2.3/2.2/6.7 s；受按钮显现约束后，实际收益 4g 约 0，cn **2.7–4.5 s**，cnloss 约 25 s；丢弃轻触归零（实测标记 + CSS 时序） | 低–中 | 低–中：开场数据须与目录同步；地区标记需由 Worker 注入；转盘可能在 15k 灯光出现前就开始 |
| 2 | **B：轻触即声**（马达/底噪在手势内同步起） | 第一声 **−3.36 s**，所有条件（实测 `ctx:running` + 运动模型） | 低 | 低：守住声不领先画面超过 45 ms |
| 3 | **D：随流落针**，首次最短约 1.8 s，后续 0.7–1.2 s | 音乐可闻 4g p50 约 −1.6 s；与第 4 项合计从 4.9 s 到约 2.1–2.6 s（模型） | 中：要改运动模型 | 中：手感需真机调校 |
| 4 | **淡入从约 −40 dB 起**（或缩短不可闻段） | 音乐可闻 **−1.1 s**，所有条件（`fadeIn` 数学） | 极低 | 低：属审美判断；非 CORS 元素路径本已约 0.43 s 到 −30 dB |
| 5 | 目录拆分：约 171 KB core（br-11）先行，455 KB 的 ID 与 URL 后载 | `ready` 3g 约 −4 s，cn 约 −3 s，cnloss 约 −15 s（模型） | 高：Keep/分享 ID 映射要改 | 中 |
| 6 | `stations.json` 预压缩 brotli-11，Worker 以 `encodeBody: "manual"` 下发 | `ready` cn **−0.85 s**、3g −1.14 s（实测 A/B） | 低–中 | 低：需核实 Free 套餐默认 zstd 的协商 |
| 7 | 陆地遮罩改预渲染 WebP（约 42 KB）或 land-110m（21 KB） | cn −0.55 s，cnloss −2.8 s，4g 主线程 −0.5–0.7 s（实验页实测） | 低 | 低：遮罩本来就是模糊的 |
| 8 | 大陆开场电台按大陆实测 TTFA 重选（晚高峰、分运营商） | 未量化，但决定大陆长尾：一次落空要等满 8 s 窗口，再付一次跨境握手（推断） | 中：需大陆测点 | 低 |
| 9 | 目录改 `no-cache` + ETag 或哈希不可变 URL；地区标记移入 HTML | 仅回访：3g **−3.5 s**，4g 约 0（实测） | 低 | 低：304 必须带上地区头，或者干脆不再用头 |
| 10 | hls.js 空闲预加载；其内部 `maxTimeToFirstByteMs` 调到约 2–3 s，失败立即重试一次（8 s 窗口不变） | cn 上 HLS 开场约 −0.8 s（cn 池 12 个中有 2 个是 HLS） | 低 | 低 |
| 11 | Worker 按地区注入开场流主机的 `preconnect`（带 `crossorigin`，约每 8 s 续热）；已知无 CORS 的电台跳过 CORS 尝试 | 每次省一轮握手：100–500 ms，大陆丢包时 1–3 s（推断） | 低 | 中：WebKit 可能忽略 `crossorigin`；空连接浪费 |
| 12 | `setStations` 改类型化数组、切片或放进 Worker | 4g 约 −0.4–0.7 s，并改善 INP（实测耗时） | 中 | 低 |
| 13 | `<link rel=preload as=fetch>` 预取目录 | cn −0.57 s，3g −0.48 s，但 4g **+0.21 s 变慢**（实测 A/B） | 低 | 第 1、5 项落地后基本失去意义 |
| 14 | 开启 0-RTT；统计 beacon 改走同源或首声后加载 | 仅回访，或很小 | 极低 | 低 |
| 15 | ICP 备案 + 大陆 CDN，或无备案的香港 CDN | 唯一能拿到大陆边缘时延的办法，但幅度未知 | 很高：合规、内容审查 | 高 |

排在前四位的都是"设计附加延迟"，而且都属于前端逻辑，不碰基础设施，也不加视觉元素。第 1 项之所以排第一，在于它同时解决两件事：首访要等最久的那段，和被丢弃的轻触。理由很直接：开场只需要 20 个开场电台中的一个，没有必要等 15,344 行目录。按 Russell 的说法，关键路径应只装第一帧真正需要的东西 ([Infrequently Noted](https://infrequently.org/2025/11/performance-inequality-gap-2026/))。目录里随机 UUID 占 brotli-11 体积的 **43%**，流 URL 占 26%。而 ID 只在 Keep、分享和 `byId` 时用得到，URL 只在真正连接的那一个电台上用得到 ([实测 catalog sizes](/tmp/speed-research/catalog/sizes.json))。这就是第 5 项拆分的依据。不过第 1 项一旦落地，第 5 项就退居"让灯光更早亮全"的位置。第 6 项是唯一实测过端到端收益的字节优化。Cloudflare 边缘的 brotli 只相当于 quality 2–4（目录 936,989 B，而 brotli-11 是 723,703 B）。另外，Cloudflare 文档说 Free 套餐默认用 zstd 压缩 ([Cloudflare](https://developers.cloudflare.com/speed/optimization/content/brotli/content-compression/))，浏览器实际拿到的编码要用 `curl -H 'Accept-Encoding: br, zstd'` 核实。Worker 想下发已压缩的正文，需要 `encodeBody: "manual"`，否则运行时会再压一次 ([worker crate](https://docs.rs/worker/0.8.1/worker/enum.EncodeBody.html))。这一点还没在 strayhum 的 Worker 上验证。第 9 项的风险点来自 RFC 9111：304 会用响应头覆盖缓存里存的头 ([RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html))，所以 Worker 现在在 `worker/index.js` 第 8 行强制写的 `private, no-store` 一旦去掉，`X-Strayhum-Region` 必须同样出现在 304 上。更干净的做法是用 HTMLRewriter 把地区标记写进 HTML，让目录变成可共享的不可变资源。

还有三项刻意没有排进前列。**并行竞速多个流**：没有产品公开过这种做法；iOS 上解锁的是单个共享元素；在丢包链路上，多条 TCP 流会互相抢带宽，所以不推荐（推断）。**103 Early Hints**：Cloudflare 在主响应头已经可用时不会发送 103，Safari 也不认 preload 类提示 ([Cloudflare](https://developers.cloudflare.com/cache/advanced-configuration/early-hints/)；[Chrome](https://developer.chrome.com/docs/web-platform/early-hints))。对一个已经由边缘直出 HTML 的站点，收益很小。**动 `ATTEMPT_MS`**：站长已定，不提。第 10 项只调整 hls.js 内部的单请求超时，让一次丢掉的 SYN 能在 8 s 窗口里重试一次，窗口本身不变。

## 大陆路径：少一个源站，就少 1–3 秒

在不备案的前提下，大陆访客永远走境外 PoP，而且落在哪个 PoP 取决于运营商。一篇 2026 年 2 月的个人实测显示：移动多落 HKG，联通多落 LAX，电信家宽"100% 去 AMS" ([heiok](https://heiok.com/Cloudflare-CDN-Tracing-in-China.html))。成都移动那条记录却落在 SJC ([shuijingwanwq](https://www.shuijingwanwq.com/2026/07/05/18913/))。联通晚 22 点到次日 1 点，时延会从约 200 ms 升到 1000 ms 以上 ([Cloudflare Community](https://community.cloudflare.com/t/very-high-latency-issue-from-china-unicom-to-cloudflare-free-plan-ip-range/846064))。这些都是零散个案，没有系统性研究。可以确定的有两条。第一，从 Free 升到 Pro 或 Business 进不了大陆节点，只有 Enterprise 加 China Network 加 ICP 才行 ([Cloudflare China Network 文档](https://developers.cloudflare.com/china-network/))。第二，ICP 看的是服务节点在哪里，与站长国籍无关 ([阿里云 ICP FAQ](https://help.aliyun.com/knowledge_detail/102270.html))。因此，在当前架构下，杠杆在于**减少跨境往返的次数和字节数**。HTML、JS、字体、目录已经共用 strayhum.com 一条 HTTP/2 或 HTTP/3 连接，这一点要守住。统计 beacon 是关键路径之外唯一的额外境外源站，改走同源，或在首声之后再加载即可 ([DEV](https://dev.to/ccbikai/jie-jue-cloudflare-web-analytics-bei-adblock-ping-bi-wen-ti-31ag))。HTTP/3 应保持开启。GFW 自 2024-04-07 起按 SNI 封锁 QUIC，但名单上约 58,207 个域名，研究者没有观察到对名单外域名的普遍劣化，浏览器也会回退到 TCP ([USENIX Security 2025 / GFW Report](https://gfw.report/publications/usenixsecurity25/en/))。

流源站是关键路径上必然多出的那个境外源站。如果把电台选在离运营商出口近的地方（港、台、日、韩、新加坡），就能明显缩短这一跳。UC Riverside 对 400 多对中外节点的测量发现，丢包主要发生在入境方向，**香港是例外**，是性能良好的中转点 ([APNIC 博客](https://blog.apnic.net/2020/08/19/characterizing-transnational-internet-performance-in-china))。同时，Icecast 的 `burst-size` 决定了连接时一次推送多少缓冲音频。常见的 64 KB 在 128 kbps 下约合 4 s ([Icecast 文档](https://icecast.org/docs/icecast-2.4.1/config-file.html))。如果服务器关掉了 burst，浏览器只能按实时速率攒预缓冲，这很可能就是某些电台总是慢的原因（推断）。按这个思路，大陆开场池应该按三个指标重排：大陆晚高峰的首字节时间、前 500 ms 收到的字节数 ÷ 码率、是否带 StreamTheWorld 那类跨主机重定向。重定向每次至少多 1 个 RTT，换主机则是一整轮新握手 ([Triton](https://help.tritondigital.com/docs/livestream-redirect))。项目里已有北京可播性测试（15,344 个中约 12,500 个可播），在它上面加记录首字节时间和"收到 N KB 的时间"，再在晚高峰、在移动线路上各跑一轮，成本最低。

上面所有大陆结论，最大的缺口都是**没有真实用户数据**。实测已经说明，CDP 的 `packetLoss` 只对 WebRTC 生效，虚拟机也没有 `tc netem`，cnloss 只能用 Mathis 公式算出的 0.4 Mbps 吞吐上限来近似 ([实测说明](/tmp/speed-research/analysis-matrix.txt))。真实的重传超时、Cloudflare 侧的 BBR、QUIC 都可能让结果更好或更差。所以落地第 1–4 项之前，先在页面里加一组同源上报的 `performance.mark`：导航、按钮显现、轻触（及是否排队）、`ctx:running`、首个声音、流 `src` 设置、`playing`、落针、−30 dB 可闻点。Worker 那边再按每次访问记下 `request.cf.colo`、`request.cf.asn` 和 `request.cf.clientTcpRtt`。这样上一节表格里的每个目标都能按"国家 × 运营商 × colo"拿到 p50 和 p90，第 8 项和第 15 项值不值得做，也就有了依据。真机方面，实测里 1.5 s 的 GPU flush 和 311 ms 的首帧着色器编译都来自 swiftshader 软件渲染，不能当成手机的行为，需要在一台 A24 级 Android 和一台 iPhone 上复核。

## 结论

这次调研把问题的性质换了一个说法：strayhum 的首声速度，基本上是**页面主动给自己加的延迟**，网络只占小头。在模拟大陆链路上，轻触后真正花在网络上的通常只有 1–2 s，其余约 3–4 s 来自固定转盘和慢尾淡入。轻触前的 3–25 s，则来自一个根本用不着的 940 KB 等待。所以，按"设计附加延迟 ≤ 0.5 s、丢弃轻触为 0"来验收，比追 Lighthouse 分数更能抓住要害。这两条都不受跨境网络约束，在大陆也能做到行业最佳。

仪式与速度并不冲突，只要改成"仪式与真实工作并行，工作一完成仪式就收尾"。这个说法同时有劳动错觉、等待心理学和 SL-1200 的 0.7 s 起转数据支撑：轻触即有马达声，盘面转到流就绪就落针，音乐在落针后几百毫秒内清楚可闻。改完之后还在大陆拖后腿的，会是两样页面代码管不到的东西：开场电台离出口有多远，以及跨境握手有多贵。前者靠大陆实测重选电台就能解决。后者只有备案和大陆 CDN 能根治，值不值得做，要等 RUM 数据出来再决定。
