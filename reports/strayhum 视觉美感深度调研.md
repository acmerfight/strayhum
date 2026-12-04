# 让唱片转得像有质量、亮得像真光

**结论先行：** 首轮 P0/P1 落地之后，strayhum 的构图、隐喻和光照管线已经站在大师们认可的一侧。剩下的瑕疵大多不在"画了什么"，而在"怎么动"和"有多响"：转得太快，闪得太重，小字太细，模糊用得太多。最大的单项问题是落针转盘。它用 easeInOutCubic 驱动角度，峰值角速度是平均值的 3 倍。首次落针在 3.4 秒内最多转 7.68 rad，**峰值约 6.8 rad/s（约 65 rpm）**，是真实唱片 33⅓ rpm 的两倍；开启"减少动态"后同一圈压缩进 0.5 秒，**峰值约 46 rad/s**。而 Apple 的审核标准点名要关掉的，正是这种全屏"spinning, or vortex"效果。换成"电机起转、定速巡航、临界阻尼落定"的速度模型，时长不变，峰值可以降到 3.49 rad/s 以下。其次是闪烁：现在是 ±18% 的正弦，应收到 ±4–10% 的低频噪声，只让少数光点有明显起伏，Lieberman 的说法是 "like salt"。再次是排版系统：等宽小字用了 4 个字号、5 个字距、300 字重，应收拢为 2 个字号、1 个字距（约 0.12em）、400 字重。真正能把作品推向"世界级"的新增内容只有两件，都是推断：把 Kept 做成一张 QSL 收听证卡，以及落针时沿唱片边缘短暂浮现城市名的"玻璃刻度盘"。两件都不需要后端，也都来自电台文化本身，不是外加的装饰。证据最薄的是闪烁频率阈值、旋转的安全速度阈值和"模糊揭示是否廉价"，这些只能当作品味判断，需要靠观察来校准。

> 标注约定：（推断）指从来源推出、没有直接证据的判断；（品味）指作者的审美取舍；（代码观察）指 2026-12-04 对 `web/src` 的阅读，不是外部来源。工作量 S 约半天以内，M 约 1–2 天，L 约 3 天以上，均为推断。本报告不重复首轮已经落地的内容（播放确认后揭晓、静默检测、Media Session、HDR 渲染目标与抖动、首帧海报、重复落针提速、空闲隐藏、Still 模式等）。

## 大师们共用一套语法：展示而不加工，光有热核，运动有质量

### 隐喻要做事、要克制，不能自我感动

