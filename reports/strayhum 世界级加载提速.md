# 砍掉看不见的等待，仪式一秒不改

**结论先行：** 在"看到、听到的一切都不变"的前提下，strayhum 还有一块可观的提速空间，主要在灯光、陆地和回访三处。首声的下限由仪式本身决定，不改仪式，这一项几乎没有可压缩的余地。协议、源站数、缓存策略、JS 体积、FCP 和 CLS 已经达到或接近世界级水平。真正拖后腿的有三样：主线程长任务（4G/4× 下 `ready` 之前合计 2.03 s）、每次访问都重新下载的 913 KB 目录，以及每次部署后整包重下的 174 KB JS。推荐组合共八项：实例化光迹、着色器预编译修正、陆地几何移入 Worker、目录与陆地预压缩 brotli-11、目录从 `no-store` 改为 `no-cache` + ETag、vendor 分包、0-RTT、HTML ETag。凡是会改动像素的项，都已在实验室验证为**逐像素一致（0 px 差异）**。实测结果：灯光上屏时间 **4G/4× 从 2.94 s 降到 2.46 s，类大陆链路从 7.85 s 降到 6.30 s**，`ready` 前长任务减少约四成；首访关键路径从 1,382 KB 降到约 1,167 KB，**回到 Russell 1.2 MiB 预算之内**；回访时目录从 913 KB 变成几百字节的 304；部署后回访 JS 从 177 KB 降到 28 KB，类大陆链路上首帧早 0.66 s。首声方面，今天唯一能在不改仪式的前提下压缩的，是卡顿把首转拉长的那一段（推断约 0.2–0.45 s）。剩下几类更快的手段都会改变感知，单列为站长决定，包括：只含坐标的灯光文件、目录预加载、字体预加载、内联 CSS、JS brotli-11、烘焙陆地遮罩。其中内联 CSS 和 JS brotli-11 会移动字体切换的时刻，这一点是本轮复核原始数据时新发现的。

> **站长硬规则（全文建议都受其约束）：** 只追求速度。感知零变化：不加任何效果或声音；不改仪式时序，即首转 3.4 s、揭幕 3.2 s；不改淡入、字体的可见行为和陆地的样子。只用行业标准做法，不用 hack。`ATTEMPT_MS`（8 s）不动。站长此前已否决"轻触即出声"和仪式重新定时：6a676d7 中的声音、转盘、淡入改动已在 1fc7541 撤回，保留的是打包开场电台、早期轻触排队和目录延后建立。凡会改变感知的改动，一律列入"站长决定"，不进推荐。
>
> **测量口径：** "实测"指 2026-12-06 在 Cloudflare IAD（美国东部）虚拟机上的实验室测量，条件是 Playwright + 无头 Chromium 156、swiftshader 软件 GPU、360×640 移动视口、CDP 网络节流和 4× CPU 节流，原始数据在 `/tmp/stars-research/`、`/tmp/critpath-research/`、`/tmp/speed-research/`（临时目录，建议另存）。三档网络为 **4G** 12/4 Mbps 60 ms、**Russell** 9/3 Mbps 100 ms、**类大陆** 2/1 Mbps 350 ms。DevTools 节流不模拟 DNS、TCP、TLS 握手，所以首访绝对值还要再加约 3 个 RTT：4G 约 +0.18 s，Russell 约 +0.3 s，类大陆约 +1.05 s。swiftshader 会放大 GPU 开销，CPU 节流也只作用于主线程（Worker 内的工作被低估 4–6 倍）。"推断"表示由实测数据和代码推得、未直接测量。没有真机，没有大陆测点，也没有 RUM。

## 首声被仪式封顶，灯光被主线程和目录拖住

先看首声，它的下限由仪式决定。按钮从 FCP + 2.2 s 开始显现、FCP + 4.0 s 完全不透明（`web/src/style.css` 中 `.r3` 的 `animation-delay` 加上 1.8 s 的 `reveal`），首转固定 3.4 s（`web/src/record.js` 679 行 `want`），针落下时才有唱针噪声。所以"显现即轻触"时首声最早在 **FCP + 5.6 s**：4G 约 5.98 s，Russell 约 6.05 s，类大陆约 6.61 s。6a676d7 保留下来的改动已经去掉了轻触之前最大的一段等待：开场电台打包进页面，只要目录响应头给出地区就能落针。实验室里地区头到达的时间是 4G 0.82 s、类大陆 2.47 s，都早于按钮显现的 2.58 s 和 3.21 s（[实测 stars data2](/tmp/stars-research/data2/all.jsonl)）。因此把地区信号挪进 HTML，在这三档网络上没有收益，只在丢包、JS 迟到的链路上才有用。

