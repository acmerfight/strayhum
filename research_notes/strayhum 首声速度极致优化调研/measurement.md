# strayhum first-visit time-to-first-sound: direct measurement (December 2026)

Scope and method. All numbers below come from measurements I ran on 2026-12-06 from a Linux VM in Cloudflare's IAD colo (US East; `curl https://strayhum.com/cdn-cgi/trace` → `colo=IAD`). Nothing in the repository was modified. Scripts, raw data and traces are in `/tmp/speed-research/` (raw JSONL per run, so every number can be recomputed).

- **Browser**: Playwright 1.65 with chromium_headless_shell-1248 (Chrome 156.0.8078.4), `--use-angle=swiftshader`, 360×640 viewport, DPR 1, `isMobile`/`hasTouch` (so `pointer: coarse`, MAX_DPR 1.5, no MSAA).
- **Network profiles** (CDP `Network.emulateNetworkConditions`). `4g` = 12 Mbps down / 4 Mbps up / 60 ms. `3g` = 1.6 Mbps / 0.75 Mbps / 300 ms. `cn` = 2 Mbps / 1 Mbps / 350 ms. `cnloss` = 0.4 Mbps / 0.4 Mbps / 350 ms. `cnloss` stands in for the `cn` link with 1 % packet loss; why is explained under Gaps.
- **CPU**: CDP `Emulation.setCPUThrottlingRate` 1×, 4× or 6×. Lighthouse's own docs treat a 4× slowdown of a high-end desktop as "mid-tier mobile", so read 4× as a mid-range phone and 6× as a low-end one.
- **Local runs (most of the data)**: a production-identical build served from `/tmp`. Its `index-CTNTOVYb.js` and `stations.json` hashes match production byte for byte (sha256 6edd80d8… for both). The server is my own HTTP/2 + TLS server, `/tmp/speed-research/scripts/server.cjs`. It sends production's headers, brotli quality 2 for `stations.json` (939,892 B; Cloudflare sent 936,989 B to curl) and quality 4 for assets (164,845 B vs Cloudflare's 165,671 B). Those are the qualities that reproduce Cloudflare's on-the-fly sizes, from `scripts/brlevel.cjs`.
- **Instrumented build**: a copy of `web/` in `/tmp/speed-research/instr` with `performance.mark()` calls added at each boot and tap step (`scripts/patch_instr.py`) and a `?open=<id>` hook that forces the opening station.
- **Production runs**: 11 page loads of https://strayhum.com with the real, uninstrumented bundle. Init-script hooks only: fetch/`Response.json` wrappers, a MutationObserver for `body.ready`, and wrappers on the media element and AudioContext. File: `runs-prod.jsonl`.
- **Correcting the swiftshader slowdown**: `record.update` caps dt at 0.05 s and swiftshader draws only about 10-20 fps, so the first-drop turn took 5.9-10.0 s of wall time in headless runs. Instead, the instrumented build records the motor model's planned `duration` (on a real device at 20 fps or better this is the wall-clock length of the turn) plus the simulated time. "Corrected" post-tap times are `go:start + duration`. They are combined with the measured wall-clock time to stream `playing`, which runs in parallel and is not affected by the animation.
- **DevTools throttling caveat**: the `latency` parameter is "Minimum latency from request sent to response headers received" for each request. It does not model DNS, TCP or TLS round trips (CDP protocol JSON; Lighthouse throttling docs). Every page and stream timing below therefore leaves out about 3 RTT of connection setup: about +0.18 s on 4g, +0.9 s on 3g and +1.05 s on cn for the page, and the same again for each new stream origin.

## What is the full first-visit waterfall per condition?

### Takeaway
On 4g the page is ready at 2.7 s (4× CPU) and the main thread is the bottleneck. On 3g, cn and lossy cn links ready comes at 9.0 s, 7.7 s and 30.3 s, and the bottleneck is plain bytes. About 1.40 MB crosses the wire before `ready`; stations.json is 67 % of it and land-50m.json is 13 %. If the user taps the moment the page is ready, the first sound (the needle) comes 3.4 s later. Corrected totals for first sound: about 6.1 s (4g), 12.4 s (3g), 11.1 s (cn) and 33.7 s (cnloss) at 4× CPU. Music is audible about 1.5 s after that.

### Cited Findings
- **Boot waterfall, local, ms since navigation, median of 2 runs per cell.** Source: `/tmp/speed-research/runs-matrix.jsonl`; analysis in `/tmp/speed-research/analysis-matrix.txt`, produced by `scripts/analyze.py`.