**唱片封套正典给出的第一条规则是"展示，不加工"。** ECM 设计师 Barbara Wojirsch 说："It's a picture, we choose the picture to show it, not because we want to work with it"；她只用 "a small repertoire of sans serif typefaces"，靠留白制造张力。Manfred Eicher 想要的封面是 "enigmatic, or dry, or weird, dark or cold"，好让人想听音乐；Dieter Rehm 把 ECM 的包装称为 "the reduced visual language" ([Eye, 1995](https://eyemagazine.com/feature/article/think-of-your-ears-as-eyes))。离 strayhum 最近的先例是 Joy Division 的 *Unknown Pleasures*：一张脉冲星 CP 1919 的射电脉冲堆叠图，Saville 把它从白底黑线反转成黑底白线，理由是 "the more this could be an enigmatic black thing, the more it might evoke the title" ([Test Pressing](https://www.testpressing.org/magazine/peter-saville-talks-joy-divisionnew-order-sleeves)；图源见 [Wikipedia](https://Www.Wikipedia.org/wiki/Unknown_Pleasures))。一张**射电信号的数据图，以黑底上的光线呈现**，成了音乐史上最受喜爱的图像之一，这几乎就是"用光画的唱片"。（推断）这些线之所以显得必然、不像装饰，是因为它们承载真实数据。

**隐喻招来批评，从来不是因为用了隐喻，而是因为它不干活。** Apple Podcasts 2012 年的盘式录音机界面被 Gizmodo 称为 "horrible"，说它 "no real purpose"，2013 年 3 月被移除 ([Gizmodo](https://gizmodo.com/5991798/apples-podcasts-app-no-longer-has-horrible-reel-to-reel-skeuomorphism))。Kundera 对媚俗的定义是 "It is the second tear that makes kitsch kitsch"，即为自己的感动而感动 ([LitCharts](https://litcharts.com/lit/the-unbearable-lightness-of-being/terms/kitsch))。原研哉把"空"看作 "a possibility of being filled" 的容器 ([Quartz](https://qz.com/quartzy/1140182/mujis-design-philosophy-is-emptiness-not-minimalism-says-kenya-hara))；Rams 要求设计 "honest"，并且 "as little design as possible" ([Vitsoe](https://www.vitsoe.com/us/about/good-design))。Teenage Engineering 的 OB-4 是正面例子：它说自己 "memorises everything you play on an endless looping tape"，而且真的会录、会循环，隐喻是一种行为，不是一张图 ([TE 新闻稿](https://teenage.engineering/_img/5f748b120ac0440004e5b8a4_original.pdf))。（推断）由此可以得出一条可执行的标准：**只画唱针"知道"的东西**，也就是音槽、旋转和接触点；不画材质，不画道具，不演怀旧。

### 光要有热核、有层级，冷暖各守一侧

**发光的写法有一套具体配方。** John Nelson 的 Firefly 制图法要求底图 "Dark, de-saturated"，在视觉优先级上退后；点光是 "abrupt white center"，然后是饱和的主题色，边缘是 "fully transparent theme color"；线光是 "Lines stay white, copies in the thematic color, increasingly thick and increasingly transparent, stacked beneath"；配色只在冷或暖一侧走，绝不用彩虹色阶。他的理由是 "we are wired to notice and note things that glow"，而且 "Things rarely just end abruptly" ([Nelson, Firefly Cartography](https://adventuresinmapping.com/2016/10/17/firefly-cartography/))。NASA 的业务产品 Black Marble Blue/Yellow Composite 把城市灯光画成黄色、云画成蓝色，这套方案最初由美国海军研究实验室设计 ([NASA Earthdata](https://www.earthdata.nasa.gov/es/news/feature-articles/new-black-marble-nighttime-blue-yellow-composite-product-makes-detecting))。夜光底图则是把白天的 Blue Marble 压暗后叠上灯光，而不是纯黑 ([NASA EO](https://science.nasa.gov/earth/earth-observatory/night-lights-2012-the-black-marble-79803/))。电影摄影的惯例与此一致：月光是冷的，实景光源（窗、车灯）接近白色，以与蓝色区分 ([Filmmakers Academy](https://www.filmmakersacademy.com/blog-cinematic-moonlight-guide/))；Deakins 把月光当作 "a sidelight or a backlight but rarely as a front light" ([British Cinematographer](https://britishcinematographer.co.uk/?p=33310))。

**颜色要在感知空间里插值，暗处不存在"暗黄"。** NASA 的 Robert Simmon 写道 "there's no such thing as a dark yellow"，并建议在 "CIE L\*C\*h or Munsell" 这类感知色彩空间里定义色阶 ([NASA Elegant Figures](https://science.nasa.gov/blogs/earth-matters/2013/08/05/subtleties-of-color-part-1-of-6))。Björn Ottosson 设计 OKLab 的目标之一，就是让两色混合 "should result in even transitions"；Photoshop 已把它设为渐变的默认插值方式 ([Ottosson](https://bottosson.github.io/posts/oklab/))。

**物理上的辉光是窄核加极淡的长尾，不是中等半径的雾。** Spencer 等人在 SIGGRAPH 95 把眩光建模为人眼的点扩散函数，用途是 "substantially increase the perceived dynamic range" ([Cornell](https://w1.graphics.cornell.edu/pubs/1995/SSZG95.pdf))。Yoshida 等人指出，游戏引擎常用的高斯核与真实视觉模型 "very different" ([Yoshida 2008](https://www.cl.cam.ac.uk/~rkm38/pdfs/yoshida08bgi.pdf))。星轨摄影的"comet mode"做的是另一件事：让每条轨迹有亮头和渐散的尾 ([StarStaX](https://starstax.net/))。

### 运动要像有质量的物体，安静的时候要真的安静

**真实唱机是电机拖着质量奔向目标转速，不是对称的缓入缓出。** Technics SL-1200MK7 从静止到 33⅓ rpm 只需 **0.7 s**，抖晃 0.025% ([Panasonic 规格书](https://help.na.panasonic.com/wp-content/uploads/2024/11/SL1200MK7_Specifications_US_1.pdf))；皮带唱机要 3–5 s 才稳定 ([HiFi News X2](https://hifinews.com/content/pro-ject-audio-systems-x2-turntable-lab-report))。Apple 在 WWDC23 指出，缓动曲线 "is just a prespecified curve, so there's no way to represent an initial velocity"，而 "Springs are the only type of animation that maintains continuity both for static cases and cases with an initial velocity"；拿不准时就用 bounce 0 的弹簧 ([WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/))。IBM Carbon 把表达性动效留给 "occasional, important moments"，并规定 "The larger the change in distance… the longer the animation takes" ([Carbon](https://carbondesignsystem.com/elements/motion/overview/))。唱臂的升降器用约 300,000 cSt 的高黏度硅油阻尼，抬起快、下降慢，而且不回弹 ([webspareparts](https://www.webspareparts.eu/fr/products/tonearm-cueing-lever-damping-oil-300-000-cst-300k-1-ml))。

**环境动态要留在注意力的边缘，随机性要像盐。** Weiser 与 Brown 写道："A calm technology will move easily from the periphery of our attention, to the center, and back"；他们的 Dangling String 在网络空闲时只是 "a small twitch every few seconds" ([calmtech.com](https://calmtech.com/papers/designing-calm-technology))。Zach Lieberman 用噪声让计算机运动 "more lifelike and less rigid"，但提醒 "It's like salt… too much salt can ruin a dish" ([M+ Magazine](https://magazine.mplus.org.hk/spirit-of-blobs/en))。共振呼吸的生理参照点在 **0.1 Hz（每分钟 6 次）** 附近 ([Lehrer & Gevirtz 2014](https://doi.org/10.3389/fpsyg.2014.00756))；真实星光的闪烁则快得多，信号在 "every 1 to 50 ms" 内变化 10% 到 50% ([arXiv 1804.01251](https://arxiv.org/pdf/1804.01251))。

**大面积旋转是前庭敏感者最明确的触发源。** Val Head 写道："Animations that move an object across a large amount of space are most apt to trigger a negative response" ([A List Apart](https://alistapart.com/article/designing-safer-web-animation-for-motion-sensitivity))。Apple 的 App Store 减少动态标准点名 "spinning, or vortex" 效果，在用户开启偏好时应关闭或替换为 dissolve、highlight fade 或 colour shift ([App Store Connect](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria))。WCAG 2.3.3 明确 "Motion animation does not include changes of color, blurring, or opacity" ([W3C](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html))。

### 字要按设计意图使用，反白字要防细线碎裂

**Cormorant 是为大字号设计的。** 作者 Christian Thalmann 说它是 "a display companion to traditional Garamonds (like EB Garamond)"，还说自己 "probably never make anything optimized for small sizes and bad resolution" ([TypeDrawers](https://typedrawers.com/discussion/comment/25152))。字体设计师 Kosofsky 列出反白字成立的条件："sufficiently open counters, somewhat looser spacing, and thin lines that won't dissolve into noise"；Phinney 指出发光屏幕上反白字应该更细而不是更粗 ([TypeDrawers](https://typedrawers.com/discussion/comment/54288))。Butterick 的规则是全大写 "always add 5–12% extra letterspacing"，大字号小写则通常收紧 ([Practical Typography](https://practicaltypography.com/letterspacing.html))。Material 的字阶在最大的展示字号上用 Light（Headline1 Light 96sp）([Material](https://m2.material.io/develop/android/theming/typography))。

### 交互的手艺在场景里，声音要稀少，纪念物要有电台的血统

**光标不要替换，选取要像气泡。** Eric Bailey 认为替换系统光标对低视力用户 "alone should be a hard stop" ([ericwbailey.website](https://ericwbailey.website/published/dont-use-custom-css-mouse-cursors/))。Bubble cursor 让最近的目标始终可选，"significantly outperforms the point cursor" ([Grossman & Balakrishnan 2005](https://www.dgp.toronto.edu/papers/tgrossman_CHI2005.pdf))；在密集处，Bubble Lens 的局部放大让移动时间**减少 10.2%，错误减少 37.9%** ([Mott & Wobbrock 2014](https://faculty.washington.edu/wobbrock/pubs/chi-12.05.pdf))。GitHub 地球的选中确认是 "one ring that scales up and immediately fades out"，占位 SVG 到 WebGL 的交接是 **600 ms** 的交叉淡化加缩放 ([GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/))。Material 的声音指南说 hero sound "occur infrequently" 且应 "applied in consistent ways"（此条来自搜索摘要）([Material](https://m2.material.io/design/sound/applying-sound-to-ui.html))；Igloo Inc（Awwwards 2024 年度开发者网站）的音效 "implemented to match the movement of the particles" ([Awwwards](https://www.awwwards.com/igloo-inc-case-study.html))。

**电台文化自带两件现成的器物。** 一是 QSL 卡：电台寄给来信听众的收听确认卡，抬头常是 "Dear Radio Friend"，手写日期、时间、频率和信号质量，图案有地图、天线塔、"vibrating lines" 和 "concentric rings"；研究者 Annebella Pollen 称之为 "souvenirs of an aural journey"，同时提醒其中不少是宣传品 ([Pollen, Four Corners](https://fourcornersbooks.co.uk/articles/dear-radio-friend))。二是玻璃刻度盘：收音机刻度从数字变成地名，"a kind of map of the airwaves" ([Inventing Europe](https://www.inventingeurope.eu/story/bringing-the-world-into-your-living-room))；战后东西两边的刻度盘都印着对方的电台，"on radio dials the 'Iron Curtain' was invisible" ([Inventing Europe](https://www.inventingeurope.eu/story/new-europe-new-dials))。Radio Garden 的 Puckey 正是想复刻这块玻璃，却又刻意 "strip away all city names and country names" ([The Outline](https://theoutline.com/post/627/radio-garden-interview))。远距离收听（DX）本来就是夜里的事，因为电离层 D 层在天黑后消失 ([Wikipedia, MW DX](https://en.wikipedia.org/wiki/MW_DX))。

## 对照代码：转速峰值是最大的瑕疵，闪烁和小字次之

下表把当前参数（代码观察）和上述原则逐项对照。速度类数字是作者按代码推算的。

| 维度 | 当前实现（代码观察） | 与原则的差距 |
|---|---|---|
| 首次落针 | 角度走 easeInOutCubic，3.4 s；若目标角小于 1.4 rad 就额外加一整圈，所以转角在 1.4 到 7.68 rad 之间 | 三次缓动峰值是均值的 3 倍：转一整圈峰值约 5.5 rad/s（53 rpm），最大转角时约 **6.8 rad/s（65 rpm）**；从静止起步，丢掉了空转或拨动留下的速度（[WWDC23](https://developer.apple.com/videos/play/wwdc2023/10158/)） |
| 后续落针 | 时长 1.4 + 0.22×转角，最长约 2.8 s；只向前转 | 转角超过约 2.2 rad（约 125°）时峰值就超过 33⅓ rpm（3.49 rad/s），接近整圈时约 6.8 rad/s |
| 减少动态 / Still | Still 默认跟随 `prefers-reduced-motion`；落针时长缩到 0.5 s，**但仍然旋转，首次仍加一整圈** | 峰值约 **46 rad/s（约 440 rpm）**，正是 Apple 点名的 "spinning, or vortex"（[App Store Connect](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria)）；`.now.arriving` 的 6 px 位移也没有在减少动态下关闭 |
| 唱针 | 0–30% 抬出、70–100% 落下，两段都用 easeInOut；旋转贯穿全程，所以落针与唱片减速已经重叠 | 抬与落对称，没有"快抬、慢落、过阻尼"的不对称；触针时只有声音，没有视觉上的接触信号 |
| 悬停减速 | 转速以 `dt*4` 逼近 0，时间常数约 0.25 s | 低于约 0.3 s，读作"刹停"而不是"慢慢停下"（推断，基于 0.7 s 的唱机起转手感） |
| 闪烁 | 亮度乘数 0.82 ± 0.18 的正弦，即 0.64 到 1.0；频率 0.08–0.29 Hz，所有光点都在闪 | 频率已在平静区间；问题是幅度和规律的正弦形状，与 "like salt"（[M+](https://magazine.mplus.org.hk/spirit-of-blobs/en)）相反 |
| 光点颜色 | 核心与光晕同一色相，只靠收尾 pass 在亮度超过 1 时最多 55% 偏白；暗的光点按 RGB 等比压暗；昼夜色在线性 RGB 里混合 | 没有 Nelson 的"白核到琥珀"层次；暗琥珀会发灰发褐（[Simmon](https://science.nasa.gov/blogs/earth-matters/2013/08/05/subtleties-of-color-part-1-of-6)）；晨昏线中点约为 (0.87, 0.80, 0.73)，是偏灰的米色（作者计算） |
| 揭示手法 | 开场模糊 8 px、退场 8 px、城市名 12 px、`arrive` 关键帧 10 px，都是 CSS `filter: blur` 叠在 WebGL 画布上 | 同一手法用了四次；Chrome 团队说 "animating a blur is not really an option as it is very slow"（[Chrome](https://developer.chrome.com/blog/animated-blur/)） |
| 开场节奏 | 文字在 1.1 / 1.5 / 2.2 / 2.8 s 出现，各 1.8 s，结束于 4.6 s；光点在 3.2 s 内亮起，夜侧约 1.84 s 亮完，昼侧从 1.22 s 亮到 3.2 s | 文字时刻和光的事件没有对应；回访仍然从头播放（Apple："especially if they have to experience the animation more than once"，[HIG](https://developer.apple.com/design/human-interface-guidelines/motion)） |
| 等宽小字 | 字号 9.5 / 10 / 10.5 / 11 px，字距 0.12 / 0.14 / 0.16 / 0.18 / 0.22em，多用 300 字重；`--mute` 53% 透明度 | 53% 对比度为 4.9:1（排版笔记作者自算），只是勉强过 AA 的 4.5:1（[W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)）；0.22em 超出 Butterick 5–12% 的上限 |
| 正文衬线 | 电台名和正文用 Cormorant Garamond 400，21–23 px | 已低于设计者设定的使用区间（[Thalmann](https://typedrawers.com/discussion/comment/25152)） |
| 空闲隐藏 | 12 s 后淡出，淡出和唤回都用 1.6 s | 唤回太慢（推断：淡出慢、唤回快是常见约定，笔记没有找到直接来源） |
| 选取 | 14 px 内最近的光点，没有迟滞；拖动时没有 grab 光标 | 两个光点距离相近时，说明文字会来回跳 |
| 焦点环 | 1 px 琥珀色外框，偏移 5 px | 落在琥珀光点上时会看不见；不符合 W3C C40 的双色方案（[W3C C40](https://www.w3.org/WAI/WCAG22/Techniques/css/C40)） |
| 颗粒 | CSS feTurbulence 彩色噪声，不透明度 5%，以 steps(4)/1.4 s 跳动（约每秒 2.9 次） | 颗粒应只有亮度、不带色（推断）；跳动频率落在"紧张"区间（推断） |

有两处笔记里的担心，代码证明是多余的。动效笔记说落针是"抬、转、落"三段串行，其实旋转贯穿全程，唱针在唱片减速的最后 30% 里下落，Disney 式的重叠动作已经有了（代码观察）。排版笔记担心 0.94 的行高会让 "song" 的 g 撞到 "playing" 的 l，但 g 和 l 在同一行，第一行 "Somewhere," 除了逗号没有下伸部，所以 0.94 是安全的（代码观察）。

## 按优先级排列的改动：先把转速和闪烁收回到物理分寸

### P0：始终可见、成本低、偏离原则最远的四项

| 改动 | 具体数值 | 依据 | 工作量 |
|---|---|---|---|
| **减少动态下落针不转盘** | 唱片不旋转：光点淡出约 200 ms，直接设到目标角度，再用 300–400 ms 淡入；唱针只做亮度变化；`.now.arriving` 在减少动态下去掉位移，只保留透明度和模糊 | "spinning, or vortex" 应替换为 dissolve 或 fade（[App Store Connect](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria)）；透明度和模糊不算运动（[WCAG 2.3.3](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html)）；淡入时长为推断 | S |
| **落针改成"电机"速度模型** | 驱动角速度而不是角度。从当前转速出发，以时间常数 0.25–0.4 s 的指数逼近升到巡航速度，巡航速度上限 **3.49 rad/s（33⅓ rpm）**；最后用临界阻尼弹簧落到目标角度，d 取 1.2–1.6 s，k = (2π/d)²，c = 4π/d，t = d 时完成约 98.6%。梯形速度曲线的峰均比约 1.2–1.3，所以首次 7.68 rad / 3.4 s 的峰值从 6.8 降到约 2.8 rad/s，时长基本不变 | 唱机 0.7 s 起转（[Panasonic](https://help.na.panasonic.com/wp-content/uploads/2024/11/SL1200MK7_Specifications_US_1.pdf)）；弹簧继承初速度（[WWDC23](https://developer.apple.com/videos/play/wwdc2023/10158/)）；大面积运动是触发源（[Val Head](https://alistapart.com/article/designing-safer-web-animation-for-motion-sensitivity)）；峰值上限和峰均比是推断 | M |
| **闪烁降到"盐"的用量** | 把 `0.82 ± 0.18 sin` 换成 `1 ± 0.05 × 噪声`，用一维 simplex 或 Perlin 噪声，每个光点的频率随机分布在 0.03–0.3 Hz，中心约 0.1 Hz；只让约 5% 的亮光点有 ±10–12% 的明显起伏；可以再加一层全场"呼吸"，0.08–0.1 Hz，幅度不超过 3% | "like salt"（[Lieberman](https://magazine.mplus.org.hk/spirit-of-blobs/en)）；"a small twitch every few seconds"（[Weiser & Brown](https://calmtech.com/papers/designing-calm-technology)）；0.1 Hz（[Lehrer & Gevirtz](https://doi.org/10.3389/fpsyg.2014.00756)）；具体幅度和 5% 比例是推断 | S |
| **小字的下限** | 所有需要读的等宽文字至少 10.5 px、字重 400、透明度至少 64%（6.7:1）；53%（4.9:1）只留给纯装饰的标签；任何文字不低于 53% | 细线 "won't dissolve into noise"（[Kosofsky](https://typedrawers.com/discussion/comment/54288)）；AA 门槛 4.5:1（[W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)）；阈值为推断 | S |

**为什么转盘排在第一位。** 首轮报告说过，长仪式之所以站得住，是因为它把连接延迟变成了有事可看的等待。这一点没变，变的是"看什么"。（推断）一张占满半屏的盘以 65 rpm 甩过去，看到的是速度，不是质量；一张盘像电机拖着重物那样起转、匀速、再被阻尼稳稳收住，看到的才是"唱片"。真实唱机的数据也站在后者一边：直驱 0.7 s 起转，皮带 3–5 s 才稳。弹簧模型还顺带解决一个连续性问题。现在用户拨动唱片留下的转速（上限 1.5 rad/s），在落针那一刻会突然归零再重新加速（代码观察）；弹簧继承初速度，这个断点就消失了。（品味）首次落针"至少转一圈"的设定可以保留，因为它是仪式感的来源；有了 33⅓ rpm 的上限，一圈多一点在 3.4 s 内绰绰有余。动效笔记建议走"180° 以内的最短路径"，但唱片倒转本身就违背这个隐喻，所以本报告不采纳，只限速。

### P1：把光、针、字、揭示和纪念物各推一级

| 改动 | 具体数值 | 依据 | 工作量 |
|---|---|---|---|
| **唱针改成快抬、慢落、过阻尼** | 抬起 0.35–0.5 s，曲线用 Carbon expressive entrance (0, 0, 0.3, 1)；下落 1.2–1.6 s，用过阻尼弹簧（react-spring slow 280/60，ζ≈1.8；或 Apple bounce −0.2 到 −0.4），不回弹；唱片先落定，唱针在其后约 100–200 ms 触盘；触盘瞬间针尖亮度脉冲 150–250 ms，同时一圈细环从针尖沿音槽扩散后消失；thump 与触盘落在同一帧 | 升降器硅油阻尼，下落慢且不回弹（[webspareparts](https://www.webspareparts.eu/fr/products/tonearm-cueing-lever-damping-oil-300-000-cst-300k-1-ml)；实测一次 6.14 s，属论坛个例，[Naim](https://community.naimaudio.com/t/ittok-arm-lift-damping/25193)）；负 bounce 即 "flattened"（[WWDC23](https://developer.apple.com/videos/play/wwdc2023/10158/)）；[Carbon](https://carbondesignsystem.com/elements/motion/overview/)；落点环（[GitHub](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)）；声画同步（[Igloo Inc](https://www.awwwards.com/igloo-inc-case-study.html)）；100–200 ms 为推断 | M |
| **悬停时"慢慢停下"** | 逼近速率从 `dt*4` 改为约 `dt*1.6`，时间常数约 0.6 s（0.5–0.8 s 区间）；离开后回到空转的 1.43 s 保持不变 | 0.7 s 起转的物理手感（[Panasonic](https://help.na.panasonic.com/wp-content/uploads/2024/11/SL1200MK7_Specifications_US_1.pdf)）；区间为推断 | S |
| **光点改成"白热核心 + 琥珀光晕"** | 着色器里核心颜色偏暖白（例如 mix(琥珀, 暖白, 0.5–0.7)），光晕保留 #ffb46b；光点变暗时色相向橙红偏移（代码里晨昏带已有 (1.0, 0.62, 0.38) 可借用），像冷却的灯丝；日侧光点降低彩度；昼夜色在 OKLCH 里插值，或在晨昏线附近只转色相，避免灰色中点；只给最亮的夜间光点和正在播放的那一点加一圈极淡的幂律长尾，约 1/(r+ε)² 到 1/(r+ε)³；不加星芒、不加色散 | 白核到主题色（[Nelson](https://adventuresinmapping.com/2016/10/17/firefly-cartography/)）；"no such thing as a dark yellow"（[Simmon](https://science.nasa.gov/blogs/earth-matters/2013/08/05/subtleties-of-color-part-1-of-6)）；均匀过渡（[Ottosson](https://bottosson.github.io/posts/oklab/)）；窄核长尾（[Spencer 1995](https://w1.graphics.cornell.edu/pubs/1995/SSZG95.pdf)）；实景光源接近白色（[Filmmakers Academy](https://www.filmmakersacademy.com/blog-cinematic-moonlight-guide/)）；指数和混合比例为推断，Spencer 原文系数未核实 | M |
| **收拢排版系统** | 等宽只留两个字号：10.5 px 和 12 px；全站只用一个字距 0.12em（"Drop the needle" 从 0.22em 收到 0.12em）；21–23 px 的电台名和正文改用 Cormorant Garamond 500，或换成 Thalmann 所说的配套正文字体 EB Garamond；城市名加 `text-wrap: balance`，替代现在逐次减 2 px 的自适应循环；展示字号保持 300 斜体、−0.02em，不加粗 | 大写加 5–12%（[Butterick](https://practicaltypography.com/letterspacing.html)）；反白字可略松（[Herzberg](https://typedrawers.com/discussion/comment/54288)）；配套 EB Garamond（[Thalmann](https://typedrawers.com/discussion/comment/25152)）；balance 适用于 6 行以内的标题（[MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap)）；具体字号为推断 | S |
| **揭示换成"被点亮"** | 模糊只留在开场，半径不超过 6–8 px；城市名改为亮度上升，加一层很淡的 text-shadow 光晕，0.8–1.2 s 内收为清晰静止，不再用 12 px 模糊；如果保留模糊，用着色器或预模糊交叉淡化，不对 DOM 做 `filter: blur` 动画 | 模糊动画很慢（[Chrome](https://developer.chrome.com/blog/animated-blur/)）；模糊揭示已是现成商品（[Framer](https://www.framer.com/marketplace/components/unblur-text-reveal)）；"only feels clear after the animation finishes" 说明组件本身弱（二手博客，[fonts-compare](https://fonts-compare.vercel.app/blog/accessibility-motion-type-legibility)）；"被点亮"是推断 | S–M |
| **开场跟着光走，回访时缩短** | 让文字时刻对应光的事件：约 0.3 s 时 eyebrow 和第一批夜灯一起出现；hero 第一行约 0.9 s；第二行 "a song is playing." 约 1.5 s，夜侧在 1.84 s 亮完；副文约 2.2 s，昼侧开始亮；按钮在 3.0–3.2 s 出现，恰好是最后一盏昼灯亮起的时刻；每行淡入 1.2 s；光点按亮度而不是随机种子的顺序亮起；回访时延迟减半，任意按键或点击可跳过 | Cooper：动效从内容自身的材料里长出来（[Watch the Titles](https://www.watchthetitles.com/?p=522)）；暗适应中光按亮度显现（[Popular Science 谈 Turrell](https://www.popsci.com/science/article/2013-07/james-turrell-psychology/)）；重复动画应可跳过（[Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)）；时刻表本身是品味 | S |
| **选取更稳** | 加迟滞：当前目标保持选中，直到另一个光点比它近约 20–30%；半径随指针速度在约 10–24 px 之间变化，快时大、慢时小；拖动时用 `grab` / `grabbing` 光标；点击时在光点上放一圈扩散环，400–600 ms 消失，不发声 | 气泡光标（[Grossman 2005](https://www.dgp.toronto.edu/papers/tgrossman_CHI2005.pdf)）；DynaSpot 随速度变化的区域光标（[DynaSpot](https://web.media.mit.edu/~labrune/publications/2009.CHI_dynaspot.pdf)）；不替换系统光标（[Bailey](https://ericwbailey.website/published/dont-use-custom-css-mouse-cursors/)）；落点环（[GitHub](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)）；具体数值为推断 | S |
| **空闲唤回要快** | 淡出保持 1.6 s；唤回改为 150–250 ms；空闲时针尖和正在播放的音槽保持可见，作为唯一的锚点 | 淡出下限可参照 GitHub 的 600 ms（[GitHub](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)）；"conceals details for discovery"（[Stripe](https://stripe.com/blog/globe)）；快慢不对称是惯例，没有直接来源 | S |
| **Kept 做成一张 QSL 收听证卡** | 在客户端 canvas 上生成明信片比例的卡片：黑底，画出该台所在角度的一段音槽，高亮它的轨迹弧；用 Cormorant 斜体写城市名，用等宽字写 "Heard 23:40 local · 4 Dec 2026"、电台名；角落用很小的字写 "Dear listener"；"heard from 8,412 km" 这类距离只在用户主动提供位置时才写，否则改写时区（GitHub 也只用时区偏移估计位置）；不画国旗、天线塔、地标；导出 PNG 或用 Web Share 分享 | QSL 的字段和 "souvenirs of an aural journey"（[Pollen](https://fourcornersbooks.co.uk/articles/dear-radio-friend)）；字段惯例（[Wikipedia QSL](https://en.wikipedia.org/wiki/QSL_card)）；时区代替定位（[GitHub](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)）；整个设想是推断 | M |
| **声音跟着画面走** | thump（88→38 Hz、0.24 s）只在触盘那一帧响，改成弹簧模型后要重新对齐；点击和悬停保持无声；音效开关常驻且安静；底噪继续只作为"接触"事件存在，不做成常驻背景声 | hero sound 少而一致（[Material](https://m2.material.io/design/sound/applying-sound-to-ui.html)，摘要）；声画同步（[Igloo Inc](https://www.awwwards.com/igloo-inc-case-study.html)）；常驻怀旧底噪就是"第二滴眼泪"（[Kundera](https://litcharts.com/lit/the-unbearable-lightness-of-being/terms/kitsch)） | S |

**光的改动，是从"画上去的点"变成"在发热的光"。** 现在光点的核心和光晕是同一种琥珀色，只是亮度不同（代码观察）。Nelson 的配方和电影摄影的经验都说，光源本身应接近白色，颜色出现在衰减里。（推断）核心偏暖白、光晕琥珀，读起来像今天的 LED 城市带着一圈"钠灯记忆"。NASA 的资料也确认，高压钠灯"popular until 2014"，此后街灯在转向 LED ([NASA Black Marble 2020](https://disasters.nasa.gov/sites/default/files/2020-12/BlackMarble_2020.pdf))。暗光点向橙红偏移是同一个逻辑的另一面：Simmon 说暗处不存在暗黄，等比压暗的琥珀会变成橄榄褐，而冷却的灯丝是往红走的。幂律长尾只给极少数光点，是为了避开笔记里最担心的"橙色雾"：Spencer 的模型把能量放在极近的核心和极淡的远处，中间几乎没有。

**QSL 卡是这一轮唯一值得新增的"东西"。** 它满足前面那条标准：它不是新隐喻，而是电台文化里本来就有的器物；它的图案母题 "vibrating lines" 和 "concentric rings" 正好就是 strayhum 的轨迹弧和音槽；它给 Kept 一个电台原生的含义，即"一次被证实的远方收听"，而不只是一个书签。（推断）Pollen 提醒过 QSL 卡常带宣传色彩，所以卡上只写地名和时间。主人否决过"靶心环"，所以借 QSL 的信息设计（字段、手写感的时间），不借它的插图。

### P2：高风险的品味赌注和收尾

| 改动 | 具体数值 | 依据 | 工作量 |
|---|---|---|---|
| **边缘"玻璃刻度盘"** | 只在落针转动时出现：针附近 ±15–20° 内的 3–5 个城市名，等宽大写 10.5 px、0.12em，沿唇缘弧线排列，透明度随与针的角距离衰减；唱针触盘后全部消失。可选：唇缘上 24 个时区刻度，只在唱针落定时"锁定"变亮，否则不做 | 刻度盘上的地名（[Inventing Europe](https://www.inventingeurope.eu/story/bringing-the-world-into-your-living-room)）；Puckey 复刻玻璃刻度盘又去掉地名（[Radio World](https://www.radioworld.com/global/radio-garden-turns-earth-into-radio-tuner)；[The Outline](https://theoutline.com/post/627/radio-garden-interview)）；SL-1200 频闪点从功能变成装饰（[Technics](https://www.technics.com/global/sl1200/features/)）；设计本身是推断加品味 | M–L |
| **陆地带一点真实纹理** | 在现在的均匀色块上，叠极淡的海岸线细线（透明度约 20%）或地形明暗；明暗来自单侧掠射，与两道固定反光同向 | NASA 用压暗的真实地表而不是纯黑（[NASA EO](https://science.nasa.gov/earth/earth-observatory/night-lights-2012-the-black-marble-79803/)）；边界压到 "about 20%"（[Nelson](https://adventuresinmapping.com/2016/10/17/firefly-cartography/)）；侧光（[British Cinematographer](https://britishcinematographer.co.uk/?p=33310)） | M |
| **密集区局部放大** | 欧洲和美东这类区域，指针 40 px 内的邻近光点轻轻推开或放大 | Bubble Lens：时间 −10.2%、错误 −37.9%（[Mott & Wobbrock](https://faculty.washington.edu/wobbrock/pubs/chi-12.05.pdf)）；40 px 为推断 | M |
| **颗粒只要亮度** | SVG 噪声加 `feColorMatrix type="saturate" values="0"`；跳动改慢或静止（着色器已经在做抖动，颗粒只剩质感作用） | 颗粒应只有亮度、比光点更细（推断，色光笔记）；1 Hz 以上的群体闪动显得紧张（推断，动效笔记） | S |
| **焦点环改双色** | 外圈 1 px 墨白（#ece6d9 约 90%），偏移 4 px，内侧 1 px 深色 box-shadow 隔开；两色对比至少 9:1 | [W3C C40](https://www.w3.org/WAI/WCAG22/Techniques/css/C40)；[Sara Soueidan](https://www.sarasoueidan.com/blog/focus-indicators/) | S |
| **按钮按下的手感** | "Drop the needle" 圆环按下时缩到 0.96，松开后弹回（bounce 约 0.15），悬停 1.06 保持 | 弹出用弹簧显得 "polished"（[Shopify](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)）；15% bounce "doesn't feel very bouncy yet"（[WWDC23](https://developer.apple.com/videos/play/wwdc2023/10158/)） | S |
| **商业展示字体** | 若预算允许，城市名换成带 fine 或 display 光学字号的高反差衬线：GT Sectra Fine、Canela（一家零售商标价约每款 72 美元）、Ogg、Signifier | [type.today](https://type.today/en/canela)（摘要）；[fontalternatives](https://fontalternatives.com/compare/canela-vs-gt-sectra/)（聚合站摘要）；纯品味 | S（授权另计） |

**边缘刻度盘是这一轮最大的品味赌注。** 支持它的理由是：从北极上空看，经度就是绕盘的角度，唇缘天然就是一圈刻度；老收音机刻度盘和唱片唇缘都是"沿着走的圆形标尺"，两套词汇可以合并而不混用（推断）。反对它的理由同样有来源：Puckey 刻意去掉了所有地名，首轮报告也把"默认显示城市名"列为不该做的事。所以本报告把它限定在落针转动的那两三秒里，只显示针附近的几个名字，像刻度盘指针扫过玻璃；唱针一落，名字就散去，揭晓仍然只属于那一座城市。（品味）如果试做后发现它削弱了揭晓的惊喜，应当毫不犹豫地删掉。

## 已经站在大师一侧的选择，应当原样保留

**唱片本身的画法符合"展示，不加工"。** 没有标签纸，只有深色主轴；两道反光固定在房间里，让转动的音槽从下面滑过；一条唇缘细线（代码观察）。Wojirsch 的 "we choose the picture to show it" 反对的是再加一道反光、动态眩光或镜头光斑 ([Eye](https://eyemagazine.com/feature/article/think-of-your-ears-as-eyes))；Rams 的 "honest" 反对的是伪造重量、木纹和倾斜的桌面视角 ([Vitsoe](https://www.vitsoe.com/us/about/good-design))。主人否决过的唱臂、倾斜盘面、奶油色标签和靶心环，正是在渲染材质和道具。（推断）标签是唱片上最容易变成"戏服"的部分，空着的中心正是原研哉说的容器。

**唱针的形态和慢转的节奏都有硬先例。** 一条直线、沿固定角度径向进出的光线，对应 B&O Beogram 4000 的切线臂：它直线移动、始终与音槽平行，被 MoMA 收藏 ([Beocentral](https://beocentral.com/beogram4000))。动效笔记建议针尖沿圆弧走，本报告不采纳，因为直线臂是有出处的。空转 0.045 rad/s，约 140 s 一圈，是真实唱片转速的 1/78（作者计算）；落定后改按地球自转速率转动（代码观察）。这正是"slow technology"的量级 ([Hallnäs & Redström](https://unpaywall.org/10.1007%2FPL00000019))，不要为了"更像唱片"去加速，也不要加可见的转速抖动，因为真实抖晃只有 0.014–0.025% ([Stereophile](https://stereophile.com/content/technics-sl-1200g-turntable))。

**光照管线和几处细节已经达到首轮设定的标准。** HalfFloat 渲染目标、阈值 1.15、强度 0.32、半径 0.25 的克制 bloom、收尾 pass 的高光滚降和抖动，都已落地（代码观察），避开了"中等半径的橙色雾"。轨迹弧的亮度按 head² 衰减，就是星轨摄影的 comet mode ([StarStaX](https://starstax.net/))。正在播放的音槽是一条琥珀细线加指数衰减的光晕，就是 Nelson 的线光配方。文字曲线 cubic-bezier(0.2, 0.7, 0.1, 1) 与 Material 3 的 emphasized decelerate (0.05, 0.7, 0.1, 1) 几乎一致 ([Flutter](https://api.flutter.dev/flutter/material/Easing/emphasizedDecelerate-constant.html))。冷月光对暖灯光，对应 NASA/NRL 的蓝黄合成和电影摄影的惯例。

**字和声音的大方向是对的。** Cormorant Garamond 300 斜体用在 56–104 px 的城市名上，正是它的设计区间；−0.02em 的展示字距符合 Butterick "often remove" 大字号字距的做法；展示字号用 Light，与 Material 的字阶一致。thump 只在触盘时响，滑行时不响；底噪只从触盘响到音乐到来（代码观察），这把声音从"复古氛围"变成了"接触"的事件，没有落进第二滴眼泪。保留系统光标、14 px 的最近光点选取、贴着光点的说明文字、首帧 SVG 海报，都与 Bailey、Grossman、COBE 和 GitHub 的做法一致。文案 "Somewhere, a song is playing."、"Drop the needle"、"Follow the groove" 是陈述世界、用器物的动词，没有 "retro"、"warm"、"analog" 这类形容词，符合 Eicher 的 "enigmatic, or dry"。

## 证据薄弱、只能靠品味和观察的地方

**几个关键阈值没有任何研究给出。** 第一，闪烁从"活着"变成"紧张"的频率和幅度没有感知研究；±4–10%、0.03–0.3 Hz 是从呼吸生理和星光闪烁两端推出来的。第二，WCAG、Apple 和 Val Head 都没有给出旋转的安全角速度或面积阈值；33⅓ rpm 的上限是"物理上可信"的品味选择，不是安全标准。第三，"模糊揭示显得廉价"没有设计师的一手批评，只有它被大量商品化这一事实。第四，唱针下落时长只有一个论坛实测（6.14 s），没有厂商规格；1.2–1.6 s 是风格化压缩。第五，开场文字该对齐哪个光事件、QSL 卡能否提升留存、边缘刻度盘会不会削弱揭晓，都没有数据，只能做小范围观察测试。

**部分来源只拿到摘要，或者互相冲突。** Spencer 1995 的点扩散函数系数没有读到全文，所以幂律指数没有写成确定数值。Nelson 的 Firefly 没有给出光晕尺寸和不透明度阶梯，Esri 的配方页面返回 403。Robert Simmon 为 Black Marble 调色的具体做法没有找到。Material 的声音指南、Thalmann 的 Behance 介绍、Canela 价格都只来自搜索摘要；Ogg、GT Sectra、Signifier 的网页授权价格没有核实。Fraunces、Newsreader、Literata 是否有 opsz 轴、范围多大，笔记明确说凭记忆。Cormorant 的 Google Fonts 版本是否支持 `smcp`、`onum` 也没有核实，所以本报告没有把"小型大写字母做 eyebrow"列为建议。几处数字互相冲突：SL-1200G 的抖晃，Panasonic 给 0.025%，Stereophile 实测 0.014%，Wikipedia 写 0.01%；Material 3 Expressive 的阻尼比，两个第三方实现分别给 0.8 和 0.73；motion.dev 列出的默认刚度 1 与它自己的 bounce、duration 默认值对不上。没有拿到 Awwwards 评审的原话，所以无法证明评审会因自定义光标或默认开声而扣分。

**有两处取舍纯属品味，且与笔记相左。** 本报告保留了"只向前转"和"首次至少一整圈"，没有采纳动效笔记的"最短路径"；也保留了直线唱针，没有采纳"沿圆弧走"。依据分别是唱片的物理本性和 Beogram 的先例，但都不是研究结论。

## 结论

这一轮调研改变了问题的重心。首轮的问题是"仪式会不会失败"，这一轮发现，仪式成功之后，最损害"艺术品"观感的是那些从来没人当作设计决定的默认值：一条三次缓动曲线，一个 0.18 的正弦幅度，一个 0.25 秒的时间常数，五个各不相同的字距。它们单独看都不起眼，但叠在一起，就是"像用了模板"和"像有人一帧帧调过"的区别。大师们共有的那条原则，展示而不加工，在动效上的对应是：**让每个运动都服从一个物理模型，而不是一条好看的曲线**。

对 strayhum 来说，这意味着下一步最值得投入的，不是新增视觉元素，而是给已有元素建立一致的物理：一个速度状态贯穿空转、拨动、悬停和落针；一个光照模型贯穿光点、轨迹和音槽；一套字号与字距贯穿所有文字。唯一值得新增的是 QSL 卡，因为它是从电台文化里借来的现成器物，不是新发明的装饰。超越 RoamDial 的路径因此很清楚：它的界面在做加法，strayhum 应该在同样的元素上做到更精确。