仪式之外剩下的那一段，来自一个代码细节：转盘和揭幕都按帧推进，每帧的 `dt` 被截在 0.05 s（`record.js` 1088 行，揭幕在 945 行）。只要出现超过 50 ms 的长任务，3.4 s 的首转和 3.2 s 的揭幕在墙钟上就会被拉长。上一轮在 swiftshader 下测到首转墙钟长达 5.9–10.0 s，原因正在于此。手机帧率较高时，拉长要小得多。落在首转期间的长任务主要有两类（推断，依据实测任务时长和代码时序）。在 4G 上，轻触常常撞上 0.65 s 的目录任务，`setStations` 单独就占 469 ms；它后面还跟着一个 235 ms 的首个星光帧。在类大陆链路上，陆地数据 3.9 s 才到，紧接着是约 0.5 s 的陆地绘制任务，正好落在 3.2–6.6 s 的首转中间，单这一项就能把首转拉长约 0.45 s。这部分不属于设计，是卡顿。下面推荐的改动**不碰任何时长常数**，只缩短长任务：快设备上没有任何区别，慢设备上实际时长更接近设计的 3.2/3.4 s。这是唯一一种和"时间感"有关的变化，方向是回到设计值，请站长知悉。

再看灯光和陆地。4G/4× 下灯光约 **2.94 s** 上屏，其中网络只占约 1.4 s：目录字节 1.40 s 就已到达设备，JS 却要到 2.06 s 才拿到，因为主线程先被约 0.5 s 的陆地绘制和 swiftshader 的模糊栅格停顿占住；之后是 0.65 s 的目录任务和 235 ms 的星光首帧。类大陆链路上，瓶颈是 913 KB 的目录本身：请求 2.1 s 才发出，字节 7.08 s 到齐，灯光 7.85 s 上屏。本地基线与生产一致，生产站两次加载分别为 3.14 s 和 2.99 s（[实测 all-table](/tmp/stars-research/data2/all-table.md)）。首帧时 GPU 一次收到 **21.25 MB** 的 `bufferData`，因为每个电台的 28 个光迹顶点各自复制了一份电台属性。还有一个细节：目录的建立会等正在进行的首转落地，所以大陆用户如果一显现就轻触，灯光要到落地之后才出现，这类用户从目录提速中拿到的收益比不轻触的人少。

## 八项看不见的改动，按实测收益排序

下表只收录逐像素一致、或根本不碰像素的改动，排序依据是"实测收益 ÷ 成本与风险"。像素一致性的验证方法是：固定随机种子、时间和太阳位置，在完整合成器（含 bloom）下渲染 `uOpen` = 1、0.5、0.25 三帧，另加余烬、仅夜晚遮罩和桌面 DPR 2 的情况，读回整块绘制缓冲逐字节比较。参照噪声是：把唱片旋转 1e-7 rad，会有 4 个像素变化 1/255。

