# Web live-audio time-to-first-audio (TTFA): best practices and benchmarks for strayhum.com

Scope note: research done 2026-12-06 with ~21 search/fetch calls. Many primary numbers in this field are old (2010-2019). Each item below is labelled with its date where it matters. "Inference" items are my reasoning from the cited facts, not sourced claims.

## 1. Benchmarks: what leading products achieve, and how startup delay relates to abandonment

### Takeaway
There are almost no published, current TTFA numbers for music or radio apps. The figures that do exist come from three places. Spotify's 2010 paper gives a 265 ms median. Triton Digital, which runs a large radio CDN, says "1-2 s is realistic; worry above 2-3 s". Video-industry research puts the abandonment threshold at about 2 s, with roughly +5.8 % abandonment for each extra second. strayhum's measured 1-2 s network startup is therefore at industry norm for radio. Its perceived first audio is much later, about 3.4-3.7 s for the crackle and about 5 s for audible music, which is well beyond every benchmark.

### Cited Findings
- **Spotify (2010, old):** median playback latency was 265 ms, cached tracks included. Only 8.8 % of the music data played came from Spotify's servers. Source: [Kreitz & Niemelä, IEEE P2P'10](https://www.csc.kth.se/~gkreitz/spotify-p2p10/kreitz-spotify-p2p10.pdf), [project page](https://www.csc.kth.se/~gkreitz/spotify-p2p10).
- **Spotify percentiles (2010 data, measured 23-29 March 2010):** 75th percentile 515 ms, 90th percentile 1047 ms, under 1 % of playbacks stuttered. Source: [Kreitz presentations](https://www.csc.kth.se/~gkreitz/spotify).
- **Spotify talk:** "on average, the human notion of 'instantly' is 200 ms". This is the design target Spotify engineers quoted. Source: [Ricardo Santos, Spotify talk (Codebits slides)](https://www.slideshare.net/slideshow/codebits/5756482).
- **Spotify today (unofficial):** a third-party blog says Spotify streams tracks in segments of a few seconds and prefetches the first chunk of the next queued track. This is secondary and unverified. Source: [rishijeet blog](https://rishijeet.github.io/blog/how-spotify-works/).
- **Triton Digital** (StreamTheWorld, the CDN behind many US/AU commercial stations):
  - "Realistically" expect 1-2 s total start time across the five startup steps.
  - "Consistent delays over 2-3 seconds" warrant investigation.
  - Steps 2-4 (profile enrichment, ad selection, pre-roll stitching) are usually fast but "can take about one second".
  - The player buffer is "typically a few seconds", downloaded "in an initial burst".
  - Latency to the server matters because "HTTPS connections need many round trips", and listeners far from the stations see more delay.
  - Source: [Triton: Why does my stream not start immediately](https://help.tritondigital.com/docs/why-does-my-stream-not-start-immediately-after-i-press-play).
- **Krishnan & Sitaraman (Akamai/UMass, IMC 2012 / ToN 2013, old but still the canonical study):**
  - Viewers start abandoning if a video has not started within 2 s.
  - Each additional second of delay raises abandonment by about 5.8 %.
  - Viewers are less patient with short-form content (news clips) than long-form.
  - The causal claim rests on a quasi-experimental matched design.
  - Source: [paper PDF (UMass)](https://groups.cs.umass.edu/ramesh/wp-content/uploads/sites/3/2019/12/Video-stream-quality-impacts-viewer-behavior-inferring-causality-using-quasi-experimental-designs.pdf), [Akamai copy](https://akamai.com/site/en/documents/technical-publication/video-stream-quality-impacts-viewer-behavior-inferring-causality-using-quasi-experimental-designs-technical-publication.pdf), [ScienceDaily summary](https://www.sciencedaily.com/releases/2012/11/121113134805.htm).
- **Conviva (old):**
  - 2017 average video start time was 4.84 s, 23 % better than 2016. Source: [StreamingMedia on Conviva 2017 year-end report](https://www.streamingmedia.com/Articles/News/Online-Video-News/18-of-Video-Plays-End-in-Failure-Says-Conviva-Year-End-Report-122464.aspx).
  - Q4 2019: Asia had the fastest regional video start time at 2.58 s. Source: [TV Technology](https://www.tvtechnology.com/news/streaming-video-quality-improving-per-conviva) and [NextTV](https://nexttv.com/news/conviva-finds-improvements-in-streaming-video-quality). Both were reached via search summary only.
  - Conviva's own benchmark is the 95th-percentile publisher per country. Source: [Conviva metric docs](https://docs.conviva.ai/vsi-video/metric-dictionary/high-startup-time/).
- **Mux:**
  - Startup Time Score = 8 / (8 + startup_s) × 100, so 400 ms scores 95, 2 s scores 80, 8 s scores 50, and 20 s scores 29.
  - "Score decay accelerates after 500 ms."
  - "Viewers can be impatient and leave in as little as two seconds for certain content types."
  - Network performance and initial rendition selection have the biggest effect on startup.
  - Preload before play only when the media is the page's primary content.
  - Defer secondary content until playback starts.
  - Source: [Mux startup time metric docs](https://www.mux.com/docs/guides/data-startup-time-metric).
- **Wowza QoE benchmarking:** treats a median start of 0-2 s as "green". Source: [Wowza QoE benchmarking](https://wowza.com/docs/quality-of-experience-metrics-benchmarking), via search summary.

### Inferences
- strayhum's own timeline today:
  - The network reaches `playing` at about 1-2 s after the tap.
  - The first sound (the crackle) comes only at 3.4-3.7 s.
  - Music becomes audible at about 3.4 + ~1.5 s ≈ 5 s.
- On the Mux scale, a perceived 5 s scores about 62 and 1.5 s about 84. Under the Krishnan model, the ~3 s of animation and fade beyond the 2 s threshold would correspond to roughly 15-17 % more abandonment, if video behaviour transfers to an art-radio page. That transfer is unproven.
- In short, the biggest lever is the gap between when the stream is ready and when audio is audible. It is not the network.
- strayhum's ambient, "experience" framing may raise user tolerance, like long-form video in Krishnan. That is speculation.

### Gaps
- I found no published TTFA or startup figures for Apple Music, YouTube Music, SoundCloud, TuneIn, Radio Garden, BBC Sounds, iHeartRadio or Radio.net. Their engineering blogs either do not publish such figures or were not found.
- I found no broadcast-standards body guidance (EBU or similar) saying "online radio should start within X s". Triton's 1-2 s / 2-3 s statement is the closest industry figure.
- I found no 2023-2026 Conviva or Akamai startup-time figure. The latest found is Q4 2019.

## 2. Icecast/SHOUTcast startup: burst-on-connect and browser initial buffering

### Takeaway
Icecast servers send a burst of already-buffered audio to every new listener at connect time. The commonly used size is 64 KB, about 4 s at 128 kbps. So a well-configured station can fill the browser's startup buffer in a few round trips instead of in real time. The browser side is opaque: none of the engines documents how much MP3/AAC it buffers before `playing`.

### Cited Findings
- **Icecast `burst-size`:**
  - It is the number of bytes sent to a client at connection time to pre-fill the player buffer.
  - The deprecated `burst-on-connect` was an alias: on meant 64 KB, off meant 0.
  - `queue-size` must be larger than `burst-size`, or listener connections can be aborted.
  - Source: [Icecast 2.4.0 config docs](https://svn.xiph.org/websites/icecast.org/docs/icecast-2.4.0/config-file.html), [Icecast 2.4.1 config docs](https://icecast.org/docs/icecast-2.4.1/config-file.html).
- **Per-mount settings:** `burst-size` and `queue-size` can be set per mount. Source: [Icecast list 2005](https://lists.xiph.org/pipermail/icecast-dev/2005-February/001412.html) (old).
- **Sizing advice (2022):**
  - Size the burst to about bitrate × 2 s of audio, so the player buffer fills on connect.
  - `burst-on-connect` is legacy and "does not do anything if set to 1".
  - Source: [Icecast mailing list, Aug 2022](https://lists.xiph.org/pipermail/icecast/2022-August/015811.html), [follow-up](https://lists.xiph.org/pipermail/icecast/2022-August/015813.html).
- **Triton:** a longer player buffer "is downloaded in an initial burst that takes a few seconds to build". Source: [Triton](https://help.tritondigital.com/docs/why-does-my-stream-not-start-immediately-after-i-press-play).
- **readyState semantics (WHATWG/MDN):**
  - HAVE_FUTURE_DATA means there is enough data to begin playback and play for a short time.
  - HAVE_ENOUGH_DATA is only an estimate.
  - readyState can jump directly from HAVE_METADATA to HAVE_ENOUGH_DATA.
  - Source: [WHATWG media spec](https://html.spec.whatwg.org/multipage/media.html), [MDN HTMLMediaElement](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement).
- **Chromium player:** prerolls until it can signal BUFFERING_HAVE_ENOUGH, so `canplay`/`canplaythrough` fire. Autoplay is attempted when readyState reaches HAVE_ENOUGH_DATA. Source: [Chromium webmediaplayer_impl.cc mirror](https://github.com/endlessm/chromium-browser/blob/master/media/blink/webmediaplayer_impl.cc), [Chromium autoplay.md](https://github.com/chromium/chromium/blob/main/docs/media/autoplay.md).

### Inferences
- **Burst math:**
  - 65,536 B at 128 kbps MP3 is about 4.1 s of audio. At 64 kbps HE-AAC it is about 8 s.
  - So in principle the station hands the browser seconds of audio immediately.
  - The binding constraint is then round trips plus TCP slow start, not the bitrate.
- **Rough slow-start arithmetic for a mainland-China listener** reaching an overseas server at RTT ≈ 220 ms (see Q3/Q7). This is unsourced arithmetic assuming TLS 1.3 and initcwnd 10:
  - DNS: 1 RTT.
  - TCP: 1 RTT.
  - TLS: 1 RTT.
  - HTTP request: 1 RTT to first byte, giving ≈ 0.9 s.
  - Slow start then delivers about 14 → 29 → 58 KB per RTT, so 64 KB arrives about 3 RTT later (≈ 0.65 s).
  - Each HTTP redirect (StreamTheWorld, radio.co, Zeno etc.) adds at least 1 RTT, or 2-3 RTT if it is a new host needing a fresh TLS handshake.
  - With 6.9 % loss, retransmissions can add whole seconds.
  - This explains why "1-2 s from a server" can become 3-5 s on Chinese mobile networks.
- Streams whose servers have the burst disabled (`burst-size` 0) must fill the browser's preroll in real time. That could add several seconds. It is a plausible cause of slow-starting outliers, and is worth measuring per station: bytes received in the first 500 ms ÷ bitrate.
- Listening for `playing` (or `canplay`) is the right signal. `canplaythrough` is meaningless for infinite live streams.

### Gaps
- I found no source giving the actual byte or seconds threshold that Chrome, Safari or Firefox buffer before `playing` for progressive MP3/AAC live streams. This would need source reading or empirical measurement, for example logging `progress` events and bytes received via a Service Worker or fetch tee.
- I found no source on how `preload` (`none`/`metadata`/`auto`) behaves for infinite Icecast streams on mobile Safari or Chrome specifically. From memory, iOS Safari historically ignored `preload` until a user gesture, but I could not verify this.
- I found no published survey of the burst-size distribution across real public Icecast/SHOUTcast servers.

## 3. Connection warm-up: preconnect, speculative connect, redirects, protocols

### Takeaway
Preconnect saves one to three round trips, which is hundreds of ms on high-RTT paths. It has three important caveats:
- It must match the eventual request's credentials mode (`crossorigin` attribute).
- Chrome drops an unused warmed connection after about 10 s.
- WebKit may not honour `crossorigin=anonymous` on preconnect.

Redirect chains in front of streams (Triton/StreamTheWorld) are an extra serial hop that preconnect to the final host cannot remove, unless the resolved URL is cached.

### Cited Findings
- **web.dev on preconnect:**
  - The browser closes any preconnected connection not used within 10 s.
  - Limit preconnects to a few critical origins to avoid bandwidth contention, and use `dns-prefetch` for the rest.
  - Anonymous-mode requests need `crossorigin` on the hint; otherwise only the DNS part is reused.
  - Cross-origin streaming media is an explicit use case: preconnect "reduces the wait to a single round trip".
  - Typical savings are 100-500 ms. DNS alone is 20-120 ms.
  - Source: [web.dev preconnect & dns-prefetch](https://web.dev/articles/preconnect-and-dns-prefetch).
- **Chromium socket pools:** Chromium keeps two separate socket pools keyed by credentials mode, and therefore separate HTTP/2/QUIC connections for credentialed and anonymous requests. Source: [blink-dev intent to ship preconnect (2015, old)](https://groups.google.com/a/chromium.org/g/blink-dev/c/iHlmMCwZiZ8/m/nbqK2tpBPiUJ).
- **Spec wording:** for anonymous mode to a different origin, credentials are false when the connection is obtained. Source: [W3C Resource Hints WD 2019](https://www.w3.org/TR/2019/WD-resource-hints-20190702/).
- **When to use `crossorigin`:** it is needed on `preconnect` when the eventual request is CORS-mode. Source: [CSS Wizardry, 2023](https://raw.githubusercontent.com/csswizardry/csswizardry.github.com/refs/heads/master/_posts/2023-12-09-correctly-configure-preconnections.md).
- **WebKit bug 239119** says `<link rel=preconnect>` always sends credentials and ignores `crossorigin=anonymous`. I did not verify whether it is fixed. Source: [WebKit Bugzilla 239119](https://bugs.webkit.org/show_bug.cgi?id=239119).
- **Triton livestream-redirect:**
  - `playerservices.streamtheworld.com/api/livestream-redirect/<mount>` always answers with a URL redirect.
  - 302 means success; 403 means the mount is not available for the requesting IP (geo-block); 404 means no mount or no MediaGateway.
  - It is recommended for HLS/Shoutcast connections.
  - Source: [Triton livestream redirect docs](https://help.tritondigital.com/docs/livestream-redirect).
- **Triton on start time:** streams without ads "start up nearly instantaneously". Extra player-side steps add delay. HTTPS round trips and distance add delay. Source: [Triton](https://help.tritondigital.com/docs/why-does-my-stream-not-start-immediately-after-i-press-play).

### Inferences
- **Match the credentials pool.** strayhum's first attempt uses `crossOrigin="anonymous"`, so the hint must be `<link rel="preconnect" href="https://stream-host" crossorigin>` to land in the same pool. A hint without `crossorigin` warms the credentialed pool, which only the plain-element fallback would use. On Safari, because of WebKit 239119, the warmed connection may be unusable for the anonymous request.
- **Speculative connect on hover/pointerdown, plus a re-warm loop.** Because warmed connections die after about 10 s, a static `<link>` at page load helps only if the user taps within 10 s. A JS-injected preconnect fired on `pointerdown`/`touchstart`, or when the record UI becomes interactive, re-issued every ~8 s while idle, is more robust.
  - On a tap, `pointerdown` precedes `click` only by the press duration, roughly 50-150 ms on touch. That is unsourced. It is less than one China RTT, so warming at "UI ready" matters more than warming at pointerdown.
- **Cache redirect results.** For redirect-fronted stations, resolve the final URL ahead of time with a background `fetch(url, {method: 'HEAD', redirect: 'follow'})` and `response.url`. This only works if CORS exposes it; HEAD is often unsupported on Icecast. A server-side crawl that stores the resolved host can also do it. Either removes one serial RTT, or more if the redirect crosses hosts.
  - Caveat: Triton redirects may be geo- or load-balanced and short-lived.
- **Protocol.** Public Icecast/SHOUTcast servers almost always speak HTTP/1.1. Many are also plain HTTP, which a secure page cannot use, or use HTTPS with an extra TLS RTT. HTTP/2/3 benefits mostly apply to HLS hosts on CDNs. This is inference; I have no survey source.
- **Prefetch the opening station.** The strongest form of warm-up is to start fetching the opening station's audio before the tap. Chrome allows media loading without a gesture; only *playing with sound* needs one. iOS likely will not buffer before a gesture (unverified). An open Icecast connection costs bitrate continuously (128 kbps ≈ 1 MB/min), so prefetch should start only on a strong intent signal.

### Gaps
- I found no measured data on how much preconnect saves for Icecast specifically, or on how often public radio stream hosts support TLS 1.3, HTTP/2 or 0-RTT.
- I found no current status for WebKit bug 239119.

## 4. HLS startup optimisation (hls.js and native)

### Takeaway
hls.js defaults are tuned for VOD and multi-bitrate video, not single-rendition audio radio. Tune these for startup:
- Start loading earlier with `startFragPrefetch` or `autoStartLoad`.
- Skip the bandwidth test by setting `startLevel`/`testBandwidth`.
- Keep `initialLiveManifestSize` at 1.
- Tighten time-to-first-byte (TTFB) and load timeouts so retries fit inside the owner's fixed 8 s window.

Segment duration bounds the startup cost. Each 6-10 s AAC segment at 64-128 kbps is 50-160 KB and must arrive in full before playback.

### Cited Findings
All from [hls.js docs/API.md (master)](https://raw.githubusercontent.com/video-dev/hls.js/master/docs/API.md):
- **`startFragPrefetch`** (default `false`): "Start prefetching start fragment although media not attached yet."
- **`startLevel`** (default `undefined`) and **`testBandwidth`** (default `true`). Disable the test to use your own estimate or **`abrEwmaDefaultEstimate`** (default 500,000 bit/s).
- **`initialLiveManifestSize`** (default 1): "number of segments needed to start a playback of Live stream."
- **`liveSyncDurationCount`** (default 3 × EXT-X-TARGETDURATION). `liveSyncDuration` is the seconds-based alternative and cannot be combined with the count settings.
- **`maxBufferLength`** (default 30 s) and **`maxMaxBufferLength`** (default 600 s).
- **`lowLatencyMode`** (default `true`): enables LL-HLS part loading.
- **`autoStartLoad`** (default `true`) and **`startPosition`** (default -1).
- **`manifestLoadPolicy` defaults:**
  - `maxTimeToFirstByteMs: Infinity`
  - `maxLoadTimeMs: 20000`
  - `timeoutRetry` 2 retries
  - `errorRetry` 1 retry, 1 s → 8 s backoff
- **`fragLoadPolicy` defaults:**
  - `maxTimeToFirstByteMs: 10000`
  - `maxLoadTimeMs: 120000`
  - `timeoutRetry` 4 retries
  - `errorRetry` 6 retries, 1 s → 8 s backoff
  - The doc's own "fine tuning" sample shows slightly different values; the doc is internally inconsistent.
- **`preferManagedMediaSource`** (default `false`). ManagedMediaSource is used only as a fallback when MediaSource is undefined. This is relevant to iOS 17.1+ Safari, which exposes MMS.
- **Light build:** the only mention found is that `useMediaCapabilities` defaults to `true` except in the light build. The doc page was truncated, so I did not get the full list of what the light build omits.

### Inferences
- **Timeouts exceed the 8 s budget.** The default fragment TTFB timeout (10 s) and manifest load time (20 s) are longer than strayhum's fixed 8 s connection window. A slow first request therefore never gets a retry inside the window. Setting manifest and fragment `maxTimeToFirstByteMs` to about 2-3 s, with one immediate timeout retry, lets hls.js recover from a lost SYN or packet within the window. That is likely common on lossy China paths.
  - This changes hls.js internal timeouts only, not the owner's 8 s.
- **Live-edge position.** `liveSyncDurationCount: 3` starts three target durations behind the live edge. That is fine for radio. Starting closer to the edge (1-2) does not speed up first audio, because only one segment is needed in either case, and it raises stall risk. Leave it, or use a lower value only for LL-HLS.
- **Skip ABR probing.** For audio-only HLS with multiple renditions, `startLevel: 0` (lowest bitrate) or `testBandwidth: false` avoids loading a probe fragment first and makes the first segment smaller.
- **Preload the hls.js chunk.** The dynamic `import()` on first HLS use adds a serial download plus parse: the light build is roughly 100+ KB gzipped (unsourced). On a China mobile path that is easily 0.5-1.5 s. Fire `import()` (or `<link rel=modulepreload>`) during idle time after first paint, or when the user hovers or selects an HLS station.
- **Native HLS on iOS cannot be tuned** in the same way. AVFoundation decides its own buffer. Choosing HLS streams with shorter segments, or preferring the station's Icecast URL on iOS when both exist, is the only lever.
- **Segment duration** directly bounds the startup cost: a 10 s segment must fully download before playback starts. Prefer Icecast/progressive URLs over HLS for the opening station when a station offers both.

### Gaps
- I found no Apple, Mux or JW Player 2022-2026 article with startup numbers specific to audio-only HLS.
- I did not retrieve the full list of features missing from `hls.light`.

## 5. Web Audio and autoplay on mobile: unlocking within the gesture

### Takeaway
All major engines require that playing with sound starts from a user activation. That means calling `play()` and `AudioContext.resume()` synchronously in the tap handler, before any `await`.

Two mobile-specific issues:
- WebKit historically unlocked media per element, so reusing one element is the right pattern.
- Since iOS 17, `navigator.audioSession.type = "playback"` keeps Web Audio audible when the ringer switch is muted. The default session is "ambient", which is silenced by the switch.

The key pattern for "instant on tap" is to unlock everything in the gesture: resume the context, call `play()` on the element (even with no `src` or a tiny silent source), and start an immediate Web Audio sound. Then attach the real stream asynchronously.

### Cited Findings
- **Chrome AudioContext and MEI:**
  - An AudioContext created before a user gesture starts "suspended" and must be resumed after a gesture. A common pattern is to call `resume()` in the click handler, or to create the context on first interaction.
  - Chrome's Media Engagement Index (MEI) can allow autoplay with sound on origins where the user often plays media. You can inspect it at `about://media-engagement`.
  - Source: [Chrome autoplay policy](https://developer.chrome.com/blog/autoplay), [Web Audio, Autoplay Policy and Games](https://developer.chrome.com/blog/web-audio-autoplay?hl=en).
- **WebKit (iOS):**
  - `play()` must directly result from a touchend, click, doubleclick or keydown handler. Calling `play()` from a `canplaythrough` handler does not count.
  - Muted or no-audio video can autoplay.
  - Source: [WebKit "New video policies for iOS" (2016, old but still the base policy)](https://webkit.org/blog/6784/).
- **Per-element unlock (old):** a 2014 WebKit bug comment says `play()` or `load()` must be called from a gesture once per media element. Source: [WebKit bug 134925 (iOS 8 era)](https://bugs.webkit.org/show_bug.cgi?id=134925).
- **Possible iOS 17 relaxation:** a third-party write-up says that from iOS 17, one gesture grants unmuted autoplay to multiple videos. I found no primary WebKit source. Source: [lovemewithoutall blog](https://lovemewithoutall.github.io/it/browser-autoplay-policy-eng/).
- **Async handlers:** WebKit uses gesture tracking to decide whether `play()` is allowed, and asynchronous gesture handlers have caused failures. Source: [WebKit bug 254580](https://onbugs.webkit.org/show_bug.cgi?id=254580).
- **`navigator.audioSession`:**
  - Default type is "ambient", so Web Audio is muted when the phone is muted. Setting `"playback"` since iOS 17 stops the suspension.
  - A background AudioContext suspension bug appeared in iOS 17.0, was fixed in 17.1, and regressed in 17.2-17.3. A workaround was an extra silent `<audio>` element.
  - The `"transient"`/`"transient-solo"` types can silence an HTMLAudioElement.
  - Source: [WebKit bug 237322](https://auto-bugs.webkit.org/show_bug.cgi?id=237322), [WebKit bug 261554](https://bugs.webkit.org/show_bug.cgi?id=261554), [MDN AudioSession.type (experimental)](https://developer.mozilla.org/docs/Web/API/AudioSession/type), [W3C Audio Session spec](https://w3c.github.io/audio-session/).

### Inferences
- **Order of work in the tap handler** (all synchronous, before any `await`):
  1. Set `navigator.audioSession.type = 'playback'` if available.
  2. Call `ctx.resume()`.
  3. Start the immediate feedback sound (a Web Audio buffer source; see Q6).
  4. Call `audio.play()` on the shared element.
  - Do the dynamic `import('hls.js')`, the station lookup and the CORS fallback afterwards.
  - Any `await` before `play()`, for example awaiting the hls.js import, risks losing activation on WebKit.
- **"Instant even while still loading."** If the app is not ready, still do steps 1-3 inside the gesture and queue the stream. The context stays running and the shared element stays unlocked, so the later `play()` succeeds.
- **The CORS fallback should reuse the same element (on iOS).** When the anonymous attempt fails, change `crossOrigin` and `src` on that element. A new element would not inherit the unlock on older iOS.
  - Caution: changing `crossOrigin` after the element has been wired with `createMediaElementSource` cannot "un-taint" the graph. A non-CORS source produces silence through Web Audio in some engines (Chrome outputs zeros for tainted cross-origin media). The fallback path therefore must bypass Web Audio.
  - This is based on spec knowledge, not verified in this session.
- **Muted ringer on iOS.** Without `audioSession.type = 'playback'`, the Web Audio crackle (and possibly the routed stream) can be silent on iPhones with the ringer switch off. That would make first audio never arrive for those users.

### Gaps
- I found no primary source on the current (iOS 18/26) per-element unlock rules.
- I found no Firefox-specific autoplay documentation in this pass. Firefox blocks audible autoplay by default and allows it on user activation; that is from memory, not cited.

## 6. Masking latency with immediate audio feedback, and fade-in curves

### Takeaway
The best practice is an audible and visible response within about 200 ms of the tap: Spotify's "instant" threshold. Then keep a transitional sound running continuously until the stream is ready.
- Radio Garden's version is static that morphs into the station.
- strayhum currently delays its transitional sound (the crackle) by 3.4-3.7 s. Its exponential fade from -80 dB spends about 1.2-1.5 s below audibility, so the fade itself adds perceived delay.

### Cited Findings
- **Spotify's threshold:** "the human notion of 'instantly' is 200 ms". Source: [Spotify Codebits talk](https://www.slideshare.net/slideshow/codebits/5756482).
- **Radio Garden:** as you approach a station, "broadcast-band static coming through your speakers morphs into the station's audio, just as it would on an analog-type radio". Source: [Radio World on Radio Garden](https://www.radioworld.com/global/radio-garden-turns-earth-into-radio-tuner).
- **Fade curves:**
  - Exponential/logarithmic fades sound smoother than linear because loudness perception is roughly logarithmic.
  - A curve between log and linear (for example quartic) is a practical compromise.
  - Source: [Puckette, Theory and Technique of Electronic Music](https://msp.ucsd.edu/techniques/latest/book-html/node60.html), [Head-Fi fade math thread](https://Head-fi.org/threads/fade-in-out-math.971330/), [KDE afade discussion](https://discuss.kde.org/t/audio-fades-equal-power-and-logarithmic-using-avfilter-afade/40291).
- **Fade durations (convention, not perception research):** about 0.25-0.5 s for quick transitions and 1-2 s for standard fades. Source: [waveform-playlist fades guide](https://naomiaro.github.io/waveform-playlist/docs/guides/fades).
- **Mux:** startup score decay "accelerates after 500 ms". Source: [Mux](https://www.mux.com/docs/guides/data-startup-time-metric).

### Inferences
- **Fade math.** `exponentialRampToValueAtTime` from 0.0001 to 1 over 2.4 s is linear in dB: from -80 dB to 0 dB at about 33 dB/s.
  - The stream sits at -40 dB at 1.2 s and -20 dB at 1.8 s.
  - With mobile speakers and ambient noise, music is effectively inaudible until somewhere between -40 and -25 dB, which is about 1.2-1.6 s. That matches the owner's "audible after ~1.5 s".
  - So the fade adds about 1.5 s of perceived silence on top of the animation.
  - Starting the ramp at about -30 to -40 dB (0.03-0.01), or using a shorter 0.6-1.2 s ramp, keeps the gentle feel while making the music audible almost at once.
  - DJ "needle drop" practice is effectively instant: the music starts at full level, with the crackle as an overlay.
- **Decouple sound from animation.**
  - Fire a short tactile sound (click or needle-touch, about 50-100 ms) synchronously in the tap handler. This also unlocks Web Audio.
  - Loop surface noise or crackle from tap time until `playing`. If the stream wins first, crossfade.
  - Let the 3.4-3.7 s animation run visually, but do not gate audio on it.
  - This mirrors Radio Garden's "static until tuned" model. It turns network wait into intentional sound instead of silence.
- **The crackle is the right masking device**, but only if it starts at about 0-200 ms rather than at about 3.5 s.

### Gaps
- I found no psychoacoustic study quantifying when a fade-in is perceived as delay rather than as a stylistic onset.
- I found no published description of Radio Garden's loading-sound implementation (timing, source, or whether static plays during network buffering or only during spatial tuning).
- I found no source on how TuneIn, BBC Sounds or iHeart mask buffering. Most show a spinner, from general knowledge, not cited.

## 7. Parallel racing and choosing fast-starting opening stations (region-aware)

### Takeaway
No product documentation on stream racing was found. Two levers are well supported by network evidence:
- **Pick the first-impression station by measured startup speed from the listener's region.** Mainland China to US paths are roughly 218 ms RTT with about 6.9 % loss. Hong Kong paths are about 81 ms with 0.2 % loss.
- **Avoid redirect-heavy or burst-less hosts for the opening station.**

Racing two or three candidate connections is feasible on desktop and Android but constrained on iOS by the single unlocked element. It also costs real bandwidth.

### Cited Findings
- **ThousandEyes:** agents in China saw about 6.9 % packet loss and 218 ms latency to US sites. US agents saw 0.04 % loss and 17 ms; Hong Kong agents saw 0.2 % loss and 81 ms. Latency from China swung between about 150 and 300 ms on a daily cycle, and loss was concentrated at the China-Hong Kong border. The date was not shown in the result, likely around 2019-2020. Source: [ThousandEyes benchmarking network performance in China](https://www.thousandeyes.com/blog/benchmarking-network-performance-China).
- **UC Riverside study (2020):**
  - Measured more than 400 China-foreign node pairs over 53+ days and found widespread, persistent slowdowns.
  - Loss appears mainly on traffic inbound into China, consistent with congestion.
  - Hong Kong is the exception and a performant intermediary.
  - Source: [APNIC blog summary (2020)](https://blog.apnic.net/2020/08/19/characterizing-transnational-internet-performance-in-china), [SIGMETRICS 2020 paper](https://jhalderm.com/pub/papers/slowdown-sigmetrics20.pdf).
- **Triton:** distance to stations and HTTPS round trips are named causes of slower start. Mounts can be geo-restricted (403 for the requesting IP). Source: [Triton startup FAQ](https://help.tritondigital.com/docs/why-does-my-stream-not-start-immediately-after-i-press-play), [Triton livestream redirect](https://help.tritondigital.com/docs/livestream-redirect).
- **Mux:** "improve network performance and initial rendition selection" has the greatest impact on startup. Source: [Mux](https://www.mux.com/docs/guides/data-startup-time-metric).

### Inferences
- **Choose the opening station from measured data.** Pick from a curated shortlist of stations measured to reach `playing` quickly from each region. The list can come from the owner's own RUM telemetry (tap→`playing` per station per country), or from a probe in or near mainland China.
  - For CN users, prefer stations hosted in HK, TW, JP, SG or KR, or on CDNs with mainland or HK PoPs.
  - Prefer direct Icecast URLs with HTTPS, no redirect, and a non-zero burst. Avoid long HLS segments and redirect chains.
  - Because inbound loss to China is time-of-day dependent (150-300 ms daily swing), a static list should be re-validated periodically.
- **Racing.** On Chrome/Android/desktop, a race can work like this:
  1. Start two or three `<audio>` elements on different candidate stations, muted or with gain 0, inside the same gesture. Chrome's user activation covers multiple `play()` calls in one handler.
  2. Keep the first to fire `playing`, then abort the others by removing `src` and calling `load()`.
  - Cost: each loser downloads its burst (about 64 KB) plus real-time data until aborted. That is roughly 100-200 KB per tap, which is acceptable.
  - Risk: on lossy paths, parallel TCP flows compete with each other.
  - **On iOS** the per-element unlock (historical) and single shared element make audible racing impractical. A lighter variant is to race *connection probes* (`fetch` with `AbortController` on CORS-enabled streams, reading the first chunk) to pick the winner. Then point the shared element at the winner, which can reuse the warm connection only if the credentials mode matches.
  - This is design reasoning, not a documented industry practice.
- **Fallback ordering.** strayhum tries `crossOrigin=anonymous` first and falls back to a plain element, which is serial. For stations known in advance to lack CORS headers, skip straight to the plain element. Cache CORS capability per station in a static dataset or in localStorage. This saves a full failed attempt, which can be one to several seconds on China paths.

### Gaps
- I found no product (Radio Garden, TuneIn, radio-browser clients) documenting parallel stream racing or speed-based opening-station selection.
- I found no 2023-2026 measurement of China cross-border latency or loss on mobile networks specifically. The cited data is about 2020 and fixed-line/cloud-agent based.
- I found no radio-browser community data on per-station startup latency. Radio-browser exposes `lastcheckok` and bitrate, not startup timing (from general knowledge, not verified this session).