| ms | 4g 1x | 4g 4x | 4g 6x | 3g 1x | 3g 4x | 3g 6x | cn 1x | cn 4x | cn 6x | cnloss 1x | cnloss 4x | cnloss 6x |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| HTML end | 73 | 73 | 72 | 321 | 328 | 320 | 371 | 370 | 370 | 418 | 418 | 418 |
| CSS end | 155 | 178 | 197 | 703 | 728 | 732 | 788 | 808 | 822 | 1048 | 1063 | 1077 |
| FCP (poster SVG + text) | 270 | 336 | 416 | 814 | 888 | 920 | 910 | 958 | 1008 | 1160 | 1222 | 1266 |
| 5 first-view fonts end (105 KB) | 321 | 372 | 445 | 1686 | 1756 | 1792 | 1690 | 1746 | 1798 | 4079 | 4122 | 4168 |
| JS (166 KB br) end | 342 | 292 | 311 | 2046 | 2072 | 2075 | 1862 | 1882 | 1897 | 6418 | 6448 | 6448 |
| main.js body starts (three.js etc. evaluated) | 355 | 330 | 389 | 2064 | 2108 | 2170 | 1883 | 1956 | 1957 | 6431 | 6487 | 6510 |
| `new Record()` done | 396 | 503 | 651 | 2109 | 2297 | 2452 | 1931 | 2155 | 2255 | 6484 | 6666 | 6780 |
| stations.json request starts | 398 | 508 | 658 | 2110 | 2304 | 2463 | 1932 | 2163 | 2264 | 6485 | 6671 | 6790 |
| land-50m.json (180 KB) end | 686 | 760 | 868 | 4198 | 4333 | 4464 | 3712 | 3858 | 3948 | 14008 | 14172 | 14262 |
| land mask drawn (main thread) | 865 | 1394 | 2005 | 4365 | 4940 | 5206 | 3898 | 4470 | 4755 | 14151 | 14822 | 15263 |
| stations.json (940 KB) end | 1238 | 1331 | 1460 | 8008 | 8172 | 8318 | 6766 | 6958 | 7052 | 29248 | 29413 | 29518 |
| body read into a string | 2688 | 2111 | 2874 | 8062 | 8341 | 8540 | 6808 | 7117 | 7292 | 29292 | 29602 | 29805 |
| JSON.parse (ms) | 10 | 36 | 65 | 11 | 41 | 47 | 8 | 37 | 54 | 7 | 51 | 74 |
| listeningCatalog (ms) | 29 | 91 | 176 | 31 | 100 | 141 | 30 | 116 | 185 | 23 | 118 | 190 |
| record.setStations (ms) | 106 | 475 | 747 | 117 | 460 | 708 | 108 | 378 | 613 | 115 | 499 | 765 |
| **ready** | **2836** | **2730** | **3888** | **8226** | **8970** | **9458** | **6959** | **7664** | **8166** | **29441** | **30288** | **30863** |
| first frame with the 15k lights (ms) | 64 | 211 | 313 | 83 | 219 | 320 | 86 | 211 | 318 | 70 | 213 | 329 |

- **Production agrees with the local build to within about 0.15 s** (`/tmp/speed-research/runs-prod.jsonl`, `analysis-prod.txt`).
  - Production `ready`: 4g/4×: 2774 and 2645 ms (local 2730). 3g/4×: 8826 and 8812 (local 8970). cn/4×: 7562 and 7610 (local 7664). 4g/1×: 2895 (local 2836). 4g/6×: 3957 (local 3888). cnloss/4×: 30125 (local 30288). `?region=cn` on cn/4×: 7493.
  - Production unthrottled (1×, from IAD): ready 743 ms; catalog 263→401 ms.
- **Bytes per first visit**: 1,403,563 B in 10 requests (local). That is HTML 2.7 KB, CSS 6.6 KB, JS 166 KB, 5 woff2 fonts 105 KB (Cormorant Garamond 300, 300i, 400, 400i; IBM Plex Mono 400), land-50m.json 180 KB and stations.json 940 KB (`runs-repeat.jsonl`, visit 0). In production the browser saw stations.json at 892 KiB transferred (`runs-prod.jsonl`); curl with `Accept-Encoding: br` got 936,989 B.
- **land-50m.json is a second large request the brief did not list.** `web/src/land.js` fetches `world-atlas/land-50m.json` (545,534 B raw; 179,425 B br from Cloudflare). It then draws a blurred 2048×1024 land mask on the main thread. Its download overlaps and shares bandwidth with stations.json on every profile.
- **The 3g catalog finish time is set by bandwidth.** It downloads from 2.11 s to 8.01 s, 5.9 s in all. The model gives (940 KB + 180 KB of land) / 200 KB/s = 5.6 s, plus 0.3 s latency.
- **The Drop button becomes visible about 2.2 s after first paint, and taps are dropped until ready.**
  - `.reveal` starts at opacity 0 with `animation: reveal 1.8s`, and `.r3` (the button) has `animation-delay: 2.2s` (`web/src/style.css` lines 390-399). The button therefore starts to appear at FCP + 2.2 s and is fully opaque at FCP + 4.0 s: about 2.5-4.3 s on 4g, 3.1-4.9 s on 3g, 3.2-5.0 s on cn and 3.4-5.2 s on cnloss.
  - `dropOpening()` returns silently while `state.stations` is empty (`web/src/main.js` line 324-326).
  - The window in which taps are silently ignored is therefore about 0 on 4g, about 4-6 s on 3g, about 2.7-4.5 s on cn and about 25 s on cnloss.
- **Corrected totals (local, ms; median of 2) for a tap at the moment of `ready`.** First sound = `ready` + 3.40 s turn. Music audible = −30 dB point of the fade, see the next section. Values: 4g/1×: 6237 / 7202. 4g/4×: 6180 / 7680. 4g/6×: 7292 / 8792. 3g/4×: 12372 / 14243. cn/4×: 11068 / 16454; one run hit One World Radio, which took 11.2 s to `playing`. cnloss/4×: 33692 / 34658 (`analysis-matrix.txt`, rows `first_sound_total` and `music_total`).

### Inferences
- **4g is CPU-bound.** The catalog has arrived by 1.3 s, but `ready` lands at 2.7 s (4×) or 3.9 s (6×).
  - Main-thread work in that gap at 4×: land draw about 530 ms, body-to-string about 170-300 ms, parse 36 ms, listeningCatalog 91 ms, setStations 475 ms. On top of that comes a swiftshader GPU stall (see the last question).
  - With the GPU stall removed, estimated `ready` = max(catalog end, land drawn) + measured body-to-string + parse + catalog + setStations. That gives about 1.4 s (1×), about 2.1-2.3 s (4×) and about 3.2-3.3 s (6×) on 4g.
  - On 3g, cn and cnloss the GPU stall is not on the critical path: the estimate matches the measured value within 0.1 s.