| # | 改动 | 收益（标注实测/推断） | 成本 | 风险 |
|---|---|---|---|---|
| 1 | **实例化光迹**：28 顶点模板 + 每电台实例属性；15 个光迹点仍在 JS 中按原双精度公式计算，存入 RG32F 纹理，用 `texelFetch` 读取 | 实测：灯光 4G/4× 2.94→2.70 s，4G/6× 4.12→3.43 s，类大陆 7.85→7.55 s；`setStations` 469→135 ms；星光帧 235→86 ms；GPU 缓冲 21.25→1.12 MB（另加 1.85 MB 纹理），瞬时 JS 分配约少 20 MB；0 px | 约 120 行 | 低：three r187 本就要求 WebGL2；Mali/Adreno 上 28 顶点小实例的性能未测 |
| 2 | **目录预压缩 brotli-11**，由已有的 `/stations.json` Worker 用 `encodeBody: "manual"` 下发 | 实测：913→724 KB（−190 KB）；类大陆灯光 −0.89 s；4G 不受字节限制，约 0 | 低–中；**这条路径本来就走 Worker，不增加计费请求** | 低：Free 套餐默认 zstd，Worker 的 `br` 是否原样透传尚待部署后用 curl 核实 |
| 3 | **目录从 `private, no-store` 改为 `private, no-cache` + ETag** | 回访：913 KB → 378 B 的 304。上一轮实测 3g 回访 `ready` 6.4→2.9–3.0 s，4G 约不变；类大陆推断 5.9 s→约 2.5–3 s | 改 `worker/index.js` 一行 | 低：已实测 304 会带上 `X-Strayhum-Region` |
| 4 | **vendor 分包**（three/d3/topojson 独立成块） | 实测：部署后回访非目录字节 177→28 KB；类大陆 JS −0.61 s、首帧 −0.66 s，Russell −0.15 s；首访首帧 −0.08–0.10 s（机制未明，只算附带收益） | 配置几行 | 低：必要时启用 `strictExecutionOrder` |
| 5 | **陆地几何移入 Worker**，栅格化仍在主线程，用同样的填充和模糊回放路径 | 实测：主线程陆地任务 490–520 ms → 240–290 ms；`ready` 前长任务 2030→1782 ms；Chromium、Firefox、WebKit 三家遮罩与各自现状 0 px 差异；陆地到达约等于今天 | 约 60 行，可回退 | 低：1× 桌面上陆地晚约 80 ms（此时 `uOpen` 约 0.05，近乎全黑）；Worker 开销在手机上约多 0.27 s |
| 6 | **着色器预编译修正**：编译时把渲染目标设为合成器缓冲，并在构造时预编译 | 修复一个现存 bug：Chrome Android 和 Safari 会触发 `compileAsync`，但 `outputColorSpace` 参数不匹配，白白多编 8 个程序，星光帧里仍要同步 link。swiftshader 没有该扩展，收益**测不出**，手机收益为推断 | 约 40 行 | 低 |
| 7 | **陆地 JSON（及懒加载的 hls 块）预压缩 brotli-11** | 实测：陆地 −25 KB；类大陆陆地到达 −0.32 s，Russell −0.10 s | 中：`/assets/*.json` 要改走 Worker，按 Worker 请求计费 | 低：协商写法与第 2 项相同 |
| 8 | **开启 0-RTT**，并给 `/` 补 ETag | 推断：TLS 恢复的回访，HTML 请求省 1 个 RTT（Russell 约 −0.1 s，类大陆约 −0.35 s）；ETag 让 2.5 KB 变成 66 B，约 0 ms | 一个开关 | 低：站内全是幂等的静态 GET |

