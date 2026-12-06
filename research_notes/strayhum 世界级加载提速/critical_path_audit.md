# strayhum.com critical rendering path audit: invisible speedups outside the station-light geometry (December 2026)

Scope and method. This note covers the JavaScript bundle, fonts, HTML/CSS, connection setup, HTTP caching of every asset, compression, Cloudflare zone settings and repeat visits. It leaves out the catalog's shape and the light geometry, which another researcher covers. It only touches stations.json where that file shares bandwidth with the items above. Nothing in `/data/workspace/moxt/strayhum` was changed (`git status` is clean apart from other researchers' notes). All scripts, builds, raw JSONL and traces are in `/tmp/critpath-research/`.

- **Builds.** I copied `web/` (commit 1fc7541, the production build) to `/tmp/critpath-research/repo/web` with `node_modules` symlinked, and built it with Vite 8.4.1 / Rolldown 1.3.4.
  - `dist-plain` is the production build, byte-identical to what https://strayhum.com serves: `index-DP743si1.js`, `index-BWXsmqI4.css`, and the same `index.html` (diffed against a live fetch).
  - `dist-base` is the same build with source maps, used for bundle analysis.
  - `dist-split` uses a vendor code-splitting group. `dist-esnext` uses `build.target: 'esnext'`.
  - `hist/<commit>/o1|o2` holds single and split builds of the last 25 bundle-changing commits, made from `git archive` (read-only).
- **Server.** `scripts/server.cjs` is an HTTP/2 + TLS server that copies production headers.
  - Chrome is sent zstd level 3. That reproduces what Cloudflare sends Chrome: JS 174,081 B locally vs 173,939 B live, HTML 2,506 vs 2,524, CSS 6,532 vs 6,579.
  - Optional mode: brotli-11 for HTML/JS/CSS/land.
  - stations.json is always `private, no-store` + zstd-3, as in production.
  - Chrome trusts the certificate via `--ignore-certificate-errors-spki-list`, so HTTP caching works for repeat visits. That was checked: visit 2 served the JS, CSS, fonts and land from disk cache.
