# 先让唱片仪式零失误，再谈加功能

**结论先行：** 证据显示，大师级的同类作品之所以让人一见倾心，靠的是做减法，再加上一个能"上手"的物理隐喻，功能多少不是关键。Radio Garden 的评审词是 "everything could be left out"，Wind Map 是 "removing color emphasizes the texture"。RoamDial 选的是另一条路：歌名识别、歌词、Whisper 字幕都做了，V2EX 上 405 条回复多在夸它"优雅"，同时也有人要"朴素模式"和"自动隐藏 UI"；它的 Show HN 只拿到 1 分。strayhum 的唱片隐喻、落针仪式和克制的双色光，已经站在大师们认可的那一侧。剩下的差距主要不在美术上，在于**仪式必须从不失败**。研究表明，糟糕的可用性会通过挫败感倒过来拉低人们对美的评价（Tuch, Roth 等 2012）。峰终定律的元分析效应量 r≈0.58，说明一次"揭晓城市却没有声音"会被记得格外牢。所以最值得先做的几件事都不需要后端：确认能播再揭晓、静默检测、响度统一、后退键、后台标签页与锁屏（Media Session），以及 HDR 级的光照工艺。真正需要后端的只有两件：多数电台的"正在播放"歌名，和按需生成的分享卡片。不少关键数字在笔记里标为"凭记忆、未复核"，文末单独列出；"动画化 WebGL 艺术页面的第一印象"这个问题，目前没有任何直接研究。

> 说明：文中"（推断）"表示从来源推出来、但没有直接证据的判断；"（代码观察）"表示 2026-12-04 对 `web/src` 的阅读，不是外部来源。影响和成本的评级是作者根据现有代码规模做的推断。

## 同类最强作品都只做一个动作、一个隐喻，RoamDial 反其道而行

