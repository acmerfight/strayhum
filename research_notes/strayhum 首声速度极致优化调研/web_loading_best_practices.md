# Web loading best practices (late 2026) for a static SPA gated on a large JSON catalog, served from Cloudflare Workers static assets

Scope reminder: strayhum.com = index.html + one JS bundle (~163 KB br) + fonts + stations.json (15,344 rows, ~900 KB br / 2.7 MB raw). stations.json is fetched only after the module executes, is served `Cache-Control: private, no-store` by a Worker that adds a per-visitor region header, and the first action ("Drop the needle") needs only 1 of 20 pre-chosen opening stations.

Research note on method: about 33 search/fetch calls. Every bullet under "Cited Findings" has a source. Anything from general knowledge without a source fetched in this session is in "Inferences" or "Gaps". Several key sources are secondary or older (flagged inline).

---

## 1. Resource hints and early delivery (preload as=fetch, modulepreload, preconnect, fetchpriority, 103 Early Hints, HTTP/3 / 0-RTT)

### Takeaway
The biggest, cheapest win is to stop waiting for the JS module before requesting data. Put `<link rel=preload as=fetch>` for the dataset (or better, a small "opening" dataset) in index.html, with `crossorigin` and `fetch()` credentials matched exactly, plus `fetchpriority=high`. 103 Early Hints on Cloudflare barely helps a page that is already served from the edge, and only Chromium/Firefox act on preload hints. 0-RTT is off by default on Cloudflare and has to be turned on per zone.