- **3g, cn and cnloss are bandwidth-bound.** Bytes before `ready` are about 1.40 MB, so `ready` ≈ 1.40 MB / bandwidth + about 1 s of latency gaps + about 0.6-1 s of CPU.
  - Cutting bytes is the only lever that moves these profiles by seconds. Request ordering only moves them by a few hundred ms (see the preload results).
- **Over a real mobile network, add about 3 RTT of connection setup** that DevTools does not model: +0.18 s (4g), +0.9 s (3g), +1.05 s (cn) to every page number above.

### Gaps
- No real phone. CPU throttling on a desktop core approximates phone JavaScript speed but not the phone's GPU, thermal throttling or memory bandwidth.
- No real mainland-China vantage point. All production runs went to Cloudflare IAD from IAD, so production RTT and bandwidth here are those of the emulation, not of the real path.

## How much later does the catalog request start than it could, and what would preload gain?

### Takeaway
The catalog request starts 0.05 s (1×), 0.2 s (4×) or 0.35-0.4 s (6×) after the JS arrives, and about 1.7-6 s after the HTML. In Chromium, a `<link rel=preload as=fetch crossorigin>` is consumed even with `Cache-Control: private, no-store` (one request). It cuts `ready` by about 0.5 s on 3g and cn but makes 4g about 0.2 s worse, because the catalog then competes with the JS for bandwidth.

### Cited Findings
- **What runs before the fetch.** `boot()` is called at the end of `main.js`, after `new Record(...)`, which creates the WebGL renderer, shaders, post-processing and starts the land fetch, and after `new Player()` (`web/src/main.js` lines 86-87 and 884-911).
  - Measured gap from JS download end to fetch start: 4g 56/216/347 ms, 3g 64/232/388 ms, cn 70/281/367 ms (1×/4×/6×; table above).
  - The 4× trace shows `v8.evaluateModule` taking 192 ms of main-thread time, with `new Record()` taking about 148 ms of it (`/tmp/speed-research/traces/instr-4g-cpu4.json`, summarised by `scripts/trace_summary.py`).
- **A/B test: module fetch vs `<link rel=preload>` vs an inline `<script>fetch()</script>` in `<head>`.** Instrumented build, 4× CPU, interleaved, 3 runs each (`/tmp/speed-research/runs-preload.jsonl`, `scripts/preload.sh`). Medians in ms:

| profile | variant | JS end | catalog end | ready | ready vs base |
|---|---|---|---|---|---|
| 4g | base | 293 | 1344 | 2806 | — |
| 4g | preload | 465 | 1126 | 3015 | +209 |
| 4g | inline fetch | 465 | 1154 | 3122 | +316 |
| 3g | base | 2074 | 8196 | 8880 | — |
| 3g | preload | 2893 | 7670 | 8399 | −481 |
| 3g | inline fetch | 2891 | 7676 | 8378 | −502 |
| cn | base | 1882 | 6927 | 7682 | — |
| cn | preload | 2547 | 6364 | 7110 | −572 |
| cn | inline fetch | 2547 | 6376 | 7081 | −601 |