**Radio Garden 是 strayhum 真正的参照，RoamDial 不是。** 它由 Studio Puckey 与 Moniker 为荷兰声音与影像研究所的研究项目设计，2016 年 12 月上线。设计起点写得很直白："The starting point for the design of Radio Garden was that everything could be left out… The interface focuses on the invisible aesthetics of interaction"。2017 年 Dutch Design Awards 的评审称赞 "The typography and spacing top off the pleasant experience" 和 "the preference for simplicity"，并认为 "hundreds of tiny design decisions" 汇成了 "single fluid experience" ([DDA](https://www.dutchdesignawards.nl/en/gallery/radio-garden/))。注意它只是**提名，没有获奖**。Puckey 解释过为什么去掉城市名和国界："It was a big conceptual decision to sort of strip away all city names and country names"，用意是 "a nice challenge for people to find places on the globe" ([The Outline](https://theoutline.com/post/627/radio-garden-interview))。用卫星图而不用政区图，是为了让人感到 "there are no borders to radio at all"，交互则模仿老式收音机的玻璃刻度盘 ([Radio World](https://www.radioworld.com/global/radio-garden-turns-earth-into-radio-tuner))。效果很显著：**首月 1,200 万独立访客**，最大的受众出乎意料地在巴西和印度 ([Radio World](https://www.radioworld.com/global/radio-garden-turns-earth-into-radio-tuner))；2016 到 2025 年间在 HN 上被反复转贴，单帖 206 到 527 分 ([hn.algolia](https://hn.algolia.com/api/v1/search?query=radio.garden&tags=story&hitsPerPage=20))。HN 用户把它的魔力归结为呈现方式："the presentation definitely makes it seem magical"。最受喜爱的细节是换台时的静电噪声和几乎即时的起播："I love the static when tuning as well as how quickly it starts playing" ([HN 13164058](https://news.ycombinator.com/item?id=13164058))。

**数据艺术大师们说的是同一件事。** Viégas 与 Wattenberg 谈 Wind Map（已被 MoMA 收藏）时说："we felt it was important to represent movement with motion"、"removing color emphasizes the texture and patterns of wind"，还说看似简单的结果 "took us a long time to get there" ([Rhizome](https://old.rhizome.org/editorial/2012/nov/26/wind-project-fernanda-viegas-and-martin-wattenberg))。earth.nullschool 的配色全部来自感知均匀、亮度单调的色阶，如 cubehelix 和 Kindlmann ([nullschool About](https://earth.nullschool.net/about.html))。Moritz Stefaner 给"装饰过度"下了一个可以操作的定义："if your propositional density is below one, you probably have superfluous, merely decorative elements" ([truth-and-beauty](https://truth-and-beauty.net/texts/propositional-density))。Nadieh Bremer 认为美感应当是 "the extra layer on top"，她的辉光做法是把清晰的原图叠在自己的模糊版本上，称之为 "very subtle effect" ([Built In](https://builtin.com/data-science/data-sketches)；[Visual Cinnamon](https://www.visualcinnamon.com/2016/06/glow-filter-d3-visualization/))。Giorgia Lupi 主张 "Dense and unconventional data visualizations promote slowness" ([PRINT](https://www.printmag.com/article/data-humanism-future-of-data-visualization/))。（推断）把地球画成从北极上空俯视的唱片，正是 Stefaner 所说的高"命题密度"：一个形状同时承载"地球在转""音乐""唱针选择""纬线即音槽""昼夜即灯光"，没有加任何表面元素。以后每加一个 UI 元素，都应该先问它有没有新增一层深层含义。

**其他爆款的共同点是一个隐喻、一个按钮，外加"抵达"的感觉。** 下表把各家的关键决定、口碑证据和对 strayhum 的启示放在一起。

| 作品 | 关键设计决定 | 口碑证据 | 对 strayhum 的启示 |
|---|---|---|---|
| Drive & Listen | 行车记录仪画面加当地电台 | HN **804 分 / 171 评**，高于任何一帖 Radio Garden；称赞 "Really captures that feeling of arriving in a new country"；头号抱怨是站内广告，静电 "jarringly loud"；多人要求**夜间模式**（含 "night plus rain"）([HN 23543043](https://news.ycombinator.com/item?id=23543043)) | 落地时的"抵达感"是核心；夜色和天气这类地点线索有真实需求 |
| WindowSwap | 只有一个 "open a new window" 按钮，刻意不加可能带来压力的功能 | 到 2022 年 1 月收到 150 多个国家的 2 万多份投稿 ([Muse by Clios](https://musebyclios.com/advertising/2-minutes-with-vaishnav-balasubramaniam-and-sonali-ranjit-creators-of-windowswap/)；[Plinth](https://plinth.uk.com/blogs/in-the-studio-with/window-swap-video-interview)) | 单一入口，抗拒加功能 |
| Poolsuite FM | 经典 Mac 桌面的整体世界观 | 评论者认为没人 "was willing to break the spell for a cheap laugh" ([Design with Liron](https://lirontocker.substack.com/p/designing-for-an-era-poolsuite-fm))；创始人称不直接变现才让它活下来 ([Product Hunt](https://www.producthunt.com/stories/what-marty-bell-founder-of-poolsuite-has-to-say-about-building-for-fun)) | 不打破"咒语"，不变现 |
| Radiooooo | 手绘钢笔地图，曲目凭直觉挑选 | HN 371 分，称其 "refreshingly distinctive"；批评集中在年代标错、暂停键难找、无障碍差 ([HN 22491598](https://news.ycombinator.com/item?id=22491598)) | 手作感能赢得喜爱；内容标错会侵蚀信任 |
| Lofi Girl | 窗外光线随一天变化 | "just enough animation for it not to be static" ([Wikipedia](https://en.wikipedia.org/wiki/Lofi_Girl)) | 长时间循环需要"刚好够"的动态 |
| RoamDial | 球体加流派"粒子星系"，功能很全：元数据、歌词、实时字幕、多源切换、响度统一 | V2EX 405 条回复，"太优雅了"；HN Show 只有 1 分 ([V2EX](https://edge.v2ex.com/t/1249321)；[hn.algolia](https://hn.algolia.com/api/v1/search?query=roamdial&hitsPerPage=20)) | 见下文 |

**RoamDial 自己的用户已经指出了它的软肋。** 它的文案很有诗意，例如 "Press play. Leave the destination to chance."，并承诺免账号、无广告 ([roamdial.com](https://roamdial.com/))。但 V2EX 用户嫌视觉 "too flashy for daily phone use"，要求朴素模式、锁定球体位置、几秒后**自动隐藏 UI**；还报告滚轮缩放会意外换台，而且很难回到上一台。实时字幕功能会把音频延迟 12 到 15 秒 ([V2EX](https://edge.v2ex.com/t/1249321))。（推断）在功能深度上追赶 RoamDial，等于走进它最强的战场，而且得承担它已经暴露出来的视觉疲劳。strayhum 要超越它，应该在 Radio Garden 设下的标准上做到更好："single fluid experience"，再加上 Radio Garden 没有的东西：一个有作者性、有情绪的仪式。还要注意 Awwwards 的计分方式：Design 40%、Usability 30%、Creativity 20%、Content 10% ([Awwwards](https://www.awwwards.com/about-evaluation/))。可用性的权重比创意还高。

## 感知研究定下三条硬约束：第一眼要简单，仪式不能失败，"此刻"要能被感到

**第一眼的美感取决于视觉复杂度和原型性。** Lindgaard 等人 2006 年发现，网页在 50 ms 和 500 ms 下的吸引力评分高度相关 ([T&F](https://tandfonline.com/doi/abs/10.1080/01449290500330448))。Tuch 等人 2012 年发现，视觉复杂度和原型性**在 17 ms 内**就会影响审美评分；"低复杂度 + 高原型性"最受欢迎。原型性的作用在极短曝光下较弱，看得越久越重要 ([Google Research PDF](https://research.google.com/pubs/archive/38315.pdf))。Reinecke 与 Gajos 用约 4 万人的数据显示，偏好的复杂度因人群差异很大，但教育程度越高越偏好简单 ([Harvard](https://eecs.harvard.edu/~kgajos/papers/2014/reinecke14visual.shtml))。（推断）黑底上一张发光的盘、一行字、一个按钮，处在复杂度最低的一端，这是 strayhum 最大的先天优势。但"地球即唱片"在原型性上偏低，它既不像电台应用，也不像地球仪。按 Tuch 的结论，这个代价会在头一两秒之后显现。所以"第一秒就能读懂这是唱片，也是地球"应该当作一个明确的设计目标。需要说明的是，所有这类研究用的都是普通网站的静态截图，**没有一项研究过暗色、动态的 WebGL 艺术页面**。

**美能换来最初的好感，挫败会把好感倒扣回去。** Tuch、Roth 等人 2012 年用 80 人做了 2×2 实验：审美水平**不影响**感知到的可用性，而糟糕的可用性会通过挫败感**降低用后的审美评价** ([Google Research](https://research.google/pubs/is-beautiful-really-usable-toward-understanding-the-relation-between-usability-aesthetics-and-affect-in-hci/))。峰终定律的元分析覆盖 174 个效应量，得到 **r = .581**，时长效应几乎为零；不过峰终的预测力与"整体平均体验"相当，并不独占优势 ([Alaybek 等 2022](https://ideas.repec.org/a/eee/jobhdp/v170y2022ics0749597822000334.html))。放到交互任务里，结论更混杂：Cockburn 等人只在三种表单条件中的一种里观察到峰终效应 ([researchr](https://researchr.org/publication/CockburnQG15))。（推断）每次落针时，"城市名揭晓 + 音乐最初几秒"就是设计好的峰值；"揭晓了城市却没有声音"则是一个负峰值，而负峰值会被不成比例地记住。因此**断流和静默是审美问题，不只是可靠性问题**。

**"固定仪式 + 未知结果"正好落在愉悦最高的区间，但要警惕老虎机化。** Salimpoor 等人发现，音乐带来的愉悦伴随多巴胺释放，**期待阶段主要涉及尾状核，高峰愉悦主要涉及伏隔核** ([Nature Neuroscience](https://www.doi.org/10.1038/NN.2726))。Cheung 等人 2019 年发现，**低不确定性搭配高惊喜**时愉悦最高 ([Current Biology](https://doi.org/10.1016/j.cub.2019.09.067))。（推断）同一套落针仪式（可预期），配上一座随机的城市（惊喜），恰好落在这个象限。仪式本身要保持不变，变化只留给内容。同一类机制也支撑着可变奖励带来的强迫性循环，Schüll 对赌博机"machine zone"的民族志研究就是例证。目前 strayhum 没有赌注、没有连胜、没有通知，这条边界应当守住。

**随机发现需要一点"相关性"兜底。** Kotkov 等人 2018 年发现，多数类型的意外发现能拓宽偏好，但**有一种"意外性"会降低满意度** ([PDF](https://will-qianzhao.github.io/pubs/kotkov2018sac.pdf))；Chen 等人发现好奇心会调节这种收益 ([PDF](https://www.comp.hkbu.edu.hk/~lichen/download/p240-chen.pdf))。（推断）"沿音槽向西"是一种有结构的意外：新奇，但有清晰的地理逻辑。音乐台过滤和夜间过滤也都是低成本的相关性兜底。

**长仪式之所以站得住，是因为它掩盖了真实的连接延迟。** NN/g 建议多数 UI 动画控制在 100 到 500 ms ([NN/g](https://nngroup.com/articles/animation-duration))。Maister 指出，有事可做的等待显得更短，原因不明的等待显得更长 ([PDF](http://www.columbia.edu/~ww2040/4615S13/Psychology_of_Waiting_Lines.pdf))。Harrison 等人发现，进度条的节奏会改变人对时长的感知 ([CMU](https://kilthub.cmu.edu/articles/journal_contribution/Rethinking_the_Progress_Bar/6470396/1))。（推断）约 3 秒的转盘比 UI 指南长 6 到 30 倍。它站得住，是因为它把直播流 1 到 3 秒的连接时间变成了"进行中、有事可看"的等待。这也意味着转盘应当跟真实的缓冲状态绑定，第十次快速换台时不该还要等满 6 秒。

**"活着"的价值在于共时感。** 2020 年线上演唱会的研究发现，**直播比预录产生更多社会联结** ([Swarbrick 等](https://pmc.ncbi.nlm.nih.gov/articles/PMC8180877))；物理临场感能预测与艺人和观众的联结 ([Onderdijk 等](https://pmc.ncbi.nlm.nih.gov/articles/PMC8260031))。Radio Garden 团队成员撰写的研究提到，用户把它描述为逃离 "likes" 气泡；年长听众则把它比作当年拧刻度盘找台 ([Lewis & Mitchell 2021](https://repository.londonmet.ac.uk/7089))。HN 上最打动人的评论来自思乡：dijit 说听到家乡电台 "indescribable" ([HN 23477771](https://news.ycombinator.com/item?id=23477771))。需要注意，**没有任何对照研究比较过"远方直播电台"和"同样内容的录音"**。

**声音方面，落针声是一个教科书式的"听觉图标"，但必须克制。** Gaver 的听觉图标理论认为，带语义联系的日常声音无需学习就能理解 ([IOA PDF](https://www.ioa.org.uk/system/files/publications/WW%20GAVER%20AUDITORY%20ICONS.pdf))。Material 的声音指南建议，标志性声音要 "used infrequently"、"applied consistently"，并让用户能选择不带装饰音的模式 ([Material](https://m2.material.io/design/sound/applying-sound-to-ui.html))。这条只来自搜索摘要，没有核实原文。同类产品里，响度是反复出现的抱怨："punishingly loud" ([HN 13164058](https://news.ycombinator.com/item?id=13164058))，"normalization/tweaking is needed" ([HN 23543043](https://news.ycombinator.com/item?id=23543043))。

## 按影响与成本排序的改进清单：17 项中 15 项不需要后端

下表是本报告的主体建议。"影响"指对"一见倾心"和"持续喜爱"的预期贡献，"成本"指在现有约 1,300 行代码上的工作量，两者都是推断。"需后端"一栏按照 strayhum 目前"无后端"的约束标注。

| 优先级 | 改进 | 依据（来源） | 影响 | 成本 | 需后端 |
|---|---|---|---|---|---|
| P0 | **确认能播之后再揭晓城市**。连接未就绪时，让 crackle 作为"调频底噪"继续，转盘慢转等待；失败就"抬针"直接换下一台，不揭晓城市 | 负峰值与挫败感会倒扣审美（[Tuch, Roth 2012](https://research.google/pubs/is-beautiful-really-usable-toward-understanding-the-relation-between-usability-aesthetics-and-affect-in-hci/)；[Alaybek 2022](https://ideas.repec.org/a/eee/jobhdp/v170y2022ics0749597822000334.html)）；有事可做的等待显得更短（[Maister](http://www.columbia.edu/~ww2040/4615S13/Psychology_of_Waiting_Lines.pdf)） | 高 | 低 | 否 |
| P0 | **静默/死气检测**：在 CORS 允许时，RMS 低于 −60 dBFS 持续 15 到 20 秒即判定死气；不允许时，看 `currentTime` 是否卡住。先重试同一台一次，再换台 | Icecast 掉线时常常给静音而不报错（[Mozilla 777642](https://bugzilla.mozilla.org/show_bug.cgi?id=777642)；[Radio Mast](https://radiomast.io/solutions/stream-monitoring)）；Safari 的 `stalled` 事件不可靠（[MDN](https://developer.mozilla.org/docs/Web/Events/stalled)） | 高 | 低 | 否 |
| P0 | **响度统一与落针声纪律**：CORS 流经 GainNode 和 DynamicsCompressor 平滑音量；落针声音色始终如一、比音乐轻，自动漂移时可以省掉；提供"安静"选项 | 响度抱怨（[HN 13164058](https://news.ycombinator.com/item?id=13164058)；[HN 23543043](https://news.ycombinator.com/item?id=23543043)）；RoamDial 已提供响度统一（[V2EX](https://edge.v2ex.com/t/1249321)）；hero sound 原则（[Material](https://m2.material.io/design/sound/applying-sound-to-ui.html)） | 高 | 低 | 否 |
| P0 | **"上一台"与防误切**：← 键或按钮回到上一台；Keep 一台或刚手动选台后暂停自动漂移 | RoamDial 误切后难回退（[V2EX](https://edge.v2ex.com/t/1249321)）；Radio Garden 2020 加了 Lock（[HN 23477771](https://news.ycombinator.com/item?id=23477771)）；掌控感提升聆听价值（[Krause 等](https://researchonline.jcu.edu.au/64286/7/64286_Krause_et_al_2015.pdf)） | 中高 | 低 | 否 |
| P0 | **后台与锁屏**：用 Media Session 显示"台名 / City, Country"，把 next/prev 映射为换台；`visibilitychange` 时停止渲染和分析；iOS 上谨慎使用 `createMediaElementSource`，或设置 `audioSession.type='playback'` | [web.dev Media Session](https://web.dev/articles/media-session)；iOS 后台挂起 AudioContext（[WebKit 261554](https://bugs.webkit.org/show_bug.cgi?id=261554)）；静音键问题（[WebKit 237322](https://auto-bugs.webkit.org/show_bug.cgi?id=237322)）；背景聆听是常态（[Nusbaum 2014](https://beatylab.la.psu.edu/files/2020/08/2014a_Nusbaum_PACA.pdf)） | 高 | 中 | 否 |
| P1 | **光的工艺升级**：在 HalfFloat 渲染目标里累加光点；光点核心亮度设为 2 到 4，bloom 阈值约 1.0，让唱片和音槽不发光；最后用 OutputPass 做 AgX 色调映射和 ±0.5/255 抖动；移动端用 mipmap bloom 或预烘焙光晕 | 只让超出阈值的光点发光（[three.js forum](https://discourse.threejs.org/t/selective-bloom-ordering-puzzle/43150/3)；[pmndrs Bloom](https://pmndrs.github.io/postprocessing/public/docs/class/src/effects/BloomEffect.js~BloomEffect.html)）；渲染到目标时必须显式做色调映射（[forum](https://discourse.threejs.org/t/tone-mapping-overview/75204)）；"清晰核心叠在模糊上"（[Visual Cinnamon](https://www.visualcinnamon.com/2016/06/glow-filter-d3-visualization/)） | 高 | 中 | 否 |
| P1 | **隐喻第一秒可读**：加一到两个"唱片锚点"（唱臂或唱针的剪影、中心轴孔、音槽反光），并做 5 秒第一印象测试 | 低原型性的代价会随观看时间增大（[Tuch 2012](https://research.google.com/pubs/archive/38315.pdf)）；命题密度原则（[Stefaner](https://truth-and-beauty.net/texts/propositional-density)） | 高 | 低到中 | 否 |
| P1 | **首帧海报与"亮灯"开场**：在 HTML 里内联约 10 KB 的 SVG 唱片；字体预加载并用 `font-display: optional`；先编译着色器；光点按夜侧逐片亮起 | 获奖 WebGL 站常因加载慢被批评（[UX Planet](https://uxplanet.org/best-website-designs-of-2021-and-what-they-have-in-common-5a49e3c972fa)）；[web.dev 字体](https://web.dev/articles/preload-optional-fonts) | 中高 | 低到中 | 否 |
| P1 | **重复落针加速**：第一次走完整仪式；之后以缓冲就绪为准，最短约 1.5 秒；再次点击可跳过 | 动画往往偏长（[NN/g](https://nngroup.com/articles/animation-duration)）；不要让人等动画（[Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)，[R]） | 中 | 低 | 否 |
| P1 | **沉浸/副屏模式**：鼠标静止 N 秒后 UI 淡出，只留唱片；空闲时降到 30 fps；把 DPR 上限分平台设置 | V2EX 用户要求自动隐藏和朴素模式（[V2EX](https://edge.v2ex.com/t/1249321)）；按需渲染（[three.js manual](https://threejs.org/manual/en/rendering-on-demand)；[R3F](https://r3f.docs.pmnd.rs/advanced/scaling-performance)） | 中 | 低 | 否 |
| P1 | **强化"此刻"**：在现有当地时间和昼夜之外，加入晨昏线的光变和台的自我描述；天气需要外部 API | Radio Garden 在城市间切换时显示当地时间（[DDA](https://www.dutchdesignawards.nl/en/gallery/radio-garden/)）；"night plus rain" 的需求（[HN 23543043](https://news.ycombinator.com/item?id=23543043)）；Wind Map 的飓风登陆时刻（[Rhizome](https://old.rhizome.org/editorial/2012/nov/26/wind-project-fernanda-viegas-and-martin-wattenberg)） | 中 | 低（天气：中） | 否（天气：可选） |
| P1 | **无障碍**：并行的 DOM 台列表，可键盘选台；提供明确的"暂停动态"控件；HUD 文字下加柔和暗幕以保证对比度 | WCAG 2.2.2（[W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)）、1.4.3（[W3C](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)）；获奖站的无障碍得分 "came in ugly"（[ZURB](https://radar.zurb.com/article/your-award-winning-site-might-be-locking-people-out)） | 中 | 中 | 否 |
| P1 | **Keep 持久化与导出**：导出 JSON，或编码成一个 URL | "I once lost a good list of saved radios"（[HN 23477771](https://news.ycombinator.com/item?id=23477771)） | 中 | 低 | 否 |
| P2 | **分享"落地那一刻"**：构建时为每个城市生成静态页和 OG 图（Satori），配合 Web Share，文案带当地时间。需要先放开"无深链"的设定 | Radiooooo 用户要求把 ID 放进 URL（[HN 22491598](https://news.ycombinator.com/item?id=22491598)）；[workers-og](https://www.github.com/kvnang/workers-og)；[MDN share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) | 中高 | 中 | 静态预生成不需要；动态生成需要边缘计算 |
| P2 | **按需显示的"正在播放"**：默认不显示，悬停或轻点时以排版方式显示。服务器开放 CORS 的直接在客户端读 ICY；其余用一个小型 Worker 读取一个 metaint 块，缓存 15 到 30 秒 | "I wish it would show the song names"（[HN 23477771](https://news.ycombinator.com/item?id=23477771)）；ICY 头常被 CORS 挡住（[Xiph #2401](https://gitlab.xiph.org/xiph/icecast-server/-/issues/2401)）；"Make it toggle"（[HN 13164058](https://news.ycombinator.com/item?id=13164058)） | 中高 | 中 | 多数电台需要（轻量） |
| P2 | **PWA 安装**：安装后可以免手势续播上一台 | Chrome 允许已安装的 PWA 自动有声播放（[Chrome](https://developer.chrome.com/blog/autoplay)） | 中 | 低 | 否 |
| P2 | **会话的"结尾"与策展高点**：暂停时淡出，唱片上留下今晚走过的光痕；自动漂移偏向当地正值夜间的台 | 峰终与时长忽视（[Alaybek 2022](https://ideas.repec.org/a/eee/jobhdp/v170y2022ics0749597822000334.html)），但在 HCI 中证据混杂（[Cockburn 2015](https://researchr.org/publication/CockburnQG15)），需要测试 | 中（不确定） | 中 | 否 |

**P0 这一组的共同目标，是让峰值永远不落空。** 代码显示，strayhum 已经在转盘开始转动时就并行发起连接，这一点做得很对。但 `go()` 在 `renderNow()` 揭晓城市**之后**才等待连接结果；连接失败时，用户会先看到一座城市，再看到 "Silence there. Moving on."（代码观察，`web/src/main.js`）。在峰终框架里，这正是最该避免的负峰值。（推断）把揭晓的时机改成"`playing` 事件触发之后"，失败时让唱针在空中抬起，然后静静地转向下一台。这样可以用唱片自己的语言把"死台"变成仪式的一部分，用户甚至察觉不到失败。另外，播放器目前只在 `error`、`ended` 和 `waiting` 超过 12 秒时判定掉线，没有 RMS 静默检测（代码观察，`web/src/player.js`），所以"有连接但一直静音"的流会一直挂着。笔记中 radio-browser 的 `lastcheckok`、`url_resolved`、`ssl_error` 字段 ([Radio Browser API](https://docs.radio-browser.info/)) 可以在构建目录时用来预筛。

**iOS 是 P0 里风险最高的一项。** 播放器会先用 CORS 尝试，并调用 `createMediaElementSource` 接入分析器（代码观察）。一旦这样做，音频就只从 AudioContext 输出；如果 iOS 在后台挂起这个 context，锁屏后就会变成无声 ([WebKit 261554](https://bugs.webkit.org/show_bug.cgi?id=261554))。另外，Safari 遇到跨域 302 重定向时会**静默输出全零、不报任何错** ([WebKit 214932](https://www2.webkit.org/show_bug.cgi?id=214932))。（推断）在 iOS 上放弃分析、只用 `<audio>` 直接播放，让光的"呼吸"退回到合成的节奏，是最稳的做法，但需要在真机上验证。

**P1 的光照工艺，决定 strayhum 能否从"好看"走到"像真实的光"。** 目前渲染器只设置了像素比上限，没有 bloom、色调映射和抖动（代码观察，`web/src/record.js`）。CSS 里已有一层颗粒（`.grain`），但它没法解决着色器输出近黑渐变时的条带问题。（推断）按笔记中的配方，让光点核心超出 1.0、阈值 bloom 只作用于灯光，就能得到"不用分层的选择性辉光"，这与 Bremer 说的"清晰核心叠在模糊之上"是同一个思路。配色上要守住 Wind Map 的纪律：只有在承载数据时才引入第三种色相。

**明确不该做的事，证据同样充分。** 广告和订阅制：Radio Garden 2025 年加入全屏广告和月订阅后，差评成片涌现（[Google Play](https://play.google.com/store/apps/details?id=com.jonathanpuckey.radiogarden&hl=en_US)，评论内容转述自搜索摘要）。Drive & Listen 的头号抱怨也是广告 ([HN 23543043](https://news.ycombinator.com/item?id=23543043))。默认显示国界和城市名：Puckey 刻意去掉了它们，HN 上的折中方案是 "Make it toggle"。滚轮换台和滚动劫持：见 RoamDial 的误切问题和 [Creative Bloq](https://www.creativebloq.com/netmag/dangers-scroll-hijacking-web-design-81412684)。连胜、稀有台抽奖之类的机制：会滑向可变奖励的强迫循环。为功能而牺牲即时性：RoamDial 的字幕带来 12 到 15 秒延迟。

## strayhum 已经做对的事，每一项都能找到证据

**第一眼的简洁和单一入口，正符合最强的第一印象证据。** 开场是一行 "Somewhere, a song is playing."、一个按钮和一张盘，处在 Tuch 2012 所说的低复杂度一端 ([Google Research PDF](https://research.google.com/pubs/archive/38315.pdf))，也就是 WindowSwap 的单按钮哲学。这个按钮同时满足了浏览器自动播放必须由用户手势触发的规定 ([Chrome](https://developer.chrome.com/blog/autoplay))。仪式本身因此也解决了技术约束，这是一处高命题密度的设计。

**唱片隐喻和落针仪式，是 RoamDial 和 Radio Garden 都没有的钩子。** Radio Garden 最受喜爱的是静电噪声加即时起播 ([HN 13164058](https://news.ycombinator.com/item?id=13164058))；strayhum 合成的唱针落下声和底噪，是语义更强的听觉图标 ([Gaver](https://www.ioa.org.uk/system/files/publications/WW%20GAVER%20AUDITORY%20ICONS.pdf))。先旋转、后揭晓的顺序，对应期待到回报的神经机制 ([Salimpoor 2011](https://www.doi.org/10.1038/NN.2726))。转盘期间并行连接，把延迟变成了有事可看的等待 ([Maister](http://www.columbia.edu/~ww2040/4615S13/Psychology_of_Waiting_Lines.pdf))。（推断）HN 上 RoamDial 几乎没人讨论，说明"地球上随机放电台"本身已经不够新鲜；唱片的意象，正是 Drive & Listen 式的那种视觉辨识度。

**把神秘放在前面、信息按需给出，这个分寸已经找对了。** 悬停时显示说明、落地时才揭晓城市，正好对应 HN 上关于标签的折中："resist those wanting land boundaries added; it will lose some mystery"，同时 "Make it toggle" ([HN 13164058](https://news.ycombinator.com/item?id=13164058))。落地时显示"当地时间 · night/daylight"（代码观察），与 Radio Garden 显示当地时间的做法一致 ([DDA](https://www.dutchdesignawards.nl/en/gallery/radio-garden/))，也对应直播研究里"共时感"带来的联结 ([Swarbrick](https://pmc.ncbi.nlm.nih.gov/articles/PMC8180877))。夜间过滤直接回应了 Drive & Listen 用户最集中的需求 ([HN 23543043](https://news.ycombinator.com/item?id=23543043))。

**"沿音槽向西"和 4 到 7 分钟的自动漂移，是有结构的意外，而且节奏不催人。** 它们满足了 Kotkov 意义上"有逻辑的意外" ([PDF](https://will-qianzhao.github.io/pubs/kotkov2018sac.pdf))，并避开了老虎机式的高频循环。只收音乐台的目录，回应了 "a commercial break every 6 minutes" 和偏好 "music where I don't understand the lyrics" 的声音 ([HN 23477771](https://news.ycombinator.com/item?id=23477771))；仓库 README 的首轮验证显示，单靠标签只有约 72% 的台"此刻在放音乐"，分类器过滤因此有实际意义。无广告、无账号，则直接避开了 Radio Garden 近年口碑下滑的主要原因。

**基础工艺有几处已经达标。** 双色光（夜晚暖、白天冷）符合 Wind Map 和 nullschool 的色彩克制原则；已支持 `prefers-reduced-motion`（降速旋转），有 `aria-live` 的正在播放区域，有空格、→/N、R、K、Esc 快捷键，Keep 存在 localStorage，像素比上限为 2，没有滚轮换台（全部为代码观察）。这些正好避开了 RoamDial 的误切问题，也满足了 Drive & Listen 用户对快捷键的需求。

## 证据薄弱之处，以及笔记中标为未核实或凭记忆的数字

**几个关键问题至今没有直接证据。** 第一，没有任何研究测过**动态 WebGL 艺术页面**的第一印象；Tuch 和 Lindgaard 的研究都只用静态截图。所以"隐喻第一秒可读"只能靠 5 秒测试和眼动观察来验证。第二，**仪式类长过渡**被重复看多次后，是愉悦还是厌烦，没有实证研究；在缓冲之外，最佳的落针时长要靠 A/B 测试确定。第三，UI 声音的厌烦阈值（频率、响度、重复次数）没有可用数据。第四，"远方直播"与录音相比带来的临场感，没有对照研究。第五，环境类、后台类网页的长时留存因素，没有研究。第六，峰终定律在网页会话结尾的作用，在 HCI 中证据混杂，所以"晚安式结尾"只能算一个待测试的假设。第七，"正在播放"歌名对神秘感的净影响目前未知：用户明确要求过 ([HN 23477771](https://news.ycombinator.com/item?id=23477771))，但 Radiooooo 的经验说明，无法识别的曲目本身也可以是一种价值 ([HN 22491598](https://news.ycombinator.com/item?id=22491598))。此外，调研只读了 RoamDial V2EX 帖子的前约 100 条回复，没有拿到 Reddit 数据，也没找到 Puckey 谈静电声或准星吸附设计的一手访谈。

**下列数字和说法在笔记中被标为凭记忆、二手或未核实，引用前需要复核：**

| 数字/说法 | 笔记标注 | 处理建议 |
|---|---|---|
| Tractinsky 2000 约 132 名被试 | [R] 凭记忆 | 引用时去掉样本量 |
| Kahneman 1993 冷水实验 n=32、约 69% 选更长的一次 | [R] | 复核原文 |
| Redelmeier 2003 结肠镜研究 n≈682 | [R] | 复核原文 |
| Salimpoor 2011 PET 实验仅 8 人 | [R] | 只能当作机制演示 |
| Ferreri 2019 n=27；Cheung 2019 与 Gold 2019 的结论细节 | [R] | 复核原文 |
| Harrison 2010 进度条带来约 11% 的感知加速；"末段加速最佳" | [R] | 本报告只用作类比 |
| NN/g 0.1/1/10 秒阈值；Material 的 225/195/375 ms；Apple HIG 原文 | [R]，未重新抓取 | 对照现行文档 |
| Sloboda 等 2001 "约 44% 的时刻有音乐" | 经 Nusbaum 2014 转引 | 二手 |
| Spotify "generalist 流失率低约 25 个百分点" | 来自摘要和幻灯片片段，属观察性研究 | 复核全文，不可作因果解读 |
| Material 声音指南、Ikeda "too rich becomes too much"、Koblin "spiderweb of light"、Fragapane 引语 | 搜索摘要 | 公开引用前核对原文 |
| Radio Garden 台数：约 1.2 万（DDA）、约 1.4 万（Ars Electronica）、4 万以上（官方 2024） | 来源互相冲突 | 注明来源和年份 |
| 疫情期间印度、墨西哥等流量最大（转引自 The Guardian） | 二手，未核实原文 | 慎用 |
| Radio Garden 2024–2025 应用商店差评内容 | 页面无法加载，转述自搜索摘要 | 慎用 |
| Radio Garden 深链格式 `/listen/{slug}/{id}` | 凭记忆 | 核实 |
| Cloudflare Workers 免费额度（10 万请求/天、10 ms CPU） | 未核实 | 查官方 limits 页面 |
| NeutralToneMapping 首次出现的版本（据信是 r162）；桌面 Chrome 是否原生支持 HLS；iOS 上 `audio.volume` 是否只读 | 未确认 | 真机或文档核实 |
| "保持 60fps 并有 HTML 降级的站点得分更高" | 二手评论，未核实 | 不采信 |
| iOS 后台挂起 AudioContext 在 iOS 26 时代是否已修复 | 无权威说法 | 真机测试 |

## 结论

这次调研改变了一个判断：strayhum 要超越的对象，与其说是 RoamDial，不如说是 Radio Garden 的 "single fluid experience" 这个标准。RoamDial 的功能清单反而是一份"不该照抄"的清单，它的用户自己在要求更朴素、能自动隐藏的界面。strayhum 在美学和隐喻上已经领先，眼下最大的风险来自很少被当作设计问题对待的地方：死台、静音、响度跳变、iOS 后台无声。研究表明，这些问题会回过头来降低人们对美的评价。唱片隐喻在这里有一个独特的优势：它自带一套表达失败的语言。抬针、空转、底噪，可以把整个品类最大的弱点（不可靠的直播流）变成仪式的一部分，这是地球仪类产品做不到的。

在策略上，前十三项改进都能在"无后端"的约束内完成。只有"正在播放"和动态分享卡片需要一个很轻的边缘服务。建议先把 P0 和 P1 做完，然后用两个小实验去验证证据最薄弱的两个赌注：一是 5 秒第一印象测试，检验"唱片 + 地球"能否在一眼之间读懂；二是重复落针时长的 A/B 测试，检验仪式的长度。之后再决定是否为歌名放开"无后端"的约束。