### Cited Findings
**preload as=fetch reuse and credentials matching**
- To get a cache hit, credentials modes must match between preload and consumer: "There are several credentials modes for resources, and in order to get a cache hit they must match, otherwise you end up fetching the resource twice." — [web.dev, Preload modules](https://web.dev/articles/modulepreload)
- Practical 2026 matrix (dated 2026-05-25) of reliable preload/fetch pairings:
  - Same-origin: omit `crossorigin` on the link, and use `fetch(url, {mode:"no-cors", credentials:"include"})`.
  - Cross-origin with credentials: `crossorigin="use-credentials"` with `mode:"cors", credentials:"include"`.
  - Cross-origin without credentials: `crossorigin="anonymous"` with `mode:"cors"` and default credentials.
  - Rule: the origin, the `crossorigin` attribute, `mode` and `credentials` must all agree. — [nawfelbgh, "Preload As Fetch, In Practice" (2026)](https://nawfelbgh.github.io/blog/preload-as-fetch-in-practice)
- Browser differences in the same article:
  - Chrome does not reuse a same-origin preload when fetch() uses default credentials, and it reuses preloads even when fetch() adds custom headers.
  - Firefox reuses the preload for custom-header fetches only if the response is cacheable. Otherwise it waits for the preload and then sends a second request.
  - Safari ignores preloads for fetches with custom headers, and never reuses a same-origin preload that carries a `crossorigin` attribute.
  - The article did not test `no-store` / `no-cache`. — [nawfelbgh (2026)](https://nawfelbgh.github.io/blog/preload-as-fetch-in-practice)
- Historical WebKit bug: a preload as=fetch JSON was downloaded again by fetch() because request headers differed. The workaround was `credentials:'include', mode:'no-cors'`. (2022, may be outdated.) — [WebKit bug 236009](https://bugs.webkit.org/show_bug.cgi?id=236009)
- Spec design: preloads go into a per-document preload store. A later fetch whose URL and CORS mode match consumes that response, which is stored "regardless of cache or errors". Whether no-store responses are included was raised as an open question in the WHATWG discussion. Blink's memory cache (separate from the preload cache) uses different matching criteria, e.g. `no-store`. — [WHATWG discussion (N. Rosenthal, 2021–22)](https://lists.w3.org/Archives/Public/public-webapps-github/2021Oct/1197.html)

**fetchpriority / priority hints**
- `fetchpriority` attribute and `fetch(url,{priority})` are Baseline since Firefox 132 (2024-10-29). Chrome and Safari had shipped earlier. — [web.dev Fetch Priority](https://web.dev/articles/fetch-priority); [web-features explorer](https://web-platform-dx.github.io/web-features-explorer/features/fetch-priority)
- Default fetch() priority differs by browser. web.dev says fetch() is "High" by default in Chrome. Mozilla's scheduling doc lists Fetch as normal base priority, adjusted by fetchpriority. (Mozilla doc is labeled a draft.) — [web.dev](https://web.dev/articles/fetch-priority); [Firefox network prioritization](https://firefox-source-docs.mozilla.org/networking/http/prioritization.html)

**103 Early Hints**
- Cloudflare caches `Link: rel=preload|preconnect` headers from HTML responses and emits them as a 103 "ahead of a main response". Constraints:
  - Status must be 200/301/302.
  - The URI must end in .html/.htm/.php or have no extension.
  - Entries are keyed by URI, ignoring the query string.
  - HTTP/2 and HTTP/3 only.
  - Available on all plans, including Free.
  - "Cloudflare will not send a 103 response if the main response header is already available."
  - "Early Hints responses may be emitted before reaching the origin server or Worker." — [Cloudflare Early Hints docs](https://developers.cloudflare.com/cache/advanced-configuration/early-hints/)
- Browser support:
  - Chrome/Edge: preconnect and preload.
  - Firefox: preconnect from 120, preload from 123.
  - Safari: preconnect from 17, preload not supported. — [Chrome for Developers, Early Hints](https://developer.chrome.com/docs/web-platform/early-hints)
- Browsers process only the first 103, discard it on a cross-origin redirect, and most limit 103 to HTTP/2+. — [MDN 103](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/103)
- The Workers static-assets header docs do not mention Early Hints or Link headers. Cloudflare publishes a Workers "103 Early Hints" example. — [Workers static assets headers](https://developers.cloudflare.com/workers/static-assets/headers/); [Workers example](https://developers.cloudflare.com/workers/examples/103-early-hints)

**HTTP/3 and 0-RTT on Cloudflare**
- "By default, 0-RTT Connection Resumption is not enabled". It is a zone setting (`0rtt` on/off) under Speed > Settings > Protocol Optimization. Cloudflare adds `Early-Data: 1` toward the origin. — [Cloudflare 0-RTT docs](https://developers.cloudflare.com/speed/optimization/protocol/0-rtt-connection-resumption/)
- A 2019 blog said 0-RTT is offered automatically when TLS 1.3/QUIC is on. Current docs don't confirm how this interacts with the toggle. — [Cloudflare blog 2019](https://blog.cloudflare.com/even-faster-connection-establishment-with-quic-0-rtt-resumption)
- Alex Russell's 2026 budgets assume two TLS connections. Four connections cut the 3-second budget from 2.0 to 1.5 MiB. He recommends HTTP/2 or HTTP/3 and consolidating connections. — [Infrequently Noted, Performance Inequality Gap 2026](https://infrequently.org/2025/11/performance-inequality-gap-2026/)

### Inferences
- **Make stations.json start at HTML parse time.** Today its fetch starts only after the 163 KB bundle downloads, parses and executes. A same-origin `<link rel=preload href=/stations.json as=fetch fetchpriority=high>` in `<head>` removes that serial wait.
  - On a 9 Mbps / 100 ms link, 163 KB br is about 150 ms of transfer plus RTTs. Parse/exec on an A24-class phone is likely hundreds of ms. That much time is saved, minus contention.
  - Same-origin rule: no `crossorigin` attribute on the link. Per the 2026 matrix, the reliable consumer for all three engines is `fetch(url,{credentials:'include', mode:'no-cors'})`. But `no-cors` gives an opaque response that can't be read in JS. For a same-origin URL, the fetch spec treats same-origin requests as basic (readable) even in no-cors mode — general knowledge, not verified in this session.
  - Verify in DevTools that no "preload not used" warning appears and that there is only one request.
- **Do not rely on preload reuse with `no-store` until tested in all three engines.** The open spec question and the Firefox "cacheable only" behaviour (for custom-header fetches) are reasons to drop `no-store` anyway (see §2).
- **Early Hints gain is likely small here.** Workers static-assets HTML is served from the edge with tiny server think-time, and Cloudflare won't send a 103 if the main response headers are already available. Gains also only reach Chromium/Firefox for preload. Inline preload tags in the HTML give most of the benefit across all browsers.
- **Avoid a separate origin for data or fonts**, to keep to one connection.
- **Consider modulepreload** if the bundle is ever split into an entry plus chunks.
- **Turning on 0-RTT is a cheap repeat-visit win**, because GET for static assets is idempotent.

### Gaps
- No primary source found on whether Cloudflare's Early Hints cache works for HTML served by Workers static assets (no `run_worker_first`) on a custom domain. It needs a `curl -v --http2` test against strayhum.com.
- No authoritative test of `<link rel=preload as=fetch>` reuse when the response is `Cache-Control: no-store` in Safari/Firefox (2025–26).

---

## 2. HTTP caching for a per-deploy dataset that carries a per-visitor header

### Takeaway
`no-store` throws away all repeat-visit caching and makes preload reuse fragile. Industry practice is either:
- a content-hashed, immutable URL (`stations.<hash>.json`, `max-age=31536000, immutable`), named from index.html; or
- the Workers static assets default (`public, max-age=0, must-revalidate` + strong ETag = file hash), which turns repeat visits into a ~0-byte 304.

Move the per-visitor region signal off the cached dataset: inline it into HTML via the Worker, use a cookie, or call a tiny separate endpoint. Otherwise send it on both 200 and 304, because RFC 9111 updates stored headers from the 304.

### Cited Findings
- RFC 9111 §5.2.2.5 `no-store`: a cache "MUST NOT store any part of either the immediate request or the response" (applies to private and shared caches). — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- RFC 9111 §5.2.2.4 `no-cache`: the response "MUST NOT be used to satisfy any other request without forwarding it for validation". It can still be stored. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- RFC 9111 §4.3.4 and §3.2: on a 304 that matches a strong validator, "the cache MUST update its header fields with the header fields provided in the 304". New header values replace stored ones, except Content-Length and a few other excluded fields. So a per-visitor header returned on the 304 freshens the stored copy. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- RFC 9111 §5.2.2.2 `must-revalidate`: once stale, the response must not be reused until validated. — [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)
- Workers static assets defaults:
  - `Cache-Control: public, max-age=0, must-revalidate` when the request has no Authorization or Range header.
  - ETag "is a hash of the static asset file", which browsers send back as `If-None-Match` "without needing to re-download the entire file in the case of a match".
  - Revalidation "does not keep related requests on one version", so version skew is possible.
  - `_headers` (max 100 rules, 2,000 chars/line) overrides defaults, but does not apply to responses generated by Worker code (including `run_worker_first`). Those headers must be set in the Worker's Response. Repeated headers are joined with commas, which "breaks" Cache-Control.
  - CF-Cache-Status on assets is "probabilistic". — [Cloudflare Workers static assets: headers](https://developers.cloudflare.com/workers/static-assets/headers/)
- bfcache: Chrome now lets `no-store` *pages* into bfcache in limited cases (rolled out to 100% around March–April 2025). But a page whose fetch/XHR returns `no-store` is evicted, and the timeout for these pages drops to 3 minutes. Other browsers may still block bfcache for `no-store`. — [Chrome for Developers, bfcache for CCNS (updated 2025-09-09)](https://developer.chrome.com/docs/web-platform/bfcache-ccns)
- Service workers:
  - A SW that handles fetch events must boot before it can answer, which happens "when the user navigates to your site from a fresh tab, or another site". Navigation preload starts the network request during boot.
  - A precached app shell serves navigations without network latency. — [web.dev navigation preload](https://web.dev/blog/navigation-preload); [Workbox navigation preload](https://developer.chrome.com/docs/workbox/navigation-preload)

### Inferences
- **Recommended shape for strayhum:**
  - The Worker serves index.html (or uses HTMLRewriter) and injects the region flag inline, e.g. `<meta name=region content=cn>` or a `data-` attribute. index.html stays `no-cache`. This adds no round trip and keeps the dataset fully cacheable and shareable at the edge.
  - Build emits `stations.<contenthash>.json`, and index.html preloads that exact URL. Serve it `public, max-age=31536000, immutable`.
  - Repeat visits then cost 0 RTT for data. After a deploy, the new hash forces a full new download, unless delta compression is used (§3).
- **If the URL must stay fixed:** use `no-cache` (or the static-assets default) plus the strong ETag. Per §4.3.4, make sure the Worker also emits the region header on 304 responses, or the browser keeps the stale value.
- **`private` alone would still allow browser caching.** The cost today comes from `no-store`.
- **`no-store` on the JSON fetch likely blocks bfcache in Chrome** (fetch returning no-store evicts the page), so a back-navigation re-runs the whole boot.
- **A service worker adds no first-visit speed and adds install-time work.** Its value is repeat visits and offline use. With immutable hashed URLs, the HTTP cache already gives most of the repeat-visit gain. A SW is mainly worth it to precache stations.json after first interaction, or to read cached data while the network races. Even then the SW boot cost on cold navigations is an argument against intercepting the HTML.

### Gaps
- Whether Workers static assets return a weak or strong ETag after edge compression, and whether `If-None-Match` revalidation hits the edge cache or the asset store, is undocumented in the fetched page.
- No quantitative source on SW first-visit overhead (precache bandwidth contention) was found.

---

## 3. Compression: edge brotli vs pre-compressed brotli-11, zstd, Compression Dictionary Transport

### Takeaway
The edge compressor picks the encoding and is tuned for speed, not maximum ratio. Brotli-11 is typically a few percent to ~15% smaller than fast-level brotli on JSON (unmeasured here). Zstd is now in all three engines, but Safari only on OS 26.3+, and it is not smaller than brotli-11. Compression Dictionary Transport (RFC 9842) is the frontier for "delta between deploys":
- browsers: Chrome/Edge 130+ and Firefox 147+ (conflicting data); not Safari;
- Cloudflare: passthrough-only beta from 2026-04-30, so the origin must generate dcb/dcz. Workers static assets cannot do this out of the box.

### Cited Findings
- Cloudflare edge compression:
  - Supports gzip, brotli and zstd. "Free Plan: Content is compressed by default using Zstandard". Pro/Business default to Brotli, Enterprise to Gzip.
  - Only 200 (and 403/404) responses are compressed. JSON is in the compressed types list.
  - Origin compression is kept only if the origin sends `content-encoding`, the client supports it, and no body-modifying feature is on.
  - `cache-control: no-transform` from the origin stops Cloudflare altering compression. — [Cloudflare content compression](https://developers.cloudflare.com/speed/optimization/content/brotli/content-compression/)
- Compression Rules can set zstd/brotli/gzip/auto preference. zstd is labeled Beta, with fallback to brotli/gzip. — [Cloudflare Compression Rules settings](https://developers.cloudflare.com/rules/compression-rules/settings/); [Enable Zstandard](https://developers.cloudflare.com/rules/compression-rules/examples/enable-zstandard/)
- Levels (older sources, may be outdated):
  - Cloudflare historically used brotli level 4 at the edge.
  - It passes through origin brotli-11 at the same level. — [Cloudflare blog "This is Brotli from origin" (2023)](https://blog.cloudflare.com/this-is-brotli-from-origin/)
  - A cache-transcoding prototype used zstd level 3. — [Cloudflare blog cache transcoding](https://blog.cloudflare.com/cache-transcoding/)
- zstd browser support:
  - Chrome 123+ and Firefox 126+.
  - Safari 26.3 (Feb 2026) on iOS/iPadOS/visionOS 26.3 and macOS Tahoe only, because it comes from the OS networking stack. caniuse marks Safari "partial". — [WebKit, Safari 26.3 features](https://webkit.org/blog/17798/webkit-features-for-safari-26-3/); [caniuse zstd](https://caniuse.com/zstd)
- Compression Dictionary Transport:
  - RFC 9842 (Sept 2025; editors P. Meenan/Google, Y. Weiss/Shopify).
  - A previous version of a resource can be the dictionary for the new one, "significantly smaller responses than what can be achieved by compression alone". — [RFC 9842](https://datatracker.ietf.org/doc/html/rfc9842); [Chrome blog](https://developer.chrome.com/blog/shared-dictionary-compression)
- Google Search reported a 23% average HTML size reduction vs plain brotli (rolled out spring 2025). This is an HTML case, not JSON. — [Chrome blog, Improving Google Search with Compression Dictionaries](https://developer.chrome.com/blog/search-compression-dictionaries)
- Browser support:
  - Chrome/Edge 130+.
  - Firefox: Mozilla's bug lists 147 as the release, but beta decode bugs and a temporary disable followed, and caniuse still shows "not supported". This is a conflict.
  - Safari: not supported. MDN: not Baseline. — [Mozilla bug 2003541](https://bugzilla.mozilla.org/show_bug.cgi?id=2003541); [caniuse](https://caniuse.com/wf-compression-dictionary-transport); [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression_dictionary_transport)
- Cloudflare shared dictionaries:
  - Open beta (passthrough) on all plans from 2026-04-30.
  - Cloudflare forwards `Use-As-Dictionary` / `Available-Dictionary` and dcb/dcz "without modifying or recompressing them". "The work of creating dictionaries and compressing new responses against them happens at your origin". Implementation options listed are reverse proxies (NGINX, Caddy) and app middleware.
  - The origin must send `Vary: Accept-Encoding, Available-Dictionary`. The cache stores each delta variant.
  - HTTPS-only, same-origin dictionaries. Incompatible with Version Management. Body-modifying features don't work on deltas. — [Cloudflare shared dictionaries docs](https://developers.cloudflare.com/speed/optimization/content/shared-dictionaries/); [changelog 2026-04-30](https://developers.cloudflare.com/changelog/post/2026-04-30-shared-dictionaries-passthrough-beta/); [Cloudflare blog](https://blog.cloudflare.com/shared-dictionaries)

### Inferences
- **On the Free plan, visitors with zstd support may be getting zstd at an unknown, speed-oriented level instead of a pre-compressed brotli-11 file.** Measure what strayhum.com actually serves today (`curl -H 'Accept-Encoding: br, zstd'`). If it is not brotli-11-sized, there are two options:
  - A Worker returns pre-compressed brotli-11 bytes with `Content-Encoding: br` (and possibly `no-transform`), served only when the client accepts br.
  - Make the data itself smaller (§4), which helps every encoding.
- **Delta updates via dcb/dcz would need a Worker** (`run_worker_first` for the JSON path) that:
  - stores the previous N versions;
  - precomputes `brotli --dictionary` / `zstd --patch-from` deltas at build time;
  - selects one by the `Available-Dictionary` hash.

  This is feasible but complex, it is beta, and it only benefits Chromium (and maybe Firefox) repeat visitors after a deploy. It is lower priority than immutable hashed URLs plus a smaller critical subset.

### Gaps
- No current Cloudflare documentation of the brotli/zstd level used at the edge for visitor responses.
- No documentation on whether Workers static assets store or serve pre-compressed variants.
- No published JSON-specific Compression Dictionary delta numbers found.

---

## 4. Data format and loading strategy for ~15k records (JSON vs columnar vs binary; worker parsing; streaming; critical subset)

### Takeaway
For 15k rows the bottleneck on a low-end phone is usually object materialisation plus whatever the app does per record, not `JSON.parse` itself. The highest-leverage moves:
- **Ship a tiny critical subset first.** The 20 opening stations plus whatever the first frame needs; inline it or make it a ~2–5 KB file.
- **Make the full catalog columnar.** Numeric columns (lat/lon/kbps/tz/precision) as typed arrays, strings deduplicated through dictionaries (country, genre, tz, city). Decode in a Web Worker and transfer ArrayBuffers, which is size-independent.

Binary formats beat JSON in browsers in a 2025 benchmark, but MessagePack/CBOR were among the slowest, and FlatBuffers only wins for partial reads.

### Cited Findings
- `JSON.parse` of data is ~1.7x faster to parse/compile/execute than an equivalent JS object literal in all major engines, for objects ≥10 kB. — [V8 blog, The cost of JavaScript in 2019](https://v8.dev/blog/cost-of-javascript-2019) (older; still the standard reference)
- On Reddit's JS, a median phone (Moto G4) takes 3–4x longer to execute than a Pixel 3, and a low-end Alcatel 1X more than 6x. — [V8 blog 2019](https://v8.dev/blog/cost-of-javascript-2019) (older device generation)
- Browser benchmark (2025-04-23):
  - Data: 1M Citibike trips, ~340 MB JSON, string-heavy, materialised to plain JS objects incl. Dates.
  - "JSON was once faster than alternatives in browsers but no longer is". Avro (avsc master), Bebop and Protobuf beat JSON. Protobuf.js was slow by default because of string decoding (the author submitted a fix).
  - FlatBuffers suits partial/lazy reads but was slower when materialising full objects.
  - MessagePack and CBOR were "among the slowest". Cap'n Proto is not recommended.
  - Compression "nearly erases size differences", but the browser still processes more bytes.
  - Browser/device not stated; results only in charts. — [Adam Faulkner, "Binary formats are better than JSON in browsers"](https://adamfaulkner.github.io/binary_formats_are_better_than_json_in_browsers.html)
- Worker transfer costs (2019, older but still cited):
  - postMessage structured-clone cost is roughly proportional to payload size. Up to ~100 KiB fits a 100 ms response budget and ~10 KiB a 16 ms frame budget, even on the slowest devices tested.
  - Transferring an ArrayBuffer is "extremely fast and independent of the size", but needs a custom binary layout.
  - Manually JSON.stringify-ing around postMessage gave no clear win. — [Surma, "Is postMessage slow?"](https://surma.dev/things/is-postmessage-slow/)
- Streaming/incremental parsing: loaders.gl offers `parseInBatches` and an NDJSON batch loader that "can parse incrementally from a stream of data as it arrives and emit 'batches'", avoiding long blocking on big tabular files. It integrates with deck.gl. — [loaders.gl docs](https://github.com/visgl/loaders.gl/blob/3.3-release/docs/README.md) (3.x docs; check current API)
- Radio Garden (closest analogue):
  - Built on a WebGL globe (a CesiumJS showcase in 2019), with ~40,000 stations by 2024.
  - No public engineering write-up on its data loading was found. — [Cesium blog](https://cesium.com/blog/2019/07/19/radio-garden/); [Wikipedia](https://en.wikipedia.org/wiki/Radio_Garden)

### Inferences
- **Critical subset first** (strongest recommendation, by first-principles timing). "Drop the needle" needs one of 20 opening stations.
  - Inline those 20 records (~3 KB) into index.html, or a hashed `opening.<hash>.json` preloaded at high priority.
  - This decouples first sound from the 900 KB download. Even at 9 Mbps, 900 KB takes ~0.8 s of pure transfer. At the 5 Mbps "ambitious" profile it takes ~1.5 s, plus parse.
  - The full catalog then loads at `fetchpriority=low` or after first paint, and the vinyl's 15k points fade in when ready.
  - This mirrors how tiled maps (vector tiles), deck.gl/loaders.gl batches and globes load: visible/needed data first, the rest progressively. No product-specific write-up was found to cite.
- **Columnar plus string dictionaries cuts both wire size and decode work** (projected, not measured):
  - The UUID id is ~36 chars × 15k ≈ 550 KB raw and nearly incompressible. Replace it with a row index plus a separate lazy id table if ids are only needed at play/share time.
  - lat/lon as Float32Array (or quantised Int16/Int32) gives 8 bytes/row ≈ 120 KB raw. Those values can feed WebGL BufferGeometry directly, with no per-record JS objects.
  - Stream URLs are the largest unique strings. Load them lazily on demand, either per station or in region/hash-bucket shards. They are not needed to draw the record.
- **Parse in a Worker only if the result is transferable.** Typed arrays and ArrayBuffers are cheap to transfer. Cloning 15k JS objects back to the main thread can cost as much as parsing them there (Surma's size-proportional finding).
- **NDJSON / streaming** lets geometry build incrementally while bytes arrive, but adds per-line overhead. With a critical-subset design it matters less.

### Gaps
- No published benchmark found that measures ~15k-row catalogs on mid/low-end Android across JSON vs columnar JSON vs Arrow vs Protobuf with decode times. The report should recommend measuring on an A24-class device.
- No primary-source documentation of Mapbox/MapLibre, Google Earth web or Observable data-loading internals was fetched in this session.

---

## 5. Not losing early user taps (event replay, input buffering, iOS audio activation)

### Takeaway
The proven pattern, used by Google's Wiz/jsaction and Angular `withEventReplay`, is a tiny inline listener at the document root that queues events until the app is ready and then replays them. For audio on iOS, the tap handler must synchronously create/resume the AudioContext (or call `play()` on a media element) inside the gesture, before any `await`/fetch. So the inline early-tap handler should unlock audio immediately, even if the station URL arrives later.

### Cited Findings
- Angular Event Dispatch (from Google's Wiz/JSAction):
  - When enabled, JSAction listens at the application root and holds bubbling events until hydration completes, then replays them.
  - Events are no longer dropped, but the app still must hydrate before responding. — [Angular blog, Event Dispatch in Angular](https://blog.angular.io/event-dispatch-in-angular-89d868d2351c)
- `provideClientHydration(withEventReplay())`: "all captured events are replayed and relevant event listeners are executed once the application is hydrated". It supports native events like click, mouseover and focusin. — [angular.dev withEventReplay](https://angular.dev/api/platform-browser/withEventReplay); [angular.dev hydration guide](https://angular.dev/guide/hydration)
- iOS/WebKit audio:
  - Starting audio inside an XHR onload handler fails because it is not a user gesture (`userGestureRequiredForAudioStart`).
  - A WebKit maintainer says `resume()` can be called on its own during a gesture, and the context also starts when the first node is connected.
  - `touchstart` is reported as not qualifying. `touchend` and `pointerup` (non-mouse) do qualify.
  - Contexts can go silent after backgrounding or interruption. Workaround: suspend/resume on `visibilitychange`. (Mixed-age WebKit bugs and forum posts.) — [WebKit bug 177292 and related](https://bugs.webkit.org/show_bug.cgi?id=177292); [Apple dev forums](https://developer.apple.com/forums/thread/23499); [gist: unlock Web Audio on iOS](https://gist.github.com/kus/3f01d60569eeadefe3a1)

### Inferences
- **Pattern for strayhum:** an inline `<script>` in index.html (a few hundred bytes, runs before the bundle) registers `pointerup`/`click` on the needle button. On tap it:
  1. creates/resumes an `AudioContext` and/or calls `play()` on a pre-created `<audio>` element (muted or silent source), to capture user activation synchronously;
  2. records the intent in a global queue (`window.__queued = [{type:'drop', t}]`);
  3. shows immediate visual feedback (pressed state / needle-lowering CSS animation), so the tap is acknowledged within the INP budget.

  When the module boots it drains the queue, sets `audio.src` to the chosen opening station, and plays on the already-unlocked element/context.
- **Why playback after an async fetch can work on iOS:** an `<audio>` element that has been `play()`-ed once inside a gesture can generally be re-pointed and played later without a new gesture. This is commonly reported but not verified against current WebKit documentation in this session, so test on iOS 18/26 Safari.
- **Do not wait for stations.json inside the tap handler.** If the 20 opening stations are inline, the handler can set `src` synchronously in the gesture, which is the most robust option on iOS.

### Gaps
- No authoritative current (2025–26) WebKit documentation on how long transient activation lasts for media playback after an async gap, or on re-using an unlocked `<audio>` element.
- The HTML "user activation v2" transient-activation duration (Chrome ~5 s) was not verified in this session.

---

## 6. Main-thread budget on mid-range Android (RAIL, INP, long tasks, code-splitting three.js, shader compile)

### Takeaway
- **Targets:** INP ≤200 ms at p75, with long tasks defined as >50 ms. Break boot work (parsing, geometry build, shader compile) into chunks with `scheduler.yield()` (Chrome 129+, Firefox 142+, not Safari, so fall back to `setTimeout`).
- **Shaders:** three.js `compileAsync` plus `KHR_parallel_shader_compile` (Chromium yes, Firefox no, Safari unreliable) can compile programs off the critical path before first use. Shader compile still janks on ANGLE/Safari, so warm up shaders behind a static first frame or the loading animation.

### Cited Findings
- web.dev "Optimize long tasks" (updated 2024-12-19) recommends yielding with `await scheduler.yield()` between user-visible work and deferred work. — [web.dev Optimize long tasks](https://web.dev/articles/optimize-long-tasks)
- `scheduler.yield()` continuations are queued ahead of other pending tasks, unlike setTimeout/postTask. Support: Chrome 129, Edge 129, Firefox 142, Safari not supported. Fall back to a `setTimeout(0)` promise. — [Chrome for Developers, Use scheduler.yield()](https://developer.chrome.com/blog/use-scheduler-yield)
- Thresholds: long task >50 ms. INP "good" ≤200 ms at p75 of page loads in CrUX. (Exact web.dev wording not re-verified; from secondary guides.) — [web.dev optimize long tasks](https://web.dev/articles/optimize-long-tasks); [SitePoint CWV 2026](https://www.sitepoint.com/core-web-vitals-2026-fix-interaction-to-next-paint/)
- V8 can stream and parse scripts on a background thread once ≥30 kB has arrived, and finishes "a few milliseconds after the last script bytes download". Long tasks delay interactivity, so split them. — [V8 cost of JS 2019](https://v8.dev/blog/cost-of-javascript-2019)
- `KHR_parallel_shader_compile` allows non-blocking polling of `COMPLETION_STATUS_KHR`. It is not Baseline (Chromium yes; Firefox not supported per caniuse). A WebKit bug reports the extension advertised but compilation still blocking. ANGLE devs said avoiding a stall in `linkProgram` is "too difficult". — [MDN KHR_parallel_shader_compile](https://developer.mozilla.org/docs/Web/API/KHR_parallel_shader_compile); [caniuse](https://caniuse.com/wf-khr-parallel-shader-compile); [WebKit bug 251514](https://www2.webkit.org/show_bug.cgi?id=251514); [Khronos public_webgl list 2019](https://www.khronos.org/webgl/public-mailing-list/public_webgl/1905/msg00014.php)
- three.js `compileAsync(object, camera, scene?)` returns a promise. When the extension is present it polls for completion before first use. A 2019 test reported reduced frame drops on startup. — [three.js PR #19752](https://github.com/mrdoob/three.js/pull/19752); [Khronos list](https://www.khronos.org/webgl/public-mailing-list/public_webgl/1905/msg00014.php)

### Inferences
- **Boot sequence on the main thread, each step in its own task, separated by yields:**
  1. Parse the critical subset and render a static or minimal first frame.
  2. Call `renderer.compileAsync(scene, camera)`.
  3. Build geometry from typed arrays received from the worker.
- **Postprocessing and non-first-frame features (e.g. bloom passes, search UI)** can go in dynamic `import()` chunks loaded after the first frame, with modulepreload hints.
- **Use the A24-class device as the test target**, since three.js core alone is ~150 KB min+gz (general knowledge, unverified here) and dominates the JS bytes.

### Gaps
- No 2025–26 published measurements of shader compile time on mid-range Android/iOS for three.js materials.
- No authoritative three.js r16x–r17x documentation fetched on the current `compileAsync` behaviour on Safari.

---

## 7. Performance budgets and "industry-best" targets for this page

### Takeaway
Alex Russell's 2026 budget is the strictest widely cited standard:
- **Reference:** Samsung Galaxy A24 4G-class phone (~$250) on 9 Mbps down / 3 Mbps up / 100 ms RTT (5/1/100 for ambitious global firms).
- **3-second interactive target:** ≤1.2 MiB critical-path total if JS-heavy (≤0.62 MiB JS), ≤2.0 MiB if JS-light.
- **5-second target:** ≤2.3 / 3.7 MiB.

strayhum's critical path today (163 KB JS + 900 KB JSON + fonts, all brotli) sits near the 3-second JS-heavy budget. Moving the catalog off the critical path brings it well inside "best in class".

### Cited Findings
- Reference device: Samsung Galaxy A24 4G or equivalents (A16 4G, A07 4G, Redmi Note 13 Pro 4G), $250 vs the $353 global ASP. Low-end laptop ≤$250. — [Infrequently Noted, The Performance Inequality Gap, 2026 (2025-11-24)](https://infrequently.org/2025/11/performance-inequality-gap-2026/)
- Network: 9 Mbps down, 3 Mbps up, 100 ms RTT, with 5/1/100 for "global or ambitious firms". — [same](https://infrequently.org/2025/11/performance-inequality-gap-2026/)
- Critical-path budgets (wire size, 2 TLS connections):

  | Target | Style | Total | JS | Other |
  |---|---|---|---|---|
  | 3 s | JS-light (15% JS) | 2.0 MiB | 0.3 | 1.7 |
  | 3 s | JS-heavy (50% JS) | 1.2 MiB | 0.62 | 0.62 |
  | 5 s | JS-light | 3.7 MiB | 0.57 | 3.2 |
  | 5 s | JS-heavy | 2.3 MiB | 1.15 | 1.15 |

  With 4 connections, the 3-second budget drops to 1.5 MiB / 935 KiB. Budgets are "extremely generous". Services trying to scale should anchor on P90/P95, not P75. — [same](https://infrequently.org/2025/11/performance-inequality-gap-2026/)
- Earlier editions: the 2023 edition gave ~150 KiB HTML/CSS/fonts plus ~300–350 KiB gzipped JS for P75. The 2017 edition gave a ~$200 Android on 400 Kbps / 400 ms RTT with TTI <5 s. — [Infrequently Noted series](https://infrequently.org/series/performance-inequality/)
- INP "good" ≤200 ms at p75 (CrUX). Long task >50 ms. — see §6 sources

### Inferences
- **Proposed "industry-best" targets for strayhum** (derived from the above, not taken from any single source), on an A24-class phone at 9/3/100 ms, cold cache, p75:

  | Milestone | Target |
  |---|---|
  | Needle button visible and tappable (inline handler armed) | ≤1.0 s |
  | First sound after tap | ≤1.5–2.0 s from navigation, or ≤1 s from tap if HTML is loaded (dominated by the radio stream's own startup) |
  | Full 15k-station vinyl interactive | ≤3 s (Russell's 3 s JS-heavy budget) |
  | INP | ≤200 ms; no single boot task >50 ms after the first frame |
  | Critical-path bytes before first sound (HTML + JS + fonts + opening subset) | ≤~300 KB br |
  | Repeat visit | 0 bytes for unchanged JSON/JS (immutable hashed URLs), 304-only HTML |

- **Arithmetic check at 9 Mbps:**
  - 163 KB JS + 900 KB JSON ≈ 1.06 MB ≈ 0.95 s pure transfer, plus ≥3–4 RTTs (DNS/TCP/TLS/HTML, then the serialised JS, then JSON) ≈ 0.4 s, plus parse/geometry on the A24.
  - Hitting 3 s for full interactivity is plausible only if the JSON request starts in parallel with the JS (preload) and decode is cheap (columnar/typed arrays).
  - At 5 Mbps the JSON alone is ~1.5 s, which is the strongest argument for the critical-subset split.

### Gaps
- The HTTP Archive Web Almanac 2024/2025 performance, compression and caching chapters were not fetched in this session, so there are no ecosystem-wide percentile statistics (e.g. median JSON size, brotli adoption, cache TTL distributions).
- No source found that gives Lighthouse's current (v12/v13) mobile scoring thresholds for LCP/TBT. Commonly cited values are LCP ≤2.5 s and TBT ≤200 ms, but these were not verified here.