- **Preload with the real production bundle** (one run each, 4g/4×): `ready` 2585 ms without preload vs 3076 ms with it under `no-store`; 2603 vs 3015 ms under `no-cache` + ETag. Every preload run made exactly one stations.json request, so Chromium reused the preloaded response under `no-store` (`runs-preload.jsonl`, `net_events`).
- **Spec status.** The WHATWG discussion of whether `no-store` responses should enter the preload cache was not clearly settled in what I found ([whatwg/fetch #590 thread](https://lists.w3.org/Archives/Public/public-webapps-github/2021Sep/0921.html)). A WebKit report describes a preload that went unused because headers did not match ([WebKit bug 236009](https://bugs.webkit.org/show_bug.cgi?id=236009)).

### Inferences
- Starting the catalog early does not create bandwidth. On bandwidth-bound links it saves about one RTT plus the JS execution time, about 0.5-0.6 s.
- On 4g it moves the catalog's arrival into the busy main-thread period (land draw, setStations) and pushes back the JS that has to run first, so `ready` gets worse.
- Preload is a small, profile-dependent gain, well below the byte-cutting options in the catalog-size section.

### Gaps
- Not tested in WebKit/Safari. Linux WebKit in Playwright is not a reliable stand-in for iOS Safari's preload matching.

## What does the post-tap timeline look like, and how fast do the opening streams start?

### Takeaway
After a tap, the stream request leaves within about 40-85 ms (AudioContext running at about 32-51 ms). The stream itself usually reaches `playing` in 0.7-1.4 s (median), but the first sound is fixed at +3.40 s by the first full turn: `needleDrop()` runs only after `record.drop()` resolves. With the Web Audio fade, music becomes audible about 1.5 s after the station is named. Only 2-3 of 40 opener starts per profile took longer than the 3.4 s turn.

### Cited Findings
- **Post-tap steps measured in the instrumented app** (local page, real streams over the internet, wall clock, ms after tap; ranges over 24 runs across all profiles and CPU levels; `analysis-matrix.txt`):
  - `go()` starts 1-10 ms after the tap.
  - `ctx:running` (AudioContext resumed): 32-51 ms.
  - Stream `src` set: 33-51 ms for direct streams. HLS stations first load the hls.js chunk: 155 ms on 4g, 879-890 ms on 3g, about 812-825 ms on cn and 2640 ms on cnloss.
  - The stream request is sent within 40-85 ms of the tap. StreamTheWorld URLs add a redirect: one cn run sent its request at +628-921 ms.
- **The first-drop turn length comes from the motor model.** It is computed as 3.40-3.50 s (median 3.40; `sr.drop.duration`). `want = 3.4` for the first drop (`web/src/record.js` line 677).
  - In headless wall time the same turn took 5.9-10.0 s (`drop_wall_ms`), which is the swiftshader slowdown being corrected for.
  - The needle sound (`player.needleDrop`) is called only after `await record.drop(...)` (`web/src/main.js` lines 288-291).
- **Fade-in.** `fadeIn(2.4)` ramps gain exponentially from 0.0001 to 1 over 2.4 s (`web/src/player.js`), which is linear in dB from −80 to 0: −40 dB at 1.2 s, −30 dB at 1.5 s, −20 dB at 1.8 s.
  - Streams without CORS (the second, non-CORS attempt) use the element path instead, with `volume = v·(t/2.4)²`. That reaches −30 dB at about 0.43 s.
  - The crackle fades over 1.92 s (`stopCue(seconds*0.8)`).
- **Stream startup per opener station.** Lab page `/tmp/speed-research/sites/lab/stream.html` replicates `player.connect` (CORS attempt through Web Audio, hls.js light for `.m3u8`, 8 s per attempt, non-CORS retry). Fresh browser context per test, 2 runs each on none/4g/3g and 1 on cn. Times in ms from attempt start to `playing`; "R" means the CORS attempt failed and the non-CORS retry played. Source: `/tmp/speed-research/streams.jsonl`, `analysis-streams.txt`.

| station | cc | HLS | cn rank | none | 4g | 3g | cn |
|---|---|---|---|---|---|---|---|
| Fip | FR | | 0 | 694/715 | 854/785 | 857/818 | 937 |
| KEXP | US | | 0 | 1402/1655 | 1815/1634 | 1777/1618 | 1643 |
| NTS Channel 1 | GB | | 0 | 754/634 R | 639/705 R | 1945/2159 R | 2138 R |
| Radio Fado de Coimbra | PT | | 0 | 1269/1204 | 1212/1180 | 1410/1425 | 1457 |
| One World Radio | BE | | 4 | 1653/677 | 1886/1754 | 1809/1755 | 2057 |
| WWOZ | US | | 0 | 1499/1428 R | 1551/1660 R | 2128/2092 R | 2072 R |
| IBERO.2 90.9 | MX | | 0 | 340/347 | 370/369 | 757/749 | 772 |
| Alpha Boys Radio | JM | | 3 | 270/194 | 202/192 | 623/698 | 731 |
| Rádio Batuta | BR | | 3 | 1395/957 | 961/1452 | 1740/1147 | 1846 |
| La 2x4 | AR | | 6 | 447/414 | 526/352 | 788/842 | 896 |
| UC Radio Beethoven | CL | | 3 | 371/505 | 405/379 | 855/734 | 845 |
| Oroko Radio | GH | | 5 | 563/617 | 665/591 | 930/958 | 925 |
| EthiOldies | ET | | 6 | 411/284 | 286/291 | 494/494 | 507 |
| Fine Music Radio | ZA | yes | 4 | 710/741 | 755/723 | 1647/1661 | 1588 |
| AIR Raagam | IN | yes | 3 | 640/486 | 745/927 | 1126/1117 | 1038 |
| Shonan Beach FM | JP | | 3 | 1746/884 | 952/894 | 1786/1920 | 1119 |
| 央广音乐之声 CNR | CN | yes | 0 | 5286/1952 | 1787/1868 | 4845/2938 | 4607 |
| Hà Nội Community Radio | VN | | 3 | 508/432 | 545/453 | 779/681 | 706 |
| PBS FM Melbourne | AU | | 3 | 2266/2291 | 2385/1973 | 2385/2828 | 2601 |
| 95bFM | NZ | | 0 | 4882/4841 | 4864/4883 | 4898/4883 | 4906 |

- **Distribution over all 20 openers** (`analysis-streams.txt`):

| profile | n | median (ms) | p75 (ms) | p90 (ms) | max (ms) | over 3.4 s | failures |
|---|---|---|---|---|---|---|---|
| none | 40 | 713 | 1499 | 2291 | 5286 | 3 | 0 |
| 4g | 40 | 820 | 1660 | 1973 | 4883 | 2 | 0 |
| 3g | 40 | 1418 | 1945 | 2938 | 4898 | 3 | 0 |
| cn | 20 | 1288 | 2072 | 4607 | 4906 | 2 | 0 |

  - The hls.js chunk import adds 25-34 ms (none), about 155 ms (4g), about 890 ms (3g) and about 825 ms (cn). It is 114,785 B br from Cloudflare.
- **HLS openers.** 3 of 20: Fine Music Radio, AIR Raagam and 央广音乐之声. Under `?region=cn` the opener pool is the 12 openers with cn rank ≥ 3 (`web/src/region.js`); 央广音乐之声 has cn rank 0 in this catalog, so it is not among them.
- **Connection setup to stream servers from IAD** (CDP timing, connect including TLS, unthrottled): 11 ms (EthiOldies) to 584-622 ms (Radio Fado, Shonan Beach, Rádio Batuta).
  - 95bFM answers in about 640 ms but needs about 4.9 s to `playing` on every profile, so the slowness is on its server side.
- **In-app production taps** (`runs-prod.jsonl`): `playing` at +512 ms (IBERO, 4g), +587 (La 2x4, 4g), +916 / +1901 (3g), +2126 / +2645 (cn), +3381 (NTS, cnloss), +842 (UC Beethoven, region=cn) and +2453 (KEXP, unthrottled).

### Inferences
- For about 93 % of opener starts measured here, the music is named at exactly +3.40 s (the end of the turn) and becomes audible at about +4.9 s on the Web Audio path. The turn and the fade curve set this time, not the network.
- **Three post-tap levers can be sized:**
  - Starting the needle crackle at tap time instead of after the turn would move first sound from +3.40 s to about +0.04 s.
  - A shorter first turn would move named and audible earlier by up to about 2 s, but never earlier than stream `playing` (median 0.8-1.4 s).
  - Starting the fade at about −40 dB instead of −80 dB would make music audible about 1.1 s sooner.
- Over a real high-RTT link, each new stream origin pays 3+ RTT of setup that DevTools does not model: about +1 s at 300-350 ms RTT. That would push the 3g p90 (2.9 s) past the 3.4 s turn, so a shorter turn would then expose the stream wait.

### Gaps
- All stream timings are from a US-East datacenter. They say nothing reliable about cross-border China latency to these servers, and packet loss could not be emulated (see the Gaps under the catalog-size question).
- The 8 s `ATTEMPT_MS` was not changed or evaluated, as instructed.

## How big is the catalog under other encodings, and what would each save?

### Takeaway
Each station ID is a random UUID, and the IDs are 43 % of the brotli-11 catalog (312 KB). Stream URLs are another 26 % (191 KB). Precompressing the existing JSON at brotli 11 saves 216 KB, about 23 %; measured end-to-end, that is −1.14 s `ready` on 3g and −0.85 s on cn. Splitting the catalog into a 171 KB "core" (everything except IDs and URLs) plus 455 KB of IDs and URLs loaded later is the largest byte cut for `ready`. A 2-5 KB opener/picks subset could make the first drop independent of the catalog entirely.

### Cited Findings
- **Sizes of stations.json under each encoding.** Built by `scripts/catalog_variants.cjs` and `scripts/catalog_split.cjs`; files in `/tmp/speed-research/sites/lab/cat/`; table in `/tmp/speed-research/catalog/sizes.json`. All in bytes. Brotli 11 used lgwin 24. Node 24 zlib; zstd via `zlib.zstdCompressSync`.

| variant | raw | gzip-9 | br-2 (≈ Cloudflare) | br-5 | br-11 | zstd-19 |
|---|---|---|---|---|---|---|
| baseline (production file) | 2,806,658 | 934,523 | 939,892 | 824,168 | 723,703 | 768,087 |
| drop id | 2,208,237 | 564,706 | 561,780 | 472,034 | 411,705 | 439,742 |
| drop url | 1,951,973 | 666,447 | 678,521 | 603,618 | 532,561 | 565,808 |
| drop name | 2,463,911 | 760,351 | 763,273 | 681,773 | 591,793 | 622,969 |
| drop lon / lat | 2,693,792 / 2,699,663 | | | | 704,853 / 705,686 | |
| drop genre / city / tz | | | | | 706,054 / 708,247 / 714,009 | |
| drop kbps (unused by UI) | 2,751,742 | | 926,814 | | 715,745 | |
| drop prec / cc / cnPlayback | | | | | 718,749 / 721,156 / 721,741 | |
| URL query strings stripped (size probe only; may break streams) | 2,710,144 | | 893,169 | | 688,072 | |
| UUID → base64url (22 chars) | 2,590,974 | 855,823 | 854,604 | 753,012 | 683,040 | 710,731 |
| rows with dictionary-coded city/cc/tz/genre/prec | 2,355,778 | 901,620 | 907,652 | 808,324 | 713,228 | 759,524 |
| columnar, plain | 2,776,008 | 800,422 | 814,403 | 749,876 | 675,918 | 695,534 |
| columnar + dicts + lat/lon ×1000 int, delta, no kbps | 2,161,435 | 775,668 | 782,297 | 727,098 | 658,287 | 679,553 |
| same + base64url ids | 1,945,751 | 727,532 | 734,821 | 678,487 | 627,540 | 647,064 |
| same, rows sorted by cc/lat/lon (all lossless) | 1,935,062 | 674,372 | 692,195 | 642,079 | 593,902 | 613,694 |
| **core: everything except id + url** (columnar, sorted) | 695,192 | 202,325 | 210,727 | 195,908 | **170,975** | |
| rest: id + url only | 1,453,131 | 518,243 | 526,691 | 501,680 | 455,400 | |
| geometry only (lat/lon/cc + cnPlayback) | 151,908 | 27,388 | 28,750 | 27,887 | 22,741 | |
| subset: 62 picks rows | 13,714 | 5,391 | 5,658 | 5,258 | 4,807 | |
| subset: 20 openers rows | 4,607 | 2,189 | 2,357 | 2,099 | 1,925 | |

- **Field cardinality** (15,344 rows): id 15,344 unique, url 15,344, name 15,252, city 2,187, lat 5,425, lon 5,652, tz 304, cc 224, kbps 97, genre 42, prec 3. Uncompressed byte share: url 855 KB, id 598 KB, name 331 KB, tz 272 KB.
- **kbps is not used by the UI.** grep over `web/src/*.js` finds no `kbps` reference.
- **Download time** (bytes / profile bandwidth, latency excluded):

| variant | bytes | 4g | 3g | cn | cnloss |
|---|---|---|---|---|---|
| baseline as served (br-2) | 939,892 | 0.63 s | 4.70 s | 3.76 s | 18.80 s |
| baseline br-11 precompressed | 723,703 | 0.48 s | 3.62 s | 2.89 s | 14.47 s |
| baseline zstd-19 | 768,087 | 0.51 s | 3.84 s | 3.07 s | 15.36 s |
| UUID → base64url, br-11 | 683,040 | 0.46 s | 3.42 s | 2.73 s | 13.66 s |
| all lossless (columnar, sorted, b64 ids), br-11 | 593,902 | 0.40 s | 2.97 s | 2.38 s | 11.88 s |
| core (no id/url), br-11 | 170,975 | 0.11 s | 0.85 s | 0.68 s | 3.42 s |
| rest (id + url), br-11, loaded after ready | 455,400 | 0.30 s | 2.28 s | 1.82 s | 9.11 s |
| picks subset, br-11 | 4,807 | ~0 | 0.02 s | 0.02 s | 0.10 s |

- **End-to-end check of brotli 11 vs Cloudflare-like brotli 2.** Same app, local server, 4× CPU, interleaved, second pair (the first q11 run was discarded because the server was still compressing cold). `ready`: 3g 8851 → 7707 ms (−1144); cn 7631 → 6809 and 7613 → 6763 ms (−822, −850). Source: `/tmp/speed-research/runs-catq.jsonl`. This matches the transfer model (−1.08 s, −0.86 s).
- **Cloudflare's own brotli is low quality.** It served stations.json at 936,989 B and the JS at 165,671 B, which match local brotli quality 2-4 (`scripts/brlevel.cjs`). Precompressed brotli 11 is 723,703 B for the catalog and 136,231 B for the JS. land-50m.json is 179,425 → 152,659 B.
  - A Worker can serve an already-compressed body by setting `Content-Encoding` itself with `encodeBody: "manual"`. Without it, the runtime compresses the body again ([workers-rs issue 567](https://github-redirect.dependabot.com/cloudflare/workers-rs/issues/567); [worker crate EncodeBody](https://docs.rs/worker/0.8.1/worker/enum.EncodeBody.html)). I did not verify this on strayhum's Worker.
- **zstd support.** zstd Content-Encoding is supported in Chrome/Edge 123+ and Firefox 126+, partially in Safari 26.0, and fully in iOS Safari 26.3+ ([caniuse zstd](https://caniuse.com/zstd)). For this file, zstd-19 (768 KB) is larger than brotli-11 (724 KB).
- **Main-thread cost per variant, cold page.** Columns: body already downloaded, then `res.json()` time, then the time to build station objects the way `region.js` does (or decode columns). Medians of 3, in ms (`/tmp/speed-research/catlab.jsonl`, `sites/lab/catlab.html`):

| variant | json() 1x | json() 4x | json() 6x | objects 1x | objects 4x | objects 6x |
|---|---|---|---|---|---|---|
| baseline | 40 | 192 | 277 | 22 | 109 | 167 |
| columnar + dicts + int/delta, no kbps | 27 | 136 | 205 | 12 | 50 | 77 |
| all lossless, sorted | 29 | 113 | 180 | 15 | 59 | 74 |
| core (no id/url) | 23 | 43 | 68 | 11 | 53 | 73 |
| picks subset | 0 | 1 | 8 | 0 | 2 | 2 |

- **Most of the `res.json()` cost on the 2.8 MB file is not JSON.parse.** Body already arrived, unthrottled: done at about 60 ms (1×), 300-330 ms (4×) and about 420-460 ms (6×) after the body's arrival. JSON.parse alone is 18-20, 65-91 and 110-114 ms. The rest is Blink reading the body into a string (`sites/lab/fetchlab.html`, `scripts/fetchlab.cjs`). On slow links the decoding overlaps arrival, and only 40-290 ms remains after the last byte (matrix).

### Inferences
- **Size ranking for `ready` on bandwidth-bound links:**
  1. Split core / IDs+URLs: −769 KB on the critical path vs today. Estimated 3g `ready` ≈ 4.8-5.0 s vs 9.0 s: about −4 s on 3g, −3 s on cn, −15 s on cnloss. This is a model estimate (bytes / bandwidth plus measured CPU), not measured end-to-end.
  2. Precompressed brotli 11: measured −0.85 to −1.14 s.
  3. Lossless columnar + base64url IDs (only if saved Keep/share IDs can be mapped): a further −130 KB beyond brotli 11, about −0.65 s on 3g.
- The IDs only need to be present for Keep, share links and `byId`. The URL is only needed for the station actually being connected, and that lookup could hide under the 3.4 s turn. Neither is needed to draw the record or start the first drop.
- An inline 2-5 KB openers/picks subset would let the first drop start as soon as the JS has run. On cn/4× that is about 2.2 s instead of 7.7 s. The real limit is the button's 2.2-4.0 s reveal animation.
- CPU savings from re-encoding are small: about 150 ms at 4× and about 270 ms at 6× for the catalog step. On 4g, setStations (475-750 ms) and the land draw matter more.

### Gaps
- **Packet loss cannot be emulated here.**
  - CDP's `packetLoss`, `packetQueueLength` and `packetReordering` are documented as WebRTC-only (CDP protocol JSON). The calls were accepted, but they do not affect HTTP.
  - The VM has no root, so `tc netem` was not available.
  - `cnloss` therefore uses a 0.4 Mbps throughput cap. That is roughly the steady-state Reno/CUBIC limit from the Mathis et al. formula, MSS/RTT · 1.22/√p, which gives about 0.41 Mbps for 1460 B, 350 ms and 1 % loss. This is my own calculation from that well-known model; I did not fetch the paper.
  - Real loss behaviour (retransmission timeouts, BBR on Cloudflare's side, QUIC/h3, which Cloudflare advertises through `alt-svc: h3`) could be better or worse.
- Binary encodings beyond the lat/lon probe were not built. Int32 lat/lon in binary is 29,756 B br-11, against 34,542 B for the same data as JSON, so the gain over JSON+brotli is small.

## What does a repeat visit transfer with no-store vs no-cache + ETag?

### Takeaway
With today's `private, no-store`, a second visit downloads all 940 KB of the catalog again, while the JS, CSS, fonts and land come from cache. With `no-cache` + ETag, the catalog costs a 378 B revalidation. On 3g that cuts repeat-visit `ready` from about 6.4 s to about 2.9-3.0 s; on 4g it does not change much (2.56 → 2.44-2.55 s) because 4g is CPU-bound.

### Cited Findings
- **Setup.** Same browser context, second page load, 4× CPU. Plain HTTP on localhost: the first attempt over the self-signed HTTPS server was invalid, because Chrome did not cache anything under the certificate error (`runs-repeat-INVALID-certerror.jsonl`). Valid results are in `/tmp/speed-research/runs-repeat.jsonl` (`scripts/repeat.sh`).

| profile | catalog header | visit | bytes transferred | catalog bytes | ready (ms) |
|---|---|---|---|---|---|
| 4g | private, no-store | 2nd | 940,641 | 940,306 | 2537 / 2586 |
| 4g | private, no-cache + ETag | 2nd | 713 | 378 (revalidated) | 2441 / 2551 |
| 3g | private, no-store | 2nd | 940,641 | 940,306 | 6457 / 6398 |
| 3g | private, no-cache + ETag | 2nd | 713 | 378 (revalidated) | 3030 / 2874 |
| 3g | either | 1st | 1,403,563 | 940,306 | 8881-9068 |

- **Production headers.** Production already sends an ETag on stations.json (`etag: W/"0927…"`), but the Worker overrides `Cache-Control` to `private, no-store` (`worker/index.js`). `web/public/_headers` declares `/stations.json Cache-Control: no-cache`, which the Worker replaces. HTML is `no-cache`; assets are `public, max-age=31536000, immutable`.

### Inferences
- The body is the same for both regions (the cn ranks travel inside it as `cnPlayback`), and only the `X-Strayhum-Region` header differs. A 304 refreshes stored headers, so `no-cache` + ETag looks safe as long as the Worker also sets `X-Strayhum-Region` on 304 responses. I have not verified this on Cloudflare.

### Gaps
- Not measured: how often real users return within the HTTP cache's lifetime on mobile, and whether Cloudflare's asset binding answers `If-None-Match` with a 304 through `env.ASSETS.fetch`.

## What else significant shows up in the trace?

### Takeaway
Four main-thread items stand out at 4× CPU:
- the land-mask draw (about 0.5-0.7 s, 1.1 s at 6×), which lands just as the catalog arrives on 4g;
- `setStations` (0.38-0.50 s at 4×, 0.61-0.77 s at 6×);
- the first WebGL frame's synchronous shader compile (311 ms at 4× under swiftshader);
- body-to-string for the 2.8 MB catalog (0.17-0.3 s).

Swiftshader also adds GPU-process stalls of up to 1.5 s, which must not be read as phone behaviour. Fonts do not block rendering (`font-display: swap`), but their 105 KB competes with the JS on slow links.

### Cited Findings
- **4g/4× trace** (`/tmp/speed-research/traces/instr-4g-cpu4.json`; `scripts/trace_summary.py`; ms since navigation):
  - Module evaluation at 339 ms took 199 ms (`v8.evaluateModule` 192).
  - The first rAF frame at 566 ms took 323 ms. Of that, 121 ms was `WaitForCmd`/`CommandBufferHelper::Finish` and 88 ms + 38 ms were `GetProgramiv`/`GetShaderiv`, i.e. synchronous shader-compile status queries.
  - The land JSON parse plus draw task at 1047 ms took 608 ms (`RunMicrotasks` 602).
  - The catalog step at 2366 ms took 752 ms (parse, listeningCatalog, setStations).
  - The first frame with the lights at 3119 ms took 262 ms.
- **The 4g/1× trace shows a 1531 ms renderer main-thread task with no JavaScript in it.** Over the same span, `CrGpuMain` spent 1526 ms in a single `CommandBuffer::Flush` (swiftshader), and the compositor sat in `RasterImplementation::Finish` for 1529 ms (`/tmp/speed-research/traces/instr-4g-cpu1.json`). It follows `land:ready`, when the 2048×1024 land CanvasTexture is first uploaded.
  - This stall delays catalog processing on 4g: body read 1.4 s after the last byte at 1×, against 54 ms after the last byte at 1× on 3g.
- **The land draw alone, in a lab page** (`sites/landlab/lab-land.html`, unthrottled network). land-50m fetch, parse and draw: about 166 ms (1×), about 703 ms (4×), about 1125 ms (6×). Drawing land-110m only: 48-54 / 233-235 / 348-369 ms.
  - land-110m.json is 55,207 B raw and 20,986 B br-4.
  - The 2048×1024 blurred mask as an image: PNG 425,130 B, WebP q80 42,418 B, WebP q50 30,572 B, JPEG q70 81,229 B. At 1024×512: WebP q80 24,072 B.
- **Long tasks before `ready`** (sum): 4g 456 / 1888 / 2930 ms, 3g 497 / 1860 / 2592 ms (1× / 4× / 6×; `lt_total` in `analysis-matrix.txt`).
- **Fonts.** All `@font-face` rules use `font-display: swap` (built CSS). The first view loads 5 woff2 files (105 KB), finishing at 1.69-1.80 s on 3g, before the JS finishes at 2.05 s; they share the same bandwidth.
  - Stations with Vietnamese or Latin-extended names pull an extra subset later: one 3g/6× run loaded a font at 17.5 s, after the tap.
- **Before `ready`, no time goes to the audio side.** The AudioContext is created only on tap: `ctx:new` / `ctx:running` at +32-51 ms after the tap.

### Inferences
- A pre-rendered land mask would remove both the land draw (about 0.5-0.7 s of main thread at 4× on 4g) and 138 KB of transfer, which is about −0.7 s on 3g and −2.8 s on cnloss. The options are WebP at about 42 KB instead of 180 KB of JSON, or land-110m at 21 KB with a 233 ms draw.
- **Swiftshader-specific items** are the 1.5 s GPU flush and most of the 311 ms first-frame compile. They need a real-device check. Phones do pay for shader compiles and texture uploads, but on a real GPU they are usually much smaller.
- Holding back or subsetting the first-view fonts would free about 105 KB, about 0.5 s on 3g, before the JS. This is an estimate; I did not measure it.

### Gaps
- No real-GPU trace, so the WebGL compile and upload costs on a phone are unknown.
- I did not test `OffscreenCanvas` in a worker for the land draw, or a worker for setStations.

## Which fixes rank highest by measured gain?

### Takeaway
Ranked by effect on time-to-first-sound for a first visit at 4× CPU. Each line gives the measured or modelled gain and how it was obtained.

| # | change | first sound / music gain | basis |
|---|---|---|---|
| 1 | Let the first drop start before the full catalog: inline the 20 openers (2 KB) or 62 picks (5 KB), so a tap is accepted as soon as JS has run | "ready to tap" moves from 2.7 / 9.0 / 7.7 / 30.3 s (4g / 3g / cn / cnloss) to about 0.5 / 2.3 / 2.2 / 6.7 s. The real limit is the button reveal at FCP + 2.2-4.0 s, so the effective gain is about 0 s on 4g, about 4-6 s on 3g, about 2.7-4.5 s on cn and about 25 s on cnloss. Also removes the silently ignored taps | measured marks (`record:constructed`, `ready`) + CSS timing |
| 2 | Start the needle crackle at the tap rather than after the 3.4 s turn | first sound −3.36 s on every profile; music unchanged | motor-model duration + measured `ctx:running` (about 40 ms) |
| 3 | Split the catalog: about 171 KB core (br-11) first, then 455 KB of IDs and URLs | `ready` about −4 s (3g), about −3 s (cn), about −15 s (cnloss), about −0.2 s plus about 150 ms CPU (4g) | model from measured sizes + bandwidth + measured CPU |
| 4 | Precompressed brotli 11 for stations.json, served by the Worker with `encodeBody: "manual"` | `ready` −1.14 s (3g), −0.85 s (cn) measured; about −4.3 s cnloss modelled; about −0.1 s 4g | measured A/B |
| 5 | Pre-rendered land mask (WebP about 42 KB) or land-110m instead of land-50m | −138 to −159 KB, so about −0.7 s (3g), −0.55 s (cn), −2.8 s (cnloss); about −0.5-0.7 s main thread on 4g at 4× | lab-measured sizes and draw times |
| 6 | Fade-in starting near −40 dB instead of −80 dB | music audible about −1.1 s after naming, every profile | math on `fadeIn` |
| 7 | Shorter first turn (3.4 s → about 1.4-2 s) | first sound −1.4-2 s; music bounded by stream `playing` (median 0.8-1.4 s, p90 2.0-4.6 s) | motor model + stream distribution |
| 8 | Lighten `setStations` (0.38-0.75 s at 4×/6×), e.g. typed-array building or a worker | about −0.4-0.7 s, only where CPU-bound (4g) | measured |
| 9 | stations.json `no-cache` + ETag | repeat visits only: −3.5 s (3g), about 0 (4g) | measured |
| 10 | `<link rel=preload as=fetch>` for stations.json | −0.48 s (3g), −0.57 s (cn), +0.21 s worse on 4g | measured A/B |

### Cited Findings
- All rows come from the measurements in the sections above. Raw files: `/tmp/speed-research/runs-matrix.jsonl`, `runs-preload.jsonl`, `runs-catq.jsonl`, `runs-repeat.jsonl`, `runs-prod.jsonl`, `streams.jsonl`, `catlab.jsonl`, `catalog/sizes.json`. Traces are in `/tmp/speed-research/traces/`.
- Background on DevTools throttling: the default Lighthouse mobile profile is 150 ms / 1.6 Mbps / 750 Kbps. For live DevTools throttling its docs list 562.5 ms / 1,474.56 Kbps, and they call request-level throttling "not a sufficient model of a slow connection" ([Lighthouse throttling docs](https://raw.githubusercontent.com/GoogleChrome/lighthouse/HEAD/docs/throttling.md)).

### Inferences
- **Fixes 1-2 change when the user first hears something; fixes 3-5 change when the page is ready.** On 4g the ready-side items matter little because the 2.2-4.0 s button reveal already hides `ready` (about 2.7 s). On cross-border links they decide whether the first sound comes at about 6 s or about 12-34 s.
- These gains overlap. With #1 in place, #3-#5 mostly affect when the lights and Find become complete, not the first sound.

### Gaps
- No real-phone or real-China validation. The packet-loss profile is a throughput proxy.
- Gains for #3 and #5 combined with #1 were modelled, not measured end-to-end, because they would need app code changes beyond this measurement brief.