排第一的是实例化，原因是 4G 手机上关键路径的瓶颈在 CPU，不在字节。这也是业界做法：Shopify 2023 年的地球可视化把每条弧单独一个网格改成实例化之后，单次 draw call 就能画上万条弧 ([Shopify Engineering](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe))；deck.gl 也写明，99% 的缓冲更新 CPU 时间花在逐项访问器上 ([deck.gl](https://deck.gl/docs/developer-guide/performance))。原型还顺带证实了 three.js r187 能正确绘制实例化 `LineSegments`。第 2、3 项针对目录这头"大象"。Cloudflare Free 套餐默认用 zstd ([Cloudflare](https://developers.cloudflare.com/speed/optimization/content/compression/))，边缘压到的大约是 level 3，体积比 brotli-11 大 26%。Worker 要下发已经压好的正文，必须设置 `encodeBody: "manual"`，否则运行时会再压一次 ([Workers Response API](https://developers.cloudflare.com/workers/runtime-apis/response/))；协商时要读 `request.cf.clientAcceptEncoding`，因为入站的 `Accept-Encoding` 会被改写，社区有带陷阱清单的现成实现 ([analog-canvas PR #1799](https://github.com/cascode-ai/analog-canvas/pull/1799))。`no-cache` 与 `no-store` 的区别在于前者允许缓存、每次重新验证 ([RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)；[web.dev](https://web.dev/articles/http-cache))。304 会用响应里的头覆盖缓存中存的头，所以地区信号不会冻结。

第 4 项是长期缓存的教科书做法。V8 明确说，脚本"任何部分的改动都会使整个脚本的缓存失效"，建议把稳定的库拆成单独的脚本 ([V8 博客](https://v8.dev/blog/code-caching-for-devs))。strayhum 每次推送 main 都会部署，最近 25 次构建里单包出现了 21 个不同哈希，vendor 块只有 2 个。Rolldown 文档化了 `codeSplitting.groups` 的 vendor 写法 ([Rolldown](https://rolldown.rs/reference/OutputOptions.codeSplitting))，Vite 也会自动注入 `modulepreload` ([Vite](https://vite.dev/config/build-options))。第 8 项的 0-RTT 默认关闭，所有套餐都能开，只作用于 GET/HEAD/OPTIONS，Cloudflare 提示存在重放风险 ([Cloudflare 0-RTT](https://developers.cloudflare.com/speed/optimization/protocol/0-rtt-connection-resumption/))；对一个纯静态站，这个风险可以接受。

下一步值得做原型、但这次没测的有两项。**一是在目录任务内部让出主线程**：在解析、`listeningCatalog`、`setStations` 之间插入 `scheduler.yield()`，Safari 不支持，用 `setTimeout` 兜底 ([Chrome for Developers](https://developer.chrome.com/blog/use-scheduler-yield))。它能把实例化之后剩下约 0.3 s 的目录任务切碎，改善首次轻触的响应，也可能让第 9 节的目录预加载不再推迟陆地。**二是压缩字典传输（RFC 9842）**：用上一版 JS 作字典，部署后增量的中位数只有约 0.85 KB，但只支持 Chromium 130+，在 Cloudflare 上是 beta 透传，增量要由源站自己算 ([Cloudflare](https://developers.cloudflare.com/speed/optimization/content/shared-dictionaries/)；[MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression_dictionary_transport))。vendor 分包已经拿走了这部分收益的大头，字典传输留到后面。

明确不做的有：拆分 Index/Find（只省几 KB，反而让首次打开多一次请求）、`build.target: esnext`（−51 B）、裁剪 three.js（上限约 15 KB；three.js 维护者也承认 tree-shaking"相当困难" ([three.js 论坛](https://discourse.threejs.org/t/tree-shaking-three-js/1349))）、103 Early Hints（边缘出 HTML 只要 20–35 ms，Cloudflare 在主响应头已就绪时不发 103 ([Cloudflare](https://developers.cloudflare.com/cache/advanced-configuration/early-hints/))）、实例化之后再加目录解析 Worker（Worker 被低估，结构化克隆仍在主线程上反序列化）、Service Worker（不可变 URL 的 HTTP 缓存已经做到零请求）。hls.js 空闲预加载在大陆会和目录争带宽，让灯光变晚，所以也暂不做；开场电台主机的 `preconnect` 只影响流在首转结束时仍未就绪的约 7% 情况，要先看 RUM 再决定。

## 推荐组合把灯光提前 0.5–1.6 秒，回访近乎零字节

推荐组合是上表八项全做。前六项的主体已在实验室作为同一组合（`combo7:b11`）实测；它把 JS 也压成了 brotli-11，而 JS 这一项本文列为站长决定，所以不含 JS 压缩时，类大陆的灯光时间预计要多出约 0.1–0.15 s（推断）。分包、`no-cache`、0-RTT 作用在别的阶段，与 `combo7` 的收益可以相加（推断）。

| 指标（4× CPU） | 4G 12/4/60 今天 → 推荐后 | Russell 9/3/100 今天 → 推荐后 | 类大陆 2/1/350 今天 → 推荐后 | 依据 |
|---|---|---|---|---|
| FCP（海报 + 页头） | 0.38 → 0.38 s | 0.45 → 0.45 s | 1.01 → 1.01 s | 实测；不动字体，FCP 已在地板上 |
| 唱片首帧 | 0.66 → 约 0.56 s | 0.75 → 约 0.65 s | 2.28 → 约 2.20 s | 实测（分包，n = 3） |
| 陆地上屏 | 1.42 → 1.11 s（手机校正约 1.4 s） | 约同 4G | 4.41 → 3.89 s（手机校正约 4.2 s） | 实测 + Worker 4× 校正推断 |
| **灯光上屏** | **2.94 → 2.46 s** | 约 2.9–3.1 → **约 2.4–2.6 s** | **7.85 → 6.30 s** | 4G/大陆实测；Russell 推断（该档 `ready` 与 4G 相差不到 0.05 s） |
| `ready` 前长任务合计 | 2.03 → 1.20 s | — | — | 实测 |
| 首声（显现即轻触） | 约 5.98 s + 卡顿约 0.3 s → 约 5.98 s | 约 6.05 s + 卡顿 → 约 6.05 s | 约 6.61 s + 约 0.45 s → 约 6.8 s | 推断；设计下限不变 |
| 回访（同版本）灯光 | `ready` 2.54 s → 约 2.1–2.2 s | 约同 4G | `ready` 5.86 s → 约 2.5–3 s | 4G 部分实测，其余推断 |
| 部署后回访非目录字节 | 177 → 28 KB | JS 0.42 → 0.27 s，首帧 0.74 → 0.58 s | JS 1.45 → 0.84 s，首帧 1.73 → 1.06 s | 实测 |
| 首访关键路径字节 | 1,382 → 约 1,167 KB | 同左 | 同左 | 实测字节 |

（来源：[stars all-table](/tmp/stars-research/data2/all-table.md)、[critpath runs-first-all](/tmp/critpath-research/runs-first-all.jsonl)、[critpath runs-repeat](/tmp/critpath-research/runs-repeat.jsonl)、[speed runs-repeat](/tmp/speed-research/runs-repeat.jsonl)。以上均未计入握手的 +0.18/+0.3/+1.05 s。）

"感知零变化"在这里有一个必须说明的推论：灯光和陆地来得更早，就会在 3.2 s 揭幕中更早的位置加入。实测灯光出现时的 `uOpen`，4G 上几乎不变（0.10 → 0.13，因为长任务少了，揭幕本身也走得更快）；类大陆实验室条件下从 1.0 降到 0.82。也就是说，今天的灯光是在揭幕结束后一次性亮起；改动后，约八成灯光一次亮起，最后约两成在揭幕收尾时按原有顺序渐亮。这正是设计在任何快网络上本来的表现。手机帧率更平稳，揭幕会在灯光到达之前就走完，大陆真机上大概率和今天没有差别（推断）。推荐项只让每个元素**更早**到达，从不推迟；这正是它们和第 9 节"目录预加载"的分界。

对标世界级的前后对比如下。

| 基准 | 今天 | 推荐后 | 判定 |
|---|---|---|---|
| Russell 2026 三秒预算：JS 为主页面关键路径 ≤ 1.2 MiB（1,258 KB），JS ≤ 0.62 MiB ([Infrequently Noted](https://infrequently.org/2025/11/performance-inequality-gap-2026/)) | 1,382 KB（110%），JS 174 KB | 约 1,167 KB（93%） | 超支 → 达标 |
| 参考机三秒可交互（Russell 档，含约 0.3 s 握手） | `ready` 约 3.0–3.5 s（两套测量脚本的仪器开销不同） | 约 2.7–3.2 s（推断） | 未达 → 临界，需真机确认 |
| FCP ≤ 1.8 s ([web.dev](https://web.dev/articles/fcp)) | 4G/Russell 0.38–0.45 s；大陆含握手约 2.1 s | 不变 | 两档世界级；大陆"需改进"，只有内联 CSS 能拉回，属站长决定 |
| LCP ≤ 2.5 s ([web.dev](https://web.dev/articles/vitals)) | 实验室 LCP 元素是页脚 `<p id="foot">`，目录就绪后才绘制：约 3.5 s / 大陆 8 s | 约 2.65 s / 约 6.5 s（推断） | 仍未达；要达标得让页脚不等目录，属可见改动 |
| INP ≤ 200 ms | 未测；最大单个长任务 676 ms | 目录任务约 0.3 s（推断） | 改善但未达；需要第 2 节的让出主线程 |
| CLS ≤ 0.1 | 约 0 | 约 0 | 世界级 |
| 协议与源站 | 单源站、TLS 1.3、HTTP/3、HTTPS 记录、无第三方信标；0-RTT 关闭 | 0-RTT 开启 | 世界级 |
| 回访字节 | 每次约 916 KB | 约 1 KB（304） | 不合格 → 世界级 |

有一个测量上的发现需要说明。在内联 CSS 的大陆测试中，Chrome 把揭幕中的标题 `H1.hero` 记成 LCP，时间 1.7–2.4 s；同样的页面，其他情况下记的是 8 s 的页脚。可见实验室的 LCP 记录的是"哪个元素碰巧最后绘制"，并不反映体验（[原始数据](/tmp/critpath-research/runs-first-all.jsonl)）。按站长的规则，这个页面的世界级标准更适合换成三个自定义指标：**首声 = 设计下限（FCP + 5.6 s），卡顿拉长为零；按钮完全显现（FCP + 4.0 s）之前灯光已上屏；回访零目录字节。** 推荐组合下，4G 和 Russell 三条都满足：灯光约 2.5 s，按钮完全显现约在 4.4 s。类大陆在第二条上仍差约 1.3 s（6.30 s 对 5.01 s）。能跨过这道线的只有灯光文件，那是站长决定。

## 更快但看得见：七项留给站长拍板

复核原始数据时有一个新发现：**页头从后备字体切换到网络字体的时刻，本来就不是设计出来的，它由字体到达和 JS 模块求值这个长任务谁先谁后决定。** 今天这个时刻在同一条件下就会波动，4G 上 `loadingdone` 分布在 757–1055 ms。推荐组合里的 vendor 分包只让切换时刻在约 0.1 s 内移动，仍在这个波动范围之内；目录与陆地的压缩、实例化等改动都发生在切换之后，不影响它。只有两项会实质性地挪动切换时刻：**内联 CSS** 让字体被更早发现，Russell 档的后备字体窗口从约 0.5 s 缩到 0.12–0.17 s，大陆档反而从约 0.8 s 拉长到 1.0–1.2 s；**JS brotli-11** 让 JS 在大陆上恰好和字体同时到达，3 次里有 2 次后备窗口从约 0.8 s 拉长到 1.2–1.4 s（[原始数据](/tmp/critpath-research/runs-first-all.jsonl)，n = 3，统计力有限）。这两项都改变了"字体的可见行为"，所以列入下表。

| 改动 | 速度收益 | 改变了什么感知 | 来源 |
|---|---|---|---|
| 内联 CSS | FCP 4G −0.03 s、Russell −0.07 s、大陆 **−0.38 s**；整套揭幕和首声随之提前同样的时间；大陆含握手的 FCP 回到 1.8 s 以内 | 后备字体闪现的时长改变（见上）；每次访问 HTML 多约 6 KB | 实测；[web.dev](https://web.dev/articles/extract-critical-css) 称之为"高级技巧" |
| JS brotli-11（经 Worker） | 大陆 JS −0.14 s、首帧 −0.18 s；部署后回访 −36 KB | 大陆上后备字体窗口可能拉长约 0.4–0.6 s | 实测 |
| 预加载两款页头字体 | 4G/Russell 首屏直接以最终字体出现 | **去掉**可见的字体切换；FCP 晚 40–140 ms | 实测；[web.dev 字体最佳实践](https://web.dev/articles/font-best-practices) |
| 目录预加载（`<link rel=preload as=fetch>`） | 在推荐组合之上，灯光再快 4G 约 −0.3 s、大陆约 −0.5 s（2.16 s / 5.80 s） | 陆地**变晚**：单独加时 4G/4× 1.42→2.21 s、大陆 4.41→5.33 s，叠在推荐组合上 4G/6× 1.86→2.63 s；陆地按 `land*uOpen` 绘制，到得越晚、出现时越亮 | 实测 |
| 只含坐标的灯光文件（约 37 KB br-11）先行 | 灯光 **4G 1.46 s、大陆 3.73 s**；位置为完全相同的双精度值，0 px | 有 0.5–2.9 s 的窗口灯光可见但点不了，Find 里只有开场电台；还需要 Worker 给灯光路径加地区头 | 实测 |
| 烘焙陆地遮罩（Chrome 自身像素，无损 WebP 147 KB） | 陆地 4G 1.43→0.93 s、大陆 4.41→3.60 s；主线程完全不再做陆地 | Chrome 0 px；Firefox 帧最大 2/255；Safari/WebKit 今天根本不模糊（`ctx.filter` 默认关闭 ([caniuse](https://caniuse.com/mdn-api_canvasrenderingcontext2d_filter))），换上烘焙图后最多 17/255、约 7.2 万像素 | 实测 |
| 让页脚不等目录就绘制 | 实验室 LCP 可以跟灯光、目录脱钩 | 页脚提前出现 | 推断 |

另有三项实测确认会改像素，直接否决：在着色器里算光迹三角函数（最大 102–129/255）、CPU 栅格的 OffscreenCanvas 陆地（遮罩最大 26/255）、换用 land-110m（海岸线变粗，未做视觉比对）。按大陆实测首字节时间重选开场电台池，会改变"听到哪个台"，属于内容决定。站长已经否决的轻触即出声、按流就绪落针、淡入起点，本文一概不再提。

## 实验室能证明什么，必须靠真机和 RUM 确认什么

实验室能可靠证明的有三类：字节数和压缩比、主线程 JS 时长、像素一致性。光迹实例化省下的约 330 ms `setStations` 和约 20 MB 瞬时内存属于 JS 工作，可以迁移到手机上；大陆档的收益由字节决定，也可以迁移。证明不了的是 GPU 那一半：swiftshader 下 0.3–0.6 s 的模糊栅格停顿、星光帧里 21 MB 的缓冲上传、同步着色器链接，在手机 GPU 上都会小得多。所以 4G 上测到的绝对收益，到真机上可能偏小；但 4G 的基线在真机上本来也更快。着色器修正在手机上的收益，以及 Mali、Adreno、PowerVR 上 28 顶点小实例的绘制效率，都要真机测。陆地 Worker 在实验室里没受 CPU 节流，手机上陆地预计会比实测晚约 0.27 s，上表已经做了这项校正。

落地前有四项要用最便宜的方式先核实。第一，部署到预览环境后，用 `curl -H 'Accept-Encoding: gzip, deflate, br, zstd'` 确认目录返回 `content-encoding: br` 和 723,703 B，再用只带 `gzip` 的请求确认不会误发 br。第二，每项改动都跑一次 A/B，对比字体 `loadingdone` 和唱片首帧，确认着色器预编译挪到构造阶段之后没有推迟字体切换（swiftshader 下这次编译是同步的，约 110 ms）。第三，回访时确认陆地仍先于目录处理：目录从缓存里秒回之后，两者谁先到不再有保证。第四，像素比对要在 iPhone 和一台 A24 级 Android 上再跑一遍：一致性检查只在 Chromium 中做过整帧，Firefox 和 WebKit 只比了遮罩。

最后，RUM 仍然缺席，这是所有"推断"背后共同的缺口。建议在页面里埋同源的 `performance.mark`，在首声之后、空闲时上报，不与关键路径争带宽。需要的标记有：FCP、唱片首帧、陆地上屏、灯光上屏、按钮显现、轻触（以及是否排队）、落针，以及首转墙钟时长与设计 3.4 s 之差。最后这一项直接度量"卡顿拉长"。Worker 那边按访问记录 `request.cf.colo`、`asn` 和 `clientTcpRtt`。有了这些数据，本文的每个预测都能按"国家 × 运营商"拿到 p50/p90，第 9 节那几项值不值得拿感知去换，也就有了依据。

## 结论

这轮调研换了一个看问题的角度。仪式固定之后，"首声更快"在工程上几乎无事可做；可做的是保证仪式按设计的时长走完，不被卡顿拉长，同时让世界在访客能轻触之前就已经在场。按这个标准，strayhum 在网络和协议这一层已经是世界级，差距集中在两处：一是 GPU 数据重复导致的主线程浪费，二是每次访问都重下目录这种缓存上的浪费。这两处都能用教科书式的手段修好，而且完全不碰任何能被看见的东西。

对大陆访客，推荐组合能做到的上限是：灯光约 6.3 s、回访约 2.5–3 s。要在首访时也让灯光赶在按钮完全显现之前亮起，唯一的路是灯光文件，代价是一段灯光可见却点不了的窗口。这个取舍值得在 RUM 数据出来之后、拿着真实的大陆 p75 再做决定。另外，字体切换时刻本身就是一场竞速，这意味着"字体可见行为零变化"这条规则，今后每一次加载层面的改动都要用 `loadingdone` 的 A/B 来守。

## 实施后记（2026-12-06）

第 2、3、4 项按原方案上线。第 1 项实例化光迹在实施时被否决：像素虽然 0 px 一致，但 swiftshader 下每帧耗时从 50–67 ms 涨到 150–167 ms（28 顶点小实例加逐顶点 `texelFetch`），揭幕在墙钟上被拉长近一倍。为一次性节省约 0.3 s 去承担每帧的 GPU 风险，不值得。实际上线的是等价替代：GPU 数据布局完全不变，只重写 `setStations` 里填缓冲的 CPU 循环（直接下标写入，相邻线段共用的端点每个只算一次）。在同一随机种子下，14 个顶点缓冲与旧版逐字节一致，每帧开销与像素因此天然不变。`setStations` 在 4× CPU 下从约 430 ms 降到约 240 ms。同条件实测：4G/4× 灯光上屏 2.85→2.45 s、`ready` 2.65→2.24 s；类大陆灯光 7.60→6.72 s、`ready` 7.42→6.52 s。
