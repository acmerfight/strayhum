# Station lights and land on screen faster, with nothing seen or heard changing: measured prototypes (2026-12-06)

Method in one paragraph. All work is under `/tmp/stars-research/`, and the repository was not touched. `base/` is a fresh copy of `web/`, `worker/` and `scripts/` from the repo at commit 1fc7541. Each prototype is a patch module in `patches/`, applied by `tools/mkvariant.cjs` on top of one shared instrumentation patch and built with Vite into `sites/<name>/`. `tools/server.cjs` serves the builds over HTTP/2 + TLS on :5310 and emulates the Worker: `X-Strayhum-Region`, `private, no-store` on catalog files, `immutable` on `/assets/`. Mode `cf` uses brotli q2 for the catalog (940,482 B, close to production's 914–937 KB) and q4 for everything else. Mode `b11` uses brotli q11 for everything, i.e. precompressed. The browser is Chromium headless shell 1248 with `--use-angle=swiftshader`, at 360x640, DPR 1, mobile and touch, with the cache disabled. Throttling uses CDP `Network.emulateNetworkConditions` (4g = 12 Mbps / 60 ms RTT, cn = 2 Mbps / 350 ms RTT) and `Emulation.setCPUThrottlingRate`. No taps. `tools/run.cjs` records stage marks. `starsFirstDrawn` is taken around the first `drawArrays(POINTS, n>1000)`. It also records long tasks, `bufferData` bytes, `linkProgram` calls and frame times. Medians are of 3 runs per variant per profile; the baseline has 12 runs. All raw data is in `/tmp/stars-research/data2/*.jsonl`, and `data2/all-table.md` is the merged table. Pixel equivalence is checked by `tools/equiv.cjs` + `tools/cmp.cjs`. Each build gets the same seeded `Math.random`, reseeded again at the top of `setStations`, plus a frozen `Date`, a fixed sun, rotation and `uTime`, and the finish-pass time fixed at 10, so the dither is identical. The animation loop is stopped and the frame is rendered through the full composer (bloom included) at fixed `uOpen` values of 1, 0.5 and 0.25, which stand in for mid-reveal frames. The full drawing buffer is then read back. Extra cases cover embers (`EMBER=1`), the Night-only mask (`NIGHT=1`) and desktop at 1280x720 DPR 2. Reference noise: rotating the record by 1e-7 rad (≈3e-5 px) changes 4 pixels by 1/255.

## Key question 1: Where the time to stars goes today, per profile

### Takeaway
On 4G with 4x CPU the lights first appear at about 2.94 s. Only about 1.4 s of that is network. The catalog bytes are on the device by 1.40 s, but JavaScript gets them only at 2.06 s, because the main thread is busy with the ~0.5 s land draw and swiftshader's GPU stall from the land blur. After that, one 0.65 s catalog task runs (setStations alone is 469 ms) and then a 235 ms first frame with stars. On the China-like profile the catalog download dominates (bytes at 7.08 s, stars at 7.85 s). This local baseline matches two production loads (3.14 s and 2.99 s at 4G/4x).

### Cited Findings
- Baseline `base-i:cf` medians over 12 runs per profile (ms from navigation). Columns: catalog request start / catalog last byte on network / catalog bytes in JS / decode+JSON.parse / listeningCatalog / setStations / applyNightMask / ready / stars frame duration / stars first drawn / land texture assigned. — [merged table](/tmp/stars-research/data2/all-table.md), [raw](/tmp/stars-research/data2/all.jsonl)
  - none/1x: 112 / 258 / 434 / 19 / 23 / 109 / 3 / 588 / 79 / **668** / 386
  - 4g/4x: 587 / 1395 / 2055 / 81 / 108 / 469 / 15 / 2712 / 235 / **2941** / 1425
  - 4g/6x: 677 / 1483 / 2728 / 120 / 162 / 725 / 23 / 3786 / 335 / **4119** / 1969
  - cn/4x: 2106 / 6906 / 7083 / 73 / 98 / 417 / 14 / 7667 / 197 / **7853** / 4408
- Sum of long tasks before stars: 538 ms (none/1x), 2077 ms (4g/4x), 3226 ms (4g/6x), 1895 ms (cn/4x). Largest single long task before ready: 155 / 676 / 1022 / 598 ms. — [all-table.md](/tmp/stars-research/data2/all-table.md)
- The catalog request starts only after the 170 KB module has downloaded and run. The JS bundle's last byte arrives at 359 ms on 4G and 1883 ms on cn, and the catalog request follows at 587 ms and 2106 ms. — [all.jsonl](/tmp/stars-research/data2/all.jsonl)
- The land path takes 0.46 s (fetch) → 0.92 s (parsed) → 1.43 s (drawn) on 4G/4x: one ~490–520 ms main-thread task for topojson `feature()`, d3-geo path and canvas fill. In swiftshader the first frames after the land upload stall for 300–600 ms. With a diagnostic no-blur build (it changes the look and is used only to locate the cost) that stall drops to 60–100 ms. So the stall is the 2048x1024 `blur(1.2px)` raster in the software GPU process. The stall and the land task together explain most of the 0.66 s between "catalog on network" and "catalog in JS". — [frame-interval runs, base vs noblur](/tmp/stars-research/patches/noblur.cjs)
- At the first stars frame the GPU receives 21.25 MB of `bufferData` (trails: 15,344 x 28 vertices x 12 floats) and links 2 programs. 17 programs exist in total. — [all.jsonl gl fields](/tmp/stars-research/data2/all.jsonl)
- Production (https://strayhum.com, 2 loads, 4G/4x, same harness): stars first drawn at 3138 and 2985 ms, a ~494 ms land task, a 681–695 ms catalog task, a 211–255 ms stars frame and 21,247,788 B of buffers. The catalog came as zstd, 914,649 B. — [prod.jsonl](/tmp/stars-research/data2/prod.jsonl)
- Swiftshader exposes `EXT_color_buffer_float` (so bloom is on) but not `KHR_parallel_shader_compile`. That means today's `compileAsync` call in `setStations` never runs in this test browser. — [tools/ext.cjs output]
- CDP CPU throttling slows the page's main thread only. The same 3e7-iteration loop took 334 ms on the main thread at 4x but 86 ms in a dedicated worker at both 1x and 4x. Any worker-side work is therefore 4–6x too cheap in these measurements. — [tools/wthrottle.cjs](/tmp/stars-research/tools/wthrottle.cjs)

### Inferences
- On a 4G phone the critical path is CPU, not bytes. Of the ~2.9 s, roughly 1.0 s is catalog processing plus the stars frame, and up to 0.66 s is waiting behind land work. Shrinking the catalog bytes alone barely moves 4G/4x (see brotli-11 below). On cn, bytes dominate: ~4.8 s of catalog download that starts 2.1 s late.
- The 0.3–0.6 s GPU blur stall is a swiftshader artifact. On a phone GPU a 1.2 px blur of 2 Mpx is negligible. Real phones should therefore show a smaller "land contention" gap than measured here, while the ~0.5 s land main-thread task (JS geometry + canvas calls) is real CPU work.
- `uOpen` advances by `min(dt, 0.05)/3.2` per frame (record.js `update`). With swiftshader's slow, long-task-heavy frames, `uOpen` is only ~0.10 when the stars first appear on 4G/4x, and 1.0 on cn. None of the prototypes touches this logic. Shorter long tasks make the reveal follow wall-clock time more closely, as designed.

### Gaps
- No real-phone traces. GPU costs here (buffer upload, blur, shader link) are swiftshader costs and are not phone behaviour. The main-thread JS costs are the dependable part.
- Run-to-run spread is about ±150–250 ms on 4G/4x (baseline medians across the four batches: 2911, 2917, 2923, 3163 ms), so differences under ~150 ms are not significant.

## Key question 2: Each candidate: gain, main-thread time and bytes removed, pixel equivalence, complexity, risk

### Takeaway
Seven changes are bit-identical in every frame checked and are standard practice:
1. Instanced trails with exact JS-computed positions (`leantexlazy`).
2. Direct indexed writes (`fast`).
3. Correctly targeted shader precompile (`compile`).
4. The land geometry worker with the raster kept on the main thread (`landpath2`).
5. Brotli-11 precompression.
6. Catalog preload (`precat`).
7. The light-only file drawn first (`lights`). It is visually identical but adds a functional window where lights cannot be tapped.

The biggest invisible single win on 4G is instancing: setStations goes from 469 to 135 ms at 4x, buffers from 21.25 to 1.12 MB, and stars arrive 0.24–0.69 s sooner. On cn the biggest are brotli-11 (about −0.9 s) and the light file (about −4.9 s). Three options change pixels and are reported separately: the land bake (changes iOS and Firefox), the CPU-raster land worker, and shader-side trail trigonometry. One existing bug: today's unconditional-on-phones `compileAsync` compiles 8 wrong program variants and does not prevent the link in the stars frame.

### Cited Findings
Pixel checks compare each variant to `base-i` (instrumented baseline) and give max channel diff / differing pixels. Phone is 230,400 px; desktop is 3,686,400 px. Times are medians in ms. The file for each patch is given.

- **P1 `fast`: direct indexed writes, per-station values hoisted, same layout and draw order** ([patches/fastbuild.cjs](/tmp/stars-research/patches/fastbuild.cjs)). setStations 469 → 273 ms at 4G/4x, 725 → 402 at 4G/6x, 109 → 70 at 1x. Stars 2941 → 3046 (4G/4x, within noise), 4119 → 3870 (4G/6x), 7853 → 7843 (cn). Bytes unchanged (21.25 MB). Pixels: 0 / 0 at phone uOpen 1, 0.5 and 0.25, with embers, and on desktop at 1 and 0.5. Complexity: about 30 lines, no layout change. Risk: none found. — [all-table.md](/tmp/stars-research/data2/all-table.md)
- **P2 `leantexlazy`: instanced trails** ([patches/leantex.cjs](/tmp/stars-research/patches/leantex.cjs), `LAZY=1`).
  - Structure: `THREE.LineSegments(InstancedBufferGeometry)` with a 28-vertex template. Per-station instance attributes are latlon, seed, mask, weight, nativeRatio and ember. The 15 distinct trail points per station are computed in JS with exactly the current double-precision expression, stored once in an RG32F `DataTexture` (2048x113 = 1.85 MB), and fetched with `texelFetch(gl_InstanceID*15 + k+e)`. The 7 extension points are computed lazily, the first time a station gets an ember; until then they are clipped, as today.
  - Same random draw order (seed, then nativeRatio per station).
  - `setMask`, `writeEmber` and `reweigh` become one write per station. The bounding sphere is pinned at z = 0.005 so the transparent sort order matches today's.
  - Timing: setStations 469 → 135 ms (4G/4x), 725 → 211 (4G/6x). Stars frame 235 → 86 ms. Long tasks before ready 2030 → 1612 ms. Stars 2941 → 2702 (4G/4x), 4119 → 3429 (4G/6x), 7853 → 7549 (cn), 668 → 665 (1x).
  - Bytes: GPU buffers 21.25 → 1.12 MB, plus the 1.85 MB trail texture. Transient JS allocation drops by about 20 MB.
  - Pixels: 0 / 0 at all of phone uOpen 1, 0.5 and 0.25, embers (one listening + three frozen embers), Night-only mask, and desktop at 1, 0.5 and 0.25. This confirms that three.js r187 draws instanced `LineSegments` correctly: `renderBufferDirect` issues instanced `GL_LINES`, and `gl_InstanceID` and `texelFetch` work in the WebGL2 ShaderMaterial.
  - Complexity: about 120 lines in record.js. Risk: needs WebGL2 (three r187 already requires it) and float textures sampled with NEAREST (WebGL2 core). Small-instance performance on mobile GPUs is unmeasured.
  - — [all-table.md](/tmp/stars-research/data2/all-table.md); [three.js WebGLRenderer docs](https://threejs.org/docs/pages/WebGLRenderer.html)
- **P2' `lean`: instanced trails with positions computed by shader `cos`/`sin`** ([patches/lean.cjs](/tmp/stars-research/patches/lean.cjs)). It would need no texture (about 0.3 MB in total), but it **changes perception**. Max 129/255 at phone uOpen 1, on 1,469 px; desktop max 102 on 50,324 px. Line pixels flip because float32 GPU trigonometry moves endpoints by sub-pixel amounts. That is far above the 1e-7 rad reference (4 px at 1/255), so it is not recommended. — [px comparisons](/tmp/stars-research/px/)
- **C1 `compile`: light materials created with the Record, programs compiled at once into the composer's render target** ([patches/compile.cjs](/tmp/stars-research/patches/compile.cjs)).
  - **Existing bug found.** three.js r187 puts `outputColorSpace` in the program parameters: sRGB when the current render target is null, linear for a render target (three.module.js ~line 7295). Today's `compileAsync(this.scene, this.camera)` runs outside `composer.render()`, so the target is null. A build that makes this call unconditionally (`caall`), as Chrome Android and Safari do since they expose `KHR_parallel_shader_compile`, ended with 25 programs instead of 17. Eight wasted compiles covered every material in the scene, and the two light programs were still linked again inside the stars frame. Setting the render target to `composer.readBuffer` around the call (`cafix`) gives 17 programs and no link in the stars frame.
  - With precompilation at construction (`ltc`), the light programs link at about 110 ms (during startup) instead of inside the stars frame. Stars frame 86 → 75 ms on swiftshader. End-to-end, within noise in this browser, because swiftshader has no parallel-compile extension and links synchronously anyway.
  - Bytes: 0. Pixels: 0 / 0 (phone, as part of every combo below). Complexity: about 40 lines. Risk: low. Uniform objects now exist before stations; all existing `if (this.lightUniforms)` users stay correct.
  - — [caall/cafix runs](/tmp/stars-research/patches/caall.cjs); `node_modules/three/build/three.module.js` lines 17223–17400 (`compile`, `compileAsync`), 7295 (`outputColorSpace` parameter)
- **L3 `landpath2`: land geometry in a worker, raster on the main thread** ([patches/landpath2.cjs](/tmp/stars-research/patches/landpath2.cjs)). The main thread fetches `land-50m.json` at the same moment as today and transfers the bytes to a module worker. The worker parses them and runs the same `feature()` + d3-geo path into a recorder, producing moveTo/lineTo/closePath with the same double coordinates as transferable arrays. The main thread replays them onto the same canvas with the same fill and blur.
  - Masks, compared byte for byte with each engine's current main-thread output: Chromium 0 px, Firefox 0 px, WebKit 0 px different (`tools/maskcmp.cjs`). Frames: 0 / 0.
  - Main thread: the land task falls from ~490–520 ms to the ~240–290 ms canvas replay (4G/4x), and long tasks before ready fall 2030 → 1782 ms. Land texture 1425 → 1227 ms (4G/4x) and 4408 → 4221 (cn), but the worker work (~90 ms unthrottled) would cost about 4x on a phone, so land arrival ≈ today's. Stars alone: within noise (3050 vs 2941).
  - Bytes: +9 KB br (worker chunk; d3-geo and topojson are still in the main bundle for the fallback).
  - Complexity: about 60 lines. Risk: low (falls back to today's code without Worker).
  - — [all-table.md](/tmp/stars-research/data2/all-table.md)
  - The first version (`landpath`: the worker fetched land itself) delayed land by about 0.6 s, because the worker module loaded late. Rejected.
- **L1 `landworker`: OffscreenCanvas 2D in a worker, same code, R8 `DataTexture`** ([patches/landworker.cjs](/tmp/stars-research/patches/landworker.cjs)).
  - The GPU-accelerated worker canvas gives masks identical to the main thread in Chromium, Firefox and WebKit (0 px). But in swiftshader its readback (`getImageData`) or `createImageBitmap` takes 1.1–1.4 s and stalls the main thread's WebGL (a 963–1478 ms task). Land then arrived at 2.9 s (4G/4x) and up to 6–12 s in combinations.
  - The CPU-raster version (`willReadFrequently`, `landworkersoft`) is fast but **changes perception** in Chrome: the mask differs by max 26/255 on 190,301 px; the frame by max 2/255 on 1,641 px.
  - Verdict: exact in principle, but its cost cannot be measured in swiftshader. Needs a real-device trace before use.
  - — [maskcmp results](/tmp/stars-research/tools/maskcmp.cjs)
- **L2 `landbake`: prebaked mask (Chrome's own canvas pixels, lossless WebP 147,258 B, hashed asset) via `createImageBitmap(..., {imageOrientation:'flipY', premultiplyAlpha:'none', colorSpaceConversion:'none'})`** ([patches/landbake.cjs](/tmp/stars-research/patches/landbake.cjs)).
  - Chrome frame: 0 px. Land 1425 → 930 ms (4G/4x), 4408 → 3604 (cn). The whole land task leaves the main thread (long tasks before ready 2030 → 1514). Stars 2941 → 2622. Bytes: land 180 KB (br4) → 147 KB, and the bundle −8 KB br (no d3-geo/topojson).
  - **Changes perception outside Chromium.** Firefox's own blur differs from Chrome's: mask max 23/255 on 143,004 px; frame max 2/255 on 1,118 px (phone) and 25,233 px (desktop). WebKit's current mask is unblurred: Playwright WebKit applies no blur even though `typeof ctx.filter === 'string'`. Shipping Chrome's bake there changes the frame by max 14/255 on 3,264 px (phone) and max 17/255 on 71,759 px (desktop).
  - A per-engine bake cannot be exactly verified for real iOS (CoreGraphics anti-aliasing), and feature detection by property is unreliable.
  - Other sizes: PNG 213,394 B (palette, lossless); raw R8 br11 165,775 B; WebKit-style unblurred WebP 65,212 B.
  - — [land/](/tmp/stars-research/land/); [tools/bake.cjs](/tmp/stars-research/tools/bake.cjs); [caniuse: canvas filter](https://caniuse.com/mdn-api_canvasrenderingcontext2d_filter)
- **N1 brotli-11 precompression (server mode `b11`)**.
  - Bytes: catalog 940,482 → 724,188 B (−216 KB; production zstd is 914,649 B, so −190 KB). JS 167,351 → 138,509 B. Land 180,039 → 152,659 B.
  - Alone, `base-i:b11`: stars 3196 vs 2941 (4G/4x, noise: not byte-bound), 6966 vs 7853 (cn, **−0.89 s**), 4156 vs 4119 (4G/6x).
  - Pixels: n/a (bytes identical after decoding).
  - Complexity: a build step plus Worker `encodeBody: 'manual'` and `cf.clientAcceptEncoding` negotiation. Behaviour on the Free plan (zstd default) is still to be verified, per catalog_delivery.md.
  - — [all-table.md](/tmp/stars-research/data2/all-table.md); [catalog_delivery.md](/data/workspace/moxt/strayhum/research_notes/strayhum%20星光加载极致优化/catalog_delivery.md); [Workers Response API](https://developers.cloudflare.com/workers/runtime-apis/response/)
- **F1 `precat`: `<link rel="preload" href="./stations.json" as="fetch" crossorigin>`** ([patches/precat.cjs](/tmp/stars-research/patches/precat.cjs)).
  - The catalog request starts at ~100 ms instead of 587 (4G) or 2106 ms (cn). The preload is consumed: exactly 1 `stations.json` request per load in all 3 x 4 runs, despite `private, no-store`.
  - Alone: stars 3253 (4G/4x, noise), 7569 (cn, −0.28 s), 4012 (4G/6x).
  - Side effect: it competes with land for bandwidth and moves the catalog task ahead of the land work, so land arrives **later**: 1425 → 2209 ms (4G/4x), 4408 → 5326 (cn). Landing later in the reveal is a timing change for the land; see the combinations.
  - F2 `preland` (a build plugin that also preloads the hashed land asset) recovers land on cn (3.74 s in combo10) but not on 4G.
- **N2 `lights`: a light-only file (`{n, lat[], lon[], cn}`, lat/lon x1000 integers in catalog row order) preloaded and drawn first; the full catalog is adopted onto the same geometry without a rebuild** ([patches/lights.cjs](/tmp/stars-research/patches/lights.cjs)).
  - Every catalog lat/lon has at most 3 decimals (0 of 30,688 values inexact), so the positions are exactly the same doubles: 0 px position error.
  - Size: 207,487 B raw, 43,286 B br2, 42,847 B br4, 36,532 B br11.
  - Stars: 1239 ms (4G/4x, −1.70 s), 2907 (cn, −4.95 s), 1720 (4G/6x), 381 (1x). Pixels: 0 / 0.
  - Functional (`tools/func.cjs`, cn/4x, `combo11` vs base): after the catalog arrives, Find "Paris" gives "49 of 135 stations" in both; a shared `#kept=` link merges the same 2 ids with the same hint; tapping light 200 starts the same station (`94b13f16-…`). During the window (lights at 3.8 s, catalog ready at 6.7 s on cn/4x; about 1.46 → 1.97 s on 4G/4x) a tap on a light does nothing, and Find shows only what it shows before the catalog today.
  - Requires the Worker to add `X-Strayhum-Region` to the lights path (or the lights wait for the catalog headers, as the prototype does when the header is absent). The lights also `await record.settled()`, like the catalog.
  - — [func output in this note]; [all-table.md](/tmp/stars-research/data2/all-table.md)
- **W1 `worker`: catalog fetch, decode, parse and listeningCatalog in a Web Worker, lat/lon posted as transferables, directory structured-cloned** ([patches/worker.cjs](/tmp/stars-research/patches/worker.cjs)).
  - On top of P2: stars 2702 → 2520 (4G/4x), 7549 → 7398 (cn). But the worker runs unthrottled here, so its ~200 ms (at 4x) of parsing is under-counted, and the structured clone of 15k station objects still deserialises on the main thread.
  - Pixels: 0 / 0. Verdict: **not worth it after P2.**
- Complexity and risk of the others: `landworker` red/bitmap modes (GPU readback risk); `lean` (pixels).

### Inferences
- Ranking of invisible single changes by measured time-to-stars gain (4G/4x / cn/4x):
  1. light file (−1.7 / −4.9 s; functional window)
  2. instanced trails (−0.24…−0.69 / −0.3 s; −333 ms main thread; −20 MB)
  3. brotli-11 (≈0 / −0.9 s)
  4. catalog preload (≈0 / −0.3 s; delays land unless paired)
  5. indexed writes (−0.1…−0.25 s, subsumed by 2)
  6. compile fix (no gain measurable here; removes 8 wasted compiles and a link-status stall on real phones)
  7. land geometry worker (−250 ms main thread; enables the others to overlap)
- Instancing makes the parse worker and the indexed-writes rewrite unnecessary. Most of the remaining catalog task is `JSON.parse` + `listeningCatalog` (~190 ms at 4x), which only a smaller first file (the light file) avoids.

### Gaps
- `KHR_parallel_shader_compile` is not available in swiftshader, so the compile fix's phone gain (skipping 8 wasted compiles plus a synchronous link in the stars frame) is reasoned, not measured.
- The cost of the OffscreenCanvas readback on real phones is unknown. So is whether Chrome's GPU- and CPU-raster canvases differ on a given device: here they differ by up to 26/255 in the mask. That means today's land mask may already differ across devices.
- The equivalence tests ran in one engine (Chromium/swiftshader). Mask identity across engines was checked separately in Playwright's Firefox and WebKit builds, not in Safari on iOS.

## Key question 3: The best invisible combination, and its projected time to stars

### Takeaway
The best fully invisible combination is **instanced trails + compile fix + land-geometry worker + brotli-11** (`combo7:b11`, catalog request unchanged). Stars come at **2.46 s on 4G/4x (−0.48 s)** and **6.30 s on cn/4x (−1.55 s)**, and the land is no later than today. Adding the **catalog preload** (`combo6:b11`) gives **2.16 s / 5.80 s**, but land can arrive later on slower CPUs (4G/6x 2.63 s vs 1.97 s). Adding the **light file** as well (`combo11:b11`) gives **1.46 s / 3.73 s**, at the price of a 0.5–2.9 s window where lights cannot be tapped. All of these render the same pixels as today in every frame checked.

### Cited Findings
- Medians (ms). For each profile: stars first drawn / ready / land texture. Bit-identical: phone uOpen 1/0.5/0.25, embers, Night-only and desktop 1/0.25 were 0 px for combo10 and combo11, and phone frames 0 px for combo6, combo7, combo8 and combo9. — [m5/m6/m7 data](/tmp/stars-research/data2/), [all-table.md](/tmp/stars-research/data2/all-table.md)
  - Baseline `base-i:cf` (12 runs): 4G/4x 2941 / 2712 / 1425; cn/4x 7853 / 7667 / 4408; 4G/6x 4119 / 3786 / 1969; 1x 668 / 588 / 386.
  - `combo7:b11` = P2 + C1 + L3 + brotli-11 ([patches/combo3.cjs](/tmp/stars-research/patches/combo3.cjs) with `LANDPATH=./landpath2.cjs NO_PRECAT=1`): 4G/4x **2460** / 2406 / 1114; cn/4x **6303** / 6250 / 3892; 4G/6x **2719** / 2637 / 1855; 1x 397 / 377 / 469. Long tasks before ready 1201 ms (vs 2030).
  - `combo6:b11` = combo7 + F1 catalog preload: 4G/4x **2156** / 2095 / 1396 (bimodal 1.35–2.05 s); cn/4x **5796** / 5749 / 4456; 4G/6x **2226** / 2146 / 2626; 1x 397 / 375 / 520.
  - `combo10:b11` = combo6 + F2 land preload: 4G/4x 1785 / 1733 / 2183; cn/4x 5803 / 5741 / **3737**; 4G/6x 2284 / 2190 / 2805.
  - `combo8:b11` = P2 + C1 + F1 + brotli-11, land unchanged: 4G/4x 2322 / 2249 / 1867; cn/4x 5756 / 5710 / 4609.
  - `combo11:b11` = combo10 + N2 light file (preloaded first): 4G/4x **1464** / 1973 / 2259; cn/4x **3729** / 5947 / 4168; 4G/6x 1842 / 2325 / 2766; 1x 345 / 408 / 499.
  - `combo9:b11` = combo8 + N2: 4G/4x 1212 / 2708 / 2076; cn/4x 3162 / 5924 / 4953.
- The worker side of L3 runs unthrottled here: about 90 ms, which would be about 360 ms at 4x. On a phone, land would land about 0.27 s later than measured in the L3 combinations. Stars are unaffected, because the land path is not on the stars critical path. — [tools/wthrottle.cjs](/tmp/stars-research/tools/wthrottle.cjs)

### Inferences
- **Recommended invisible set: P2 + C1 + L3 + brotli-11 (combo7).** Projected for a 4x-class phone: stars ≈ 2.4–2.5 s on 4G (from 2.9–3.1 s) and ≈ 6.3 s on cn (from 7.85 s). Land ≈ today's (1.1 s measured, plus about 0.27 s of worker correction ≈ 1.4 s vs 1.42 s), and long tasks are roughly halved. It changes no pixels, no animation code and no sounds.
- **Add F1 (catalog preload) for an extra ≈ −0.3 s on 4G and −0.5 s on cn for the stars,** but only if the owner accepts that the land can come in later on slow CPUs. Land is drawn into the reveal as `land*uOpen`, so arriving later means it appears at a higher `uOpen`, i.e. it pops in brighter. That is a timing change of the land, not of the pixels, and should be presented as a choice. A standard fix to test next is to yield (`scheduler.yield()` / `setTimeout`) between parse, listeningCatalog and setStations, so the land replay can interleave. It was not prototyped.
- **The light file is the only change that gets stars under ~1.5 s on 4G and ~3.7 s on cn.** It is visually identical, but it adds a functional window where lights are visible yet not tappable and Find holds only the openers. It needs one Worker header change. Treat it as a product decision.
- Changes perception, not recommended: shipping the Chrome land bake to all engines (iOS frame max 14–17/255 on up to 72k px; Firefox max 2/255); the CPU-raster OffscreenCanvas (Chrome max 2/255 in the frame, 26/255 in the mask); shader-side trail trigonometry (max 102–129/255 on 1.5k–50k px).
- Phones vs swiftshader: the stars-frame savings (235 → 56–66 ms) are mostly swiftshader upload and draw cost. On phones the larger, dependable saving is the ~330 ms of setStations JS at 4x and ~20 MB less transient memory. The swiftshader blur stall (0.3–0.6 s) probably makes today's 4G critical path look worse than on real phones, so the absolute 4G gains may be somewhat smaller on devices. The cn gains are byte-driven and should transfer.

### Gaps
- Not prototyped: yielding inside the catalog task; `fetchpriority` ordering between the land, lights and catalog preloads; a modulepreload for the land worker chunk; dynamic import of the d3-geo/topojson fallback (−8 KB br from the main bundle).
- Not measured on real devices: instanced `GL_LINES` with 28-vertex instances on Mali, Adreno and PowerVR; `KHR_parallel_shader_compile` timings; OffscreenCanvas readback.
- Whether Cloudflare passes a Worker's `Content-Encoding: br` through unchanged to zstd-capable clients on the Free plan is still unverified (catalog_delivery.md).