- **Browser.** Playwright 1.65 driving chromium_headless_shell-1248 (Chrome 156) with swiftshader.
  - Viewport 360×640 mobile (`isMobile`, `hasTouch`), with a few 1440×900 desktop checks.
  - CDP throttling profiles: **4g** 12/4 Mbps 60 ms, **russ** 9/3 Mbps 100 ms (Alex Russell's 2026 P75 network), **cn** 2/1 Mbps 350 ms.
  - CPU 4× throughout.
  - Metrics come from an init script: FCP, LCP, CLS, long tasks, the first WebGL draw call (`firstDraw`, i.e. the record replacing the SVG poster), the time `body.ready` is set, and font `loadingdone`. Network timings come from CDP.
  - n = 3 per cell (base n = 6), interleaved. Raw files: `runs-first.jsonl`, `runs-first2.jsonl`, `runs-repeat.jsonl`, `runs-cls.jsonl`.
- **Production checks.** A handful of `curl -I`/`openssl s_client` requests from a Cloudflare IAD vantage point, plus one DoH query.
- **Caveats.**
  - DevTools throttling adds latency per request and does not model DNS/TCP/TLS round trips, as the previous measurement note explains.
  - Swiftshader inflates GPU work. `ready` on 4g/russ swings by ±300 ms between runs, so I only claim differences in network-level metrics (FCP, JS/land/font arrival) and in `firstDraw` when the ranges do not overlap.
- **Labels.** "Measured" means my runs. "Documented" means a cited source. "Inferred" means my reasoning.

## 1. What is in the 640 KB bundle, what can be split or trimmed, and what does it cost to parse, compile and execute?

### Takeaway
About 86 % of the 639 KB entry chunk is three.js (about 551 KB). I measured the floor for `WebGLRenderer` + `Scene` + camera alone at 525 KB, so at most about 15 KB of unused three.js could be shaken out. d3-geo/topojson is 23 KB and app code about 50 KB.

Deferring non-first-frame code (Index/Find/Kept, export, media session) would move only a few KB, so it is not worth doing. `build.target: esnext` saves 50 bytes.

At 4× CPU the bundle costs about 100 ms of off-thread streaming parse plus a 260 ms `v8.evaluateModule` on the main thread, of which about 120 ms is lazy compilation. Most of the main-thread time before the record appears is WebGL and canvas work (shader compile, texture upload, land drawing), not JS size.

The one bundle change that clearly pays is a **vendor chunk for three/d3/topojson**:
- Neutral on first visits; `firstDraw` was 80-100 ms earlier in my runs.
- It turns the post-deploy repeat download from 177 KB into 28 KB, because the vendor hash survived 16 of the last 17 deploys.

### Cited Findings
- **Composition of `index-*.js` (638,810 B minified).** Measured with a source-map attribution script, `scripts/smx.cjs` (the source-map-explorer method; Rolldown's map leaves multi-line GLSL template literals unmapped, so `scripts/unmapped.cjs` attributes those).

| part | bytes (minified) | share |
|---|---|---|
| three.js `three.module.js` + `three.core.js` (mapped) | 381,233 | 59.7 % |
| three.js GLSL shader chunks (unmapped template literals) | ~158,500 | ~24.8 % |
| three/examples postprocessing (UnrealBloomPass 6.1 K, EffectComposer 2.6 K, MaskPass, RenderPass, ShaderPass, Pass, shaders) | 11,600 | 1.8 % |
| d3-geo 19.8 K + d3-array 1.3 K + topojson-client 1.6 K | 22,600 | 3.5 % |
| app: record.js 18.4 K, main.js 18.3 K, player.js 8.5 K, choose 1.3 K, geo 0.9 K, region 0.8 K, find 0.6 K, land 0.3 K, listening 0.3 K | ~49,400 | 7.7 % |
| `virtual:opening` / picks data (UUID array etc.) | ~5,400 | 0.8 % |
| Vite dynamic-import preload helper (for the hls.js chunk) | ~1,700 | 0.3 % |

- **Floor for three.js.** A one-file entry `import { WebGLRenderer, Scene, OrthographicCamera } from 'three'` that renders once builds to **525,122 B** (128.5 KB gzip, 105.7 KB brotli-11). The app's three.js is about 540 KB without the examples. Tree-shaking can therefore remove at most about 15 KB (`/tmp/critpath-research/floor`, `dist-floor`). [measured]
  - This matches the three.js community record: `WebGLRenderer` pulls in the whole ShaderLib, and maintainers have called tree-shaking three.js "currently quite difficult" ([three.js forum, "Tree Shaking Three.js"](https://discourse.threejs.org/t/tree-shaking-three-js/1349); [three.js forum, file size with NPM](https://discourse.threejs.org/t/three-js-file-size-when-importing-via-npm-and-bundling-with-webpack/8904)).
  - `record.js` uses 24 `THREE.*` members (BufferAttribute, Mesh, ShaderMaterial, WebGLRenderer, WebGLRenderTarget, Points, LineSegments, Raycaster, Timer, ...). Rolldown already tree-shakes the namespace import.
- **Build target.** Vite 8's default `build.target` is `'baseline-widely-available'`, which means `chrome111, edge111, firefox114, safari16.4, ios16.4`. The default minifier is Oxc ([Vite build options](https://vite.dev/config/build-options)).
  - Rebuilding with `target: 'esnext'` changed the entry from 638,767 to 638,716 B (−51 B) [measured]. The code already ships as modern ES.
- **modulepreload.** Vite injects a modulepreload polyfill and computes preload lists for chunks automatically ([Vite build options](https://vite.dev/config/build-options)).
  - The split build's HTML gets `<link rel="modulepreload" href="./assets/vendor-….js">` with no config [measured, `dist-split/index.html`]. No extra hint is needed.
- **Parse/compile/execute at 4× CPU.** First visit, 4g, trace `traces/base-v1.json` summarised by `scripts/jscost.py`. [measured]
  - `v8.parseOnBackground` (streaming parse, off the main thread): 101 ms.
  - `v8.evaluateModule` on the main thread: 260 ms. Inside it: `V8.CompileCode` 49 ms, `V8.ParseFunction` 25 ms, `V8.PreParse` 46 ms (about 120 ms of lazy compile), and GC 3 ms.
  - The next main-thread task (the first rAF frame) took 254 ms.
  - Third visit (V8 code cache "hot"): off-thread parse 22 ms, `evaluateModule` 223 ms (`traces/base-v3.json`).
- **Where main-thread time goes in the first 1.2 s at 4×.** CPU profile mapped through the source map (`scripts/prof.cjs`, `scripts/profsum.cjs`, `traces/prof4x.json`). Self time: [measured]
  - three.module.js 467 ms. This is the WebGLRenderer path, so native GL calls such as shader compile and texture upload are billed to it.
  - (program) 264 ms, d3-geo 171 ms (the land-mask canvas draw), GC 70 ms, three.core.js 70 ms, topojson 42 ms.
  - All app modules together: under 40 ms.
- **Code cache rules.** V8 caches compiled code per script on a cold → warm → hot sequence ([V8 blog, Code caching for JavaScript developers](https://v8.dev/blog/code-caching-for-devs)):
  - "changes to any part of the script invalidate the cache for the entire script". The post recommends splitting stable libraries into their own scripts so they "stay cached when business logic changes", while advising against a single large bundle.
  - Scripts put in Cache Storage during a service worker's `install` get a full cache immediately, but a full cache "is discarded if ... the script [is loaded] as an ES module".
- **How often the bundle changes.** 39 commits touched bundle inputs between 2026-12-04 and 2026-12-06, and every push to main deploys (`.github/workflows/production.yml`). Building the last 25 bundle-changing commits (`hist/`) gave: [measured]
  - Single-bundle hash: **21 distinct values** in 25 builds (it changed on every commit that changed source).
  - Vendor chunk with the split config: **2 distinct values**. It changed only at 588b43b → b2c07b4.
  - That vendor change came from tree-shaking: the app started or stopped using a three.js export. The chunk content therefore depends on which three members the app imports.
  - Caveat: older commits were built against today's `node_modules`.
- **Split build sizes.** App chunk 64,929 B (21,337 B br-11; 25,218 B zstd-3). Vendor chunk 573,568 B (117,825 B br-11; 149,427 B zstd-3). [measured]
  - Rolldown documents `codeSplitting.groups` with `test: /node_modules/` as the vendor pattern.
  - It warns that manual splitting "can change the behavior of the application" if side effects run out of order, with `output.strictExecutionOrder` as the remedy ([Rolldown codeSplitting](https://rolldown.rs/reference/OutputOptions.codeSplitting)).
- **First visit, split vs single** (medians, 4× CPU; `runs-first-all.jsonl`). [measured]
  - Bytes: 1,382,925 vs 1,382,289 (+636 B), and one extra request on the same HTTP/2 connection.
  - JS arrival unchanged (4g 308 vs 305 ms; cn 1937 vs 1936).
  - `firstDraw` 4g 558 [550-614] vs 658 [572-692] ms; russ 648 [600-681] vs 751 [692-784]; cn 2202 vs 2280.
  - `ready` differences are within noise.
- **Repeat visit right after a deploy** (old build b2c07b4 → new 1fc7541, same browser profile; `runs-repeat.jsonl`; medians of 3). Non-catalog bytes and timings: [measured]

| variant | bytes (non-catalog) | russ jsEnd | russ firstDraw | cn jsEnd | cn firstDraw | cn ready |
|---|---|---|---|---|---|---|
| single bundle, zstd-3 (production today) | 176,796 | 417 | 740 | 1449 | 1725 | 6510 |
| single bundle, br-11 | 140,408 | 403 | 771 | 1311 | 1591 | 6488 |
| vendor split, zstd-3 | 27,884 | 274 | 583 | 843 | 1062 | 5945 |
| vendor split, br-11 | 23,445 | 268 | 557 | 839 | 1045 | 6070 |
| same build, no deploy (reference) | 2,563 (HTML only) | 157 | 634 | 415 | 875 | 5862 |

### Inferences
- **Do the vendor split.** It is industry-standard long-term caching and invisible to users.
  - Post-deploy repeat visit: −149 KB, which is −0.6 s to JS and −0.66 s to the record's first frame on cn and about −0.15 s on russ (measured). V8 also keeps three.js's code cache across deploys.
  - Given the deploy rate here (several per day), most returning visitors arrive after a deploy.
  - The first-visit `firstDraw` gain of about 0.1 s is consistent across runs, but the mechanism is unverified. A likely cause is two scripts being streamed and compiled in parallel. Treat it as a bonus, not the reason.
  - Risk: low. three.js and d3 are side-effect-free ES modules, and `strictExecutionOrder` exists if needed. Run the existing smoke tests.
  - The vendor hash changes whenever the app starts or stops using a three.js export, which happened once in 17 deploys.
- **Do not code-split Index/Find/Kept, export or media session.** The candidates add up to a few KB of `main.js` (find.js is 0.6 KB; all of main.js is 18 KB), which saves milliseconds.
  - It would also add a fetch on the first Index open, a visible delay on slow links. That breaks the "nothing users see" rule for a negligible gain.
- **Do not chase three.js trimming or a different build target.** The ceiling is about 15 KB and 51 B respectively.
- **The JS-size lever is small next to the WebGL lever.** On a phone the expensive part of "before the record appears" is GL program compile, the land canvas draw and texture upload; that belongs to the other researchers' scope. JS parse/compile is roughly 100 ms off-thread plus about 120 ms of lazy compile on the main thread at 4×.

### Gaps
- No real-phone trace. Swiftshader exaggerates GL costs, and V8 compile on an A24-class phone may differ from a 4×-throttled desktop core.
- The first-visit `firstDraw` gain of the split (n = 3) was not explained by a trace.
- I did not test a service worker (Cache Storage with eager code cache). The V8 blog says module scripts lose the "full" cache benefit, and a SW is a larger behavioural change.

## 2. Fonts: which faces are on the first screen, subsetting, preloading, and whether preload changes what users see

### Takeaway
The first view uses exactly five faces, about 106 KB in all. Header text that is visible at first paint is Cormorant Garamond 400 italic for the wordmark and IBM Plex Mono 400 for the motto, the Index chip and the Drop button. The hero and sub text (CG 300, 300 italic, 400) are at opacity 0 until FCP + 1.1 s.

@fontsource already splits each weight by `unicode-range` (latin / latin-ext / cyrillic / vietnamese), so English UI only fetches the latin files.

**Today every first visit shows the header in a fallback font, which then swaps** to the web font about 0.4-0.55 s after FCP on 4g/russ and about 0.8 s after FCP on cn. The font files arrive just after FCP, and the swap waits for module evaluation on the main thread.

Preloading the two header faces removes that swap on 4g/russ: first paint is already in the final fonts. The cost is FCP 40-60 ms later on 4g/russ and about 140 ms later on cn. That is **a visible change**, a flash removed and first paint slightly later, so the owner must decide. Preloading all five faces is worse: FCP +76/+110/+246 ms, and it brings no gain for the hidden hero text.

### Cited Findings
- **Faces loaded before `ready`** (font `loadingdone` events, every run). [measured]
  - Faces: I400n (Plex Mono 400), C300n, C300i, C400n, C400i (Cormorant).
  - Files: `cormorant-garamond-latin-{300-normal 21,908, 300-italic 22,484, 400-normal 22,876, 400-italic 23,660}`, `ibm-plex-mono-latin-400-normal 14,708` = 105,636 B.
  - CG 500 and Plex 300 load only later, with playing UI or the drawer.
- **Which elements use them** (`web/src/style.css`).
  - `.mark`: italic 400 serif. `.motto`, `.chip`: mono 400. The `.top` header is visible from first paint.
  - `.reveal` elements start at `opacity: 0` with `animation-delay` 1.1 s (hero), 1.5 s (sub) and 2.2 s (button), plus a 1.8 s blur-in.
  - Fallback stacks: `--serif: 'Cormorant Garamond', 'Noto Serif SC', 'Songti SC', serif` and `--mono: 'IBM Plex Mono', ui-monospace, 'SF Mono', monospace`.
- **Font CSS.** 35 `@font-face` rules (12,786 of the CSS's 29,603 raw bytes), all `font-display: swap`. Each has a woff2 source plus a woff fallback, and the woff fallbacks account for 2,568 raw bytes. Fonts are same-origin hashed `/assets/*`, served `public, max-age=31536000, immutable` (live curl). [measured]
- **Font arrival vs FCP, base** (n = 6, medians; `scripts/fonts.py`). [measured]
  - 4g: FCP 376 ms; header fonts arrive at 400 ms.
  - russ: FCP 446; header fonts 534.
  - cn: FCP 1010; header fonts 1768.
  - The `loadingdone` event, i.e. when the swap can be painted, came at about 815-940 ms (4g), 975-995 ms (russ) and 1830-1840 ms (cn). Module evaluation holds the main thread from about JS end to `firstDraw`.
  - So the header shows fallback glyphs for roughly 0.45, 0.55 and 0.8 s.
- **Preload A/B** (`<link rel=preload as=font type=font/woff2 crossorigin>` placed before the module script; medians of 3). [measured]

| variant | 4g FCP | 4g header fonts end | russ FCP | russ header fonts end | cn FCP | cn header fonts end | cn all-5 end |
|---|---|---|---|---|---|---|---|
| base | 376 | 400 (after FCP) | 446 | 534 (after) | 1010 | 1768 (after, +0.76 s) | 1779 |
| preload 2 header faces | 428 | 235 (before FCP) | 484 | 302 (before) | 1152 | 1029 (before) | 1760 |
| preload all 5 faces | 452 | 270 (before) | 556 | 371 (before) | 1256 | 1282 (+31 ms after) | 1322 |
| inline CSS + preload 2 + br-11 ("combo") | 404 | 235 (before) | 436 | 299 (before) | 696 | 1088 (+0.39 s after) | 1348 |

  - The FCP delay comes from preloaded fonts competing with the render-blocking CSS. CSS end moved from 824 to 873 ms (2 faces) and to 985 ms (5 faces) on cn.
  - With all five preloaded, JS also finished later on 4g/russ (+75/+100 ms) and `firstDraw` came later on cn (2280 → 2644 ms).
  - CLS stayed ≈0 either way: 0 on mobile and 0.002 on desktop, from a `::before` element (`runs-cls.jsonl`).
- **Best practice says preload the important fonts, sparingly.** web.dev: "preloading the most important fonts can be very effective" when fonts are in external stylesheets, but preload "should be used prudently", "comes at the cost of taking away browser resources from the loading of other resources", and ignores `unicode-range`.
  - On swap: "The downside of this option is the jarring shift when the font arrives late". Deliver the font early enough to avoid the shift.
  - Also: use only WOFF2; subset (check the licence); `size-adjust` can match fallback metrics to reduce CLS ([web.dev, Best practices for fonts](https://web.dev/articles/font-best-practices)).

### Inferences
- **Header-face preload is the textbook fix for a late swap, but it is not invisible.** Users would no longer see the brief fallback wordmark and motto, and first paint (the poster and header) would come 40-140 ms later.
  - If the owner counts "no flash" as acceptable, pair it with inlined CSS (§3). The combo kept FCP at or below base on all three profiles and removed the swap on 4g/russ, but only halved it on cn.
  - If not, leave fonts alone.
- **Do not preload the hero faces.** The hero is invisible until FCP + 1.1 s, and the base run already delivers those files before then on 4g/russ/cn (cn: 1779 ms vs 2.1 s). Preloading them only slows first paint.
- **Subsetting further is not worth it.** @fontsource's latin subset is already what Google Fonts ships. Cutting it to ASCII would break station names in Latin-1 (Café, São), which are rendered from the catalog.
- **`size-adjust` fallback metrics do not apply.** CLS is already about 0 because the header is fixed-position. Changing the fallback's metrics would change what users see during the swap.
- **Removing the woff fallbacks** from the CSS saves about 2.5 KB raw, a few hundred bytes compressed. It is harmless (every Vite 8 target browser supports woff2) but negligible.

### Gaps
- fontTools was not available, so I did not count glyphs in the latin subset or try a tighter latin-only subset.
- Real-device swap timing depends on main-thread speed. On a phone the swap could land later than my 4× measurements.

## 3. HTML/CSS render path: CSS blocking, inlining, the SVG poster, and the LCP element

### Takeaway
- **HTML.** 7,006 B raw, 2.5 KB zstd. The module script is non-blocking; the 29.6 KB CSS (6.6 KB zstd) is the only render-blocking resource. The SVG poster is inline, so it paints at FCP.
- **Inline CSS.** Inlining the stylesheet saves one request round trip before first paint: FCP −40-70 ms on 4g, about −50-80 ms on russ and −370 ms on cn (measured). The same poster appears earlier, so nothing else changes. It costs about 6 KB of extra HTML on every visit, because HTML is `no-cache`.
- **LCP.** The lab LCP element on mobile and desktop is the footer text `<p id="foot">`. It is filled by `renderStatic()` only when the catalog is ready, so lab LCP ≈ `ready` + 0.25 s: 3.3-3.9 s on 4g/russ and about 8 s on cn. LCP is therefore tied to catalog work, not to fonts or JS.

### Cited Findings
- **Production HTML equals the local build.** `curl https://strayhum.com/` diffed against `dist-plain/index.html` gave no differences, so no Cloudflare beacon or other injection is present. [measured]
  - In the built HTML, Vite places `<script type="module" crossorigin src="./assets/index-….js">` before `<link rel="stylesheet" …>`. Module scripts are deferred.
- **Inline CSS A/B** (whole CSS inlined in `<style>`, font URLs rewritten; medians of 3). [measured]
  - FCP: 4g 376 → 344 (cf) / 300 (br-11); russ 446 → 372 / 412; cn 1010 → 628 / 640.
  - The inlined HTML is 37,044 B raw. The compressed HTML grows by about the CSS's compressed size, about 6 KB.
- **web.dev guidance.** CSS is render-blocking. Inlining critical CSS "removes an extra request" and is "an advanced technique"; "Inlined CSS cannot be cached by the browser for reuse on later page loads". The first round trip carries about 14 KB ([web.dev, Extract critical CSS](https://web.dev/articles/extract-critical-css)).
- **LCP element.** In every run (36 mobile, 3 desktop) the LCP entry was a `<p>` with no class, and it came at `ready` + 220-300 ms. For example: russ base mobile LCP 3896 / ready 3642; desktop LCP 6924 / ready 6650 (`runs-first*.jsonl`, `runs-cls.jsonl`). [measured]
  - `renderStatic()` sets `$('foot').innerHTML` only in `boot()` after the catalog is parsed (`web/src/main.js` lines 145-147 and 931). The hero `<h1>` animates in from opacity 0 and was never reported as LCP.
- **Core Web Vitals thresholds** (p75): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 ([web.dev, Web Vitals](https://web.dev/articles/vitals)). FCP ≤ 1.8 s is good and > 3.0 s is poor ([web.dev, FCP](https://web.dev/articles/fcp)).

### Inferences
- **Inline CSS: invisible and effective on high-RTT links.** FCP −0.37 s on cn and about −0.05-0.07 s elsewhere.
  - The standard approach is a build step that inlines the stylesheet: a Vite plugin or a 10-line post-build script, since Vite core has no option for it. It is not a hack, but web.dev labels it advanced.
  - The trade-off is about 6 KB more on every repeat visit, and the CSS is re-sent after each deploy anyway.
  - A middle path would inline only first-view rules plus the 5 first-view `@font-face` rules. That needs a critical-CSS extractor, and getting it wrong risks an unstyled flash, so it is riskier.
- **Field LCP will look poor on slow links for a reason outside this scope.** Making LCP independent of the catalog would mean painting the footer earlier. That is a visible change (the footer would appear sooner) or a catalog-side change, so it is flagged here, not recommended.
- **The SVG poster is already a best-practice first frame.** It is inline, needs no request, and paints at FCP.

### Gaps
- I did not test a critical-only inline (an extracted subset) or measure its FOUC risk.
- I did not check whether Chrome would consider the hero heading an LCP candidate if its reveal animation were different. That is out of scope (it would be a design change).

## 4. Connection and protocol: HTTP/3, 0-RTT, TLS 1.3, Early Hints, origins, DNS

### Takeaway
- **Already world-class:** one origin for everything (no analytics beacon, fonts self-hosted), TLS 1.3 with X25519, HTTP/2, `alt-svc: h3`, and an HTTPS DNS record advertising `alpn=h3,h2` with ECH. Safari can therefore use HTTP/3 on the very first visit.
- **0-RTT is off** (`Max Early Data: 0`). Turning it on is a one-toggle, documented Cloudflare setting. It saves one round trip on resumed connections (repeat visits within the 18 h ticket lifetime). It is GET-only and low-risk for this static site.
- **Early Hints would give about nothing.** The edge answers HTML in about 20-35 ms of server time, Cloudflare doesn't send a 103 when the headers are ready, and no `Link` headers exist to hint.

### Cited Findings
- **TLS and protocol, live** (`curl -v`, `openssl s_client`, 2026-12-06). [measured]
  - `TLSv1.3 / TLS_AES_256_GCM_SHA384 / X25519`; ALPN h2; `alt-svc: h3=":443"; ma=86400`.
  - Session resumption works (`Reused, TLSv1.3`). The session ticket lifetime hint is 64,800 s (18 h). **`Max Early Data: 0`**, and an early-data attempt reported "Early data was not sent", so 0-RTT is disabled.
- **DNS** (DoH query to cloudflare-dns.com). [measured]
  - `strayhum.com HTTPS 1 . alpn=h3,h2 ipv4hint=104.21.52.170,172.67.201.144 ech=… ipv6hint=…`, TTL 300.
  - A/AAAA records are Cloudflare anycast; NS is Cloudflare.
  - The VM's own resolver returned the HTTPS record stripped to `1 .`. Some resolvers drop SvcParams.
- **Edge timing from IAD** (3 curls): TLS done at 26-64 ms, TTFB 54-82 ms, so the edge spends about 18-37 ms producing the HTML. [measured]
- **Origins on the critical path: 1.** All 11 requests before `ready` go to strayhum.com (`runs-first*.jsonl`). [measured]
  - There is no Cloudflare Web Analytics beacon: production HTML equals the build.
  - Streams contact other origins only after a tap.
- **0-RTT, Cloudflare docs.** "By default, 0-RTT Connection Resumption is not enabled". It is available on all plans and covers GET, HEAD and OPTIONS (not POST).
  - The docs warn that 0-RTT requests "can be replayed" and may be processed before the client IP is validated (QUIC). Enable it under Speed > Settings > Protocol Optimization or with API setting `0rtt` ([Cloudflare 0-RTT](https://developers.cloudflare.com/speed/optimization/protocol/0-rtt-connection-resumption/)).
- **Early Hints, Cloudflare docs.** All plans, HTTP/2 and HTTP/3 only, needs `Link` preload/preconnect headers. "Cloudflare will not send a 103 response if the main response header is already available." The page says nothing about Workers static assets ([Cloudflare Early Hints](https://developers.cloudflare.com/cache/advanced-configuration/early-hints/)).
  - Live `curl -v --http2 https://strayhum.com/`: no 103 and no `Link` header [measured].
  - Safari does not act on preload in 103 responses ([Chrome for Developers, Early Hints](https://developer.chrome.com/docs/web-platform/early-hints), as cited in the earlier web_loading_best_practices note).
- **HTTP/3 discovery.**
  - Safari queries HTTPS records and can use QUIC from the first connection when the record carries `h3` ([APNIC blog, Triggering QUIC (2025)](https://blog.apnic.net/2025/07/15/triggering-quic/)).
  - In that measurement Chrome mostly upgrades via Alt-Svc on later connections, and Blink resolves HTTPS records only with DNS-over-HTTPS ([Mozilla intent-to-ship thread](https://groups.google.com/a/mozilla.org/g/dev-platform/c/oh_Tk0iLT9A); [APNIC, Bootstrapping HTTP/1.1, HTTP/2, and HTTP/3](https://blog.apnic.net/2025/07/02/bootstrapping-http-1-1-http-2-and-http-3/)).
- **Connection count matters to the budget.** Russell's budgets "account for two TLS connections"; four connections cut the 3-s budget to 1.5 MiB. "It pays to adopt H/2 or H/3 and consolidate connections" ([Infrequently Noted, Performance Inequality Gap 2026](https://infrequently.org/2025/11/performance-inequality-gap-2026/)).

### Inferences
- **Turn on 0-RTT.** It is a standard zone setting and invisible.
  - Gain: one RTT off the HTML request of a repeat visit that resumes TLS (TCP+TLS1.3: from 2 RTT to 1 RTT before the request; QUIC: from 1 RTT to 0). That is about −0.1 s at 100 ms RTT and about −0.35 s on a 350 ms cross-border path. [inferred from protocol behaviour; not measurable with DevTools throttling]
  - Risk: replayable GETs. Every endpoint here is an idempotent static GET; the Worker on `/stations.json` only reads `cf.country`. Low.
- **Leave Early Hints off.** With about 20-35 ms of edge think time and inline poster/CSS options available, a 103 has no window to use.
- **Nothing to fix for HTTP/3 or DNS.** It is enabled and discoverable.

### Gaps
- I could not test HTTP/3 directly: the local curl has no HTTP/3, and CDP throttling does not model QUIC.
- No mainland-China vantage point. The earlier china_delivery.md note covers QUIC behaviour on cross-border links.
- I did not test whether the Worker on `/stations.json` sees `Early-Data: 1` once 0-RTT is on.

## 5. HTTP caching of every asset and measured repeat-visit behaviour

### Takeaway
Caching is already at best practice for everything except two items:
1. **`/` has `Cache-Control: no-cache` but no ETag or Last-Modified**, so every repeat visit downloads the full HTML (2.5 KB) where a validator would give a 66 B 304.
2. stations.json is `private, no-store`; that is covered by the catalog researcher.

Hashed `/assets/*` (JS, CSS, fonts, land) is `public, max-age=31536000, immutable` and is served from disk cache with no request.

The real repeat-visit cost is **deploys**: each one changes the single JS bundle hash, so a returning visitor re-downloads about 174 KB. The vendor split (§1) cuts that to about 25 KB.

### Cited Findings
- **Live headers per asset** (curl with Chrome-like `Accept-Encoding: gzip, deflate, br, zstd`, 2026-12-06). [measured]

| URL | Cache-Control | ETag | Encoding / bytes on wire (Chrome) |
|---|---|---|---|
| `/` (index.html) | `no-cache` | **none** (also none with identity) | zstd 2,524 (raw 7,006) |
| `/index.html` | — | — | 307 → `/` |
| `/assets/index-DP743si1.js` | `public, max-age=31536000, immutable` | weak `W/"2195…"` (strong on identity) | zstd 173,939 (br 168,053; raw 638,767) |
| `/assets/index-BWXsmqI4.css` | same | weak | zstd 6,579 (raw 29,603) |
| `/assets/*.woff2` (e.g. CG latin 300) | same | strong | none, 21,908 |
| `/assets/land-50m-B7heijyN.json` | same | weak | zstd 177,578 (br 179,424; raw 545,534) |
| `/icon-192.png` (apple-touch-icon) | `public, max-age=0, must-revalidate` | strong | 9,330 |
| `/stations.json` | `private, no-store` (set by the Worker) | weak | zstd ~913.6 KB (see catalog notes) |

  - All responses: `cf-cache-status: HIT`, `strict-transport-security: max-age=31536000`, `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`.
  - No `Vary: Accept-Encoding` was returned on compressed responses.
  - The favicon is an inline `data:` URI, so there is no `/favicon.ico` request.
- **Repo configuration.**
  - `web/public/_headers`: `/assets/*` → immutable; `/` → `no-cache`; `/stations.json` → `no-cache`. The last rule is overridden by the Worker, because `run_worker_first: ["/stations.json"]` and "Custom headers defined in the `_headers` file are not applied to responses generated by your Worker code."
  - Workers static assets default to `Cache-Control: public, max-age=0, must-revalidate` and an ETag that "is a hash of the static asset file" ([Workers static assets headers](https://developers.cloudflare.com/workers/static-assets/headers/)).
- **Best practice.**
  - Versioned URLs: `max-age=31536000`, optionally `immutable`. Unversioned HTML: `no-cache`, which "must revalidate with the server every time", plus an `ETag` (preferred) or `Last-Modified` ([web.dev, HTTP cache](https://web.dev/articles/http-cache)).
  - RFC 8246: with `immutable`, clients "SHOULD NOT issue a conditional request during the response's freshness lifetime" ([RFC 8246](https://www.rfc-editor.org/rfc/rfc8246.html)).
- **Repeat visit, same build** (second load in the same profile, medians of 3; `runs-repeat.jsonl`). [measured]
  - Production headers: only HTML (2,563 B, full 200) and stations.json go to the network. JS, CSS, 5 fonts and land come from cache.
  - With an HTML ETag ("best"): HTML is a 66 B revalidation. FCP russ 316 → 292 ms and cn 576 → 540 ms, which is within noise because the round trip is the same. Repeat-visit `ready` is unchanged (russ 3070 vs 3068; cn 5862 vs 5709), since the catalog's no-store re-download dominates.
- **Repeat visit after a deploy:** see the table in §1. Production today re-downloads 176.8 KB of non-catalog bytes; with the vendor split it is 27.9 KB.

### Inferences
- **Investigate the missing HTML ETag** (adding one is invisible). It saves about 2.4 KB per repeat visit and no measurable time. The cause is not documented (see Gaps).
  - A standard remedy, if needed, is a short Worker or `_headers`-compatible approach that emits `ETag` for `/`. It should not turn on `run_worker_first` for `/` just for this, because asset requests that skip the Worker are free (next section).
- **The asset caching policy is already correct.** No change is needed for JS, CSS, fonts or land. The apple-touch-icon policy (revalidate) is harmless because it is not fetched on page load.
- **Optional hygiene:** add `Vary: Accept-Encoding`. The browser cache is not at risk (one browser, one Accept-Encoding), so there is no speed gain.

### Gaps
- **Why Workers static assets omit the ETag on `/`** while serving one on every other file is not explained in Cloudflare's docs. A search turned up only the `html_handling` redirect behaviour ([Cloudflare HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling)).
  - I could not reproduce it locally: wrangler is not installed in `web/node_modules`.
  - A `curl -I https://strayhum.com/` after testing `html_handling: "none"` on a preview would settle it.
- I did not measure how often real visitors return, or how long after a deploy.

## 6. Compression: precompressed brotli-11 from Workers vs the edge's on-the-fly zstd/brotli

### Takeaway
On the Free plan, Cloudflare sends Chrome/Firefox **zstd at about level 3**, which for this JS is *larger* than its own brotli (173.9 vs 168.1 KB). Precompressed brotli-11 would cut the non-catalog critical path by 63.6 KB for Chrome (JS −35.7 KB, land −24.9 KB, CSS −1.2 KB, HTML −0.6 KB), and the lazy hls chunk by another 21 KB.

Measured gains on first visits: JS −140 ms, land −320 ms and `firstDraw` −175 ms on cn; JS −30 ms and land −100 ms on russ; about nothing on 4g. Users see nothing different.

The catch is that Workers static assets do not serve precompressed siblings by themselves. A Worker must answer `/assets/*` with `encodeBody: "manual"`, which makes those requests billable Worker invocations instead of free asset requests.

### Cited Findings
- **Local compression of the production files** (Node zlib; brotli lgwin 24; `scripts/sizes.cjs`). [measured]

| file | raw | gzip-9 | br-4 | br-11 | zstd-3 (≈ Cloudflare to Chrome) | zstd-19 |
|---|---|---|---|---|---|---|
| index.html | 7,006 | 2,404 | 2,380 | 1,944 | 2,506 | 2,357 |
| index JS (single) | 638,767 | 166,631 | 167,197 | **138,273** | 174,081 | 146,425 |
| CSS | 29,603 | 6,093 | 6,332 | 5,403 | 6,532 | 5,844 |
| land-50m.json | 545,534 | 168,609 | 180,039 | **152,659** | 178,771 | 163,627 |
| hls.light (lazy) | 361,922 | 113,763 | 114,652 | 95,954 | 116,930 | 100,208 |
| split: app chunk | 64,929 | 23,927 | 24,600 | 21,337 | 25,218 | 22,924 |
| split: vendor chunk | 573,568 | 142,849 | 143,086 | 117,825 | 149,427 | 124,677 |

- **Live sizes match these levels:** zstd 173,939 / br 168,053 for the JS (local zstd-3 174,081 / br-4 167,197); land zstd 177,578 / br 179,424 (§5 table). [measured]
- **Cloudflare documents** that on the Free plan "Content is compressed by default using Zstandard", while Pro/Business default to Brotli.
  - An origin-supplied `content-encoding` is kept if the visitor supports it and no response-altering features are on. Levels are not documented ([Cloudflare content compression](https://developers.cloudflare.com/speed/optimization/content/compression/)).
  - To send precompressed bytes, a Worker must use `encodeBody: "manual"`, otherwise the runtime compresses again ([Workers Response API](https://developers.cloudflare.com/workers/runtime-apis/response/)).
  - "Requests to static assets are free and unlimited", whereas paths in `run_worker_first` count as Worker requests ([Workers static assets billing & limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)).
  - The earlier catalog_delivery.md gives a complete, pitfall-annotated Worker pattern: negotiate on `cf.clientAcceptEncoding`, set Content-Type explicitly, `Vary`, null bodies for HEAD/304, Range fallback.
- **First-visit A/B, br-11 for HTML/JS/CSS/land vs production-like zstd-3** (catalog unchanged; medians of 3). [measured]
  - cn: JS end 1936 → 1794, land end 3859 → 3535, `firstDraw` 2280 → 2105, catalog end 6847 → 6636, `ready` 7740 → 7490.
  - russ: JS 422 → 392, land 999 → 897, `firstDraw` 751 → 687.
  - 4g: within noise.
  - Bytes: 1,382,289 → 1,318,677 (−63.6 KB).
- **Post-deploy repeat:** single bundle 176.8 → 140.4 KB (§1 table).

### Inferences
- **Worth doing for the two big files** (JS and land) if the owner accepts a Worker in front of `/assets/*.js` and `/assets/*.json`. Combined with the catalog's own brotli-11 (catalog notes), this is the largest pure byte win on slow links.
  - With the vendor split, most of the JS saving lands on the vendor chunk: 149.4 → 117.8 KB, fetched once per three.js change.
  - Risks: negotiation bugs (serving br to a gzip-only client), wrong MIME, double compression, and the Worker request quota on the free tier. None of these is visible when done right. Verify with curl after deploy, as the catalog notes describe.
  - A cheaper partial alternative is to move the zone to brotli via a Compression Rule. That gives edge brotli (about q4, 168 KB) instead of zstd-3 (174 KB), about −6 KB, with no Worker. This is inferred from the measured live br vs zstd sizes; Compression Rules cannot set a level (catalog notes).
- **zstd-19 precompressed** (146.4 KB JS) is worse than br-11, so brotli-11 is the right format here.

### Gaps
- Not verified on this zone: whether a Worker's `Content-Encoding: br` passes through unchanged to a Chrome client that also offers zstd on the Free plan (also open in the catalog notes).
- I did not measure the Worker CPU or latency cost per asset request. It should be small: an `env.ASSETS.fetch` of a sibling file.

## 7. Compression dictionaries for repeat visits after a deploy (RFC 9842)

### Takeaway
Shipping each new bundle as a zstd delta against the previous one (`dcz`) would shrink a post-deploy JS download from about 170 KB to **a median of about 0.85 KB** (0.19-7.8 KB over 17 real consecutive deploys). It is standards-based (RFC 9842) and invisible.

It only works in Chromium 130+. Cloudflare supports it only as a **beta passthrough** in which the origin (here a Worker) must store old versions and compute deltas. It is the most powerful but also the most complex item, and a vendor split already captures most of the gain.

### Cited Findings
- **Delta sizes.** zstd level 19 with the previous deploy's bundle as raw-content dictionary, plus the 40-byte dcz header, compared with today's zstd-3 and with br-11 (`scripts/dict.cjs`; decompression verified bit-exact for one pair). [measured]
  - 1fc7541←6a676d7: 984 B (vs 174,081 zstd-3 / 138,273 br-11).
  - 6a676d7←b2c07b4: 4,228 B. b2c07b4←588b43b: 7,767 B; this was also the deploy that changed the vendor chunk.
  - The other 14 pairs: 187-2,212 B.
  - With the vendor split, the app chunk alone is 18-21 KB br-11 per deploy.
- **The standard.** A response with `Use-As-Dictionary: match="…"` becomes a dictionary. The browser later sends `Available-Dictionary` with the hash and `Accept-Encoding: …, dcb, dcz`, and the server answers `Content-Encoding: dcb|dcz` with `Vary: accept-encoding, available-dictionary`.
  - MDN's example is exactly v1 of a library compressing v2.
  - A dictionary is usable only while still fresh, so `no-cache` or `max-age=0` responses cannot be dictionaries. Hashed immutable assets qualify.
  - MDN marks the feature experimental, not Baseline ([MDN, Compression Dictionary Transport](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression_dictionary_transport)).
- **Cloudflare.** Shared dictionaries are "Yes (beta)" on all plans, passthrough mode only. "Cloudflare doesn't generate dictionaries or compute deltas", and the origin must send `Vary: Accept-Encoding, Available-Dictionary`.
  - Supported browsers listed: Chrome 130+, Edge 130+. Workers are not mentioned ([Cloudflare Shared dictionaries](https://developers.cloudflare.com/speed/optimization/content/shared-dictionaries/)).
  - It went into open beta on 2026-04-30 ([Cloudflare changelog](https://developers.cloudflare.com/changelog/post/2026-04-30-shared-dictionaries-passthrough-beta/)).

### Inferences
- **Order of adoption.** The vendor split comes first: simple, all browsers, captures about 85 % of the post-deploy saving. Dictionary transport is an optional later step for Chromium users.
  - Dictionary transport would need: a build step that keeps the last N bundles and emits `.dcz` deltas, a Worker that matches `Available-Dictionary` hashes, and the zone's beta toggle.
  - Its failure modes (no matching dictionary) fall back to normal br/zstd, so it stays invisible.
- Because deploys are frequent, a visitor's stored dictionary is often several versions old. The server would need deltas against several past versions, or would fall back to the full file.

### Gaps
- I did not test Chrome end to end with a dcz-serving local server.
- I found no documentation of shared dictionaries behind Workers static assets.

## 8. Benchmarks: what "world-class" means for this page and where strayhum stands after each change

### Takeaway
- **Today's first visit (Chrome, lab):** FCP 0.38-0.45 s on 4g/russ and 1.0 s on cn, which is "good". CLS is about 0. JS on the wire is 174 KB, far inside Russell's 0.62 MiB JS budget.
- **Over budget:** the critical path is **1,382 KB**, about 10 % over Russell's 3-s JS-heavy budget of 1.2 MiB (1,258 KB). Lab LCP (the footer, painted at catalog-ready) is 3.3-3.9 s on 4g/russ and about 8 s on cn, so it fails the 2.5 s threshold.
- **The catalog is the 914 KB elephant** (other researchers). Within this audit's scope, brotli-11 brings the critical path to about 1,319 KB; adding the catalog's own brotli-11 (−190 KB, catalog notes) brings it to about 1,128 KB, inside budget.
- **Repeat visits after deploys** improve the most, from the vendor split.

### Cited Findings
- **Budgets.**
  - Russell's 2026 reference is a Samsung Galaxy A24 4G on 9 Mbps down, 3 Mbps up, 100 ms RTT. The 3 s budget is 2.0 MiB total / 0.3 MiB JS for JS-light pages and 1.2 MiB / 0.62 MiB for JS-heavy pages. The 5 s budget is 3.7 / 0.57 and 2.3 / 1.15. Budgets assume two TLS connections ([Infrequently Noted 2026](https://infrequently.org/2025/11/performance-inequality-gap-2026/)).
  - CWV: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75 ([web.dev Vitals](https://web.dev/articles/vitals)); FCP ≤ 1.8 s ([web.dev FCP](https://web.dev/articles/fcp)).
- **strayhum first visit, measured** (russ profile, 4× CPU, medians).
  - FCP 446 ms, record first frame (`firstDraw`) 751 ms, `ready` about 3.2 s, LCP about 3.5 s, CLS 0.
  - Bytes before `ready`: 1,382,266, of which stations.json is 913,854 (zstd-3) and everything else 468 KB.
  - The 11 requests: HTML 2.6 K, JS 174 K, CSS 6.6 K, fonts 105.6 K, land 178.9 K, catalog 913.9 K.
- **Per-change standing.** Measured where marked; others modelled from measured bytes.

| change (all invisible unless noted) | critical-path bytes (Chrome) | first-visit effect | repeat-visit effect | source / basis |
|---|---|---|---|---|
| today | 1,382 KB (≈1.32 MiB, 110 % of 1.2 MiB) | FCP 0.45 s russ / 1.0 s cn | same build: HTML 2.5 KB + catalog; after deploy: +174 KB JS | measured |
| vendor split | +0.6 KB | `firstDraw` −0.08-0.10 s (n = 3, mechanism unverified) | after deploy 177 → 28 KB; cn JS −0.6 s, first frame −0.66 s; russ −0.15 s | measured |
| brotli-11 for JS/CSS/HTML/land (Worker) | −63.6 KB → 1,319 KB | cn JS −0.14 s, land −0.32 s, first frame −0.18 s; russ JS −0.03 s, land −0.10 s | after deploy 177 → 140 KB (single) or 25 → 21 KB (split app) | measured |
| inline CSS | +~6 KB HTML, −6.6 KB CSS request | FCP −0.04-0.07 s (4g), −0.05-0.08 s (russ), −0.37 s (cn) | +~6 KB per visit (HTML is no-cache) | measured |
| 0-RTT on | 0 | none (needs resumption) | −1 RTT on HTML request (≈ −0.1 s russ, −0.35 s cn) | documented + inferred |
| HTML ETag | 0 | none | 2.5 KB → 66 B, ~0 ms | measured |
| dictionary transport (dcz) | 0 | none | after deploy JS ~170 KB → ~0.2-7.8 KB (Chromium only) | measured sizes, not in-browser |
| header-font preload (**visible**: removes the fallback swap) | 0 | FCP +0.04-0.06 s (4g/russ), +0.14 s (cn); header painted in final font on 4g/russ | n/a (fonts cached) | measured |
| + catalog br-11 (other researcher) | −190 KB → ~1,128 KB (within 1.2 MiB) | see catalog notes | — | catalog_delivery.md |
| rejected: split Index/Find, `target: esnext`, three.js trimming, Early Hints, all-5 font preload | ≤ −15 KB | ≈0 or negative (all-5 preload: FCP +0.08-0.25 s) | — | measured / documented |

### Inferences
- **Ranked invisible speedups (outside the catalog and light geometry):**
  1. Vendor chunk split: tiny config change, all browsers, big post-deploy repeat win.
  2. Precompressed brotli-11 for the JS and land via a Worker: biggest first-visit byte win in scope.
  3. Inline the stylesheet: −0.37 s FCP on high-RTT links.
  4. Turn on 0-RTT: zone toggle, repeat visits.
  5. HTML ETag: hygiene.
  6. Dictionary transport: optional, advanced, Chromium-only.
- **Owner decision, not invisible:** preload the two header faces, which removes the brief fallback-font flash of the wordmark/motto at a cost of 40-140 ms later first paint.
- **"World-class" verdict.** Protocol, origin count, caching policy, JS weight relative to budget, CLS and FCP are already at or near best practice. What keeps the page short of world-class are bytes and main-thread work, and those belong mostly to the catalog and WebGL/land work covered by the other researchers. Lab LCP is set by when the footer is painted, which depends on the catalog.

### Gaps
- All numbers are lab numbers (desktop CPU throttled 4×, swiftshader, DevTools throttling, IAD vantage point). There is no field (RUM/CrUX) data for strayhum.com yet; the earlier report lists RUM as not done.
- I did not run a Lighthouse score. Lighthouse's own throttling model differs from the profiles here.
