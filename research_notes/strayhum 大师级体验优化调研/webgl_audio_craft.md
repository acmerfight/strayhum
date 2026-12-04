# WebGL light-art craft, audio playback, and live-radio UX: practical expert details for strayhum

Scope note: strayhum is a static three.js r187 + Vite app: an additive Points/LineSegments "Earth as a vinyl record", <audio> playback of Icecast/Shoutcast streams, Web Audio analysis only when CORS allows, and auto-advance after 12 s. Every technique below is tagged **[Backend: no / optional / yes]** and **[Mobile cost: low / medium / high]**. "Inference" marks my reasoning, not a sourced claim. Research cutoff: 2026-12-04. Source quality: three.js forum and bug-tracker threads are practitioner evidence, not specs. Treat iOS behavior as version-dependent and test it on a device.

---

## 1. Making additive points and lines look like real light (bloom, tone mapping, HDR, sRGB, dithering, grain)

### Takeaway
Light reads as "real" when the scene is rendered into a half-float (HDR) target, additive sums are allowed to exceed 1.0, and then a threshold bloom and a filmic tone mapper (AgX or ACES) compress the result. The final pass must do the tone mapping and sRGB conversion: OutputPass, or the `#include` chunks in a ShaderMaterial. Add a tiny dither or grain to kill banding in the near-black gradients. On mobile, bloom is the main cost, so run it at reduced resolution with a cheap mip blur, or drop it on weak GPUs.

### Cited Findings
- **Bloom selectivity.** Bloom can be selective without layers. One practitioner points out that a threshold of 1.0, combined with pushing chosen materials' color/emissive above 1, makes only those glow. The official three.js selective-bloom example uses layers and two composers instead, which costs extra scene renders. — [three.js forum: Selective Bloom ordering puzzle](https://discourse.threejs.org/t/selective-bloom-ordering-puzzle/43150/3); [UnrealBloomPass docs](https://threejs.org/docs/pages/UnrealBloomPass)
- **pmndrs `BloomEffect`.** It uses a "fast MipmapBlurPass". By default only colors above the LDR range [0,1] bloom. The react-postprocessing docs make the same "selective by default" point: set `luminanceThreshold` ≈ 1 and `toneMapped={false}` on the materials that should glow. They recommend plain Bloom over `SelectiveBloomEffect` unless you truly need per-object selection, because it performs better. — [pmndrs BloomEffect docs](https://pmndrs.github.io/postprocessing/public/docs/class/src/effects/BloomEffect.js~BloomEffect.html); [react-postprocessing Bloom](https://react-postprocessing.docs.pmnd.rs/effects/bloom); [react-postprocessing SelectiveBloom](https://react-postprocessing.docs.pmnd.rs/effects/selective-bloom)
- **Banding and render targets.** Since r153, EffectComposer uses `HalfFloatType` render targets by default. Older bloom banding ("looks like 256 colours") came from 8-bit targets. Forum users add that bloom banding is never fully gone, and that a dark background makes it less visible. — [three.js forum: banding with bloom](https://discourse.threejs.org/t/subtle-colour-banding-issue-looks-like-256-colours-when-using-bloom-with-effect-composer/31174); [three.js forum: dark background for bloom banding](https://discourse.threejs.org/t/is-the-best-practice-a-dark-background-for-bloom-to-avoid-banding/72377)
- **Tone mapping with render targets.** The renderer's `toneMapping` setting is skipped when drawing into a render target. With EffectComposer you therefore need an explicit `OutputPass` (or a ToneMappingPass/custom chunk) at the end. That pass does the tone mapping and the sRGB output conversion. — [three.js forum: Tone Mapping Overview](https://discourse.threejs.org/t/tone-mapping-overview/75204); [three.js forum: OutputPass mention](https://discourse.threejs.org/t/using-unrealbloompass-causes-shadow-acne/52790)
- **Tone mapping choices.** AgX (filmic, needs three r160+) and Neutral (based on the Khronos PBR Neutral / 3D Commerce standard) are available beside ACESFilmic. In r176 source they are constants 6 and 7. — [pmndrs ToneMappingMode](https://pmndrs.github.io/postprocessing/public/docs/file/src/enums/ToneMappingMode.js.html); [three.js PR #27413 (AgX gamut mapping, r160)](https://github.com/mrdoob/three.js/pull/27413); [Khronos PBR Neutral announcement](https://gamedev.net/news/khronos-pbr-neutral-tone-mapper-released-for-true-to-life-color-rendering-of-3d-objects-r2733)
- **Whether three's AgX is "correct".** Practitioners have debated this. It desaturates highlights toward white, which suits "hot light" cores. — [three.js forum: Is AgX implemented correctly?](https://discourse.threejs.org/t/is-agx-tonemapping-implemented-correctly/60609)
- **Line width.** `LineBasicMaterial.linewidth` is effectively always 1 px on most platforms (an OpenGL Core Profile / ANGLE limitation). Thick or glowing trails need `Line2`/`LineMaterial` (screen-space quads) or a shader-drawn glow. — [three.js LineBasicMaterial docs](https://threejs.org/docs/#api/en/materials/LineBasicMaterial). (Standard docs fact; this exact page was not re-fetched this session.)

### Concrete recipe for strayhum (inference, built from the findings above)
1. **HDR accumulation.** Render the scene into the composer's default HalfFloat target. Make station point cores emit intensity > 1 (for example 2–4) so that additive overlaps exceed 1. Set bloom `threshold ≈ 1.0`, so the disc and grooves (kept < 1) never bloom and only lights and the needle do. This gets "selective" bloom without layers or a second scene render. **[Backend: no] [Mobile cost: medium, mostly fill rate]**
2. **Final pass.** Use `OutputPass` with `renderer.toneMapping = AgXToneMapping` (soft, film-like highlight roll-off; warm lights desaturate to white-hot at the core) or `ACESFilmicToneMapping` (punchier, more saturated). Use Neutral if you want the authored palette preserved almost exactly. For the ShaderMaterial disc, include `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` if it renders straight to screen without a composer. Set `toneMapped: false` on anything that must stay exact (UI-like overlays). **[Backend: no] [Mobile cost: low]**
3. **Point sprites.** A Gaussian-ish falloff (`exp(-r²·k)`) plus a tiny hot core reads as optical glare. A hard disc reads as a "dot". Scale `gl_PointSize` by `renderer.getPixelRatio()` so lights keep their physical size across DPRs. Large additive sprites are fill-rate heavy (overdraw), and with ~3,100 points the cost is the pixel area, not the vertex count. **[Mobile cost: medium if sprites are large]**
4. **Dithering against banding.** Add ±0.5/255 of blue-noise or interleaved-gradient noise to the final color, after tone mapping and before quantization. Either do it in the OutputPass replacement or the disc shader, or set `material.dithering = true` on built-in materials (three's `dithering_fragment` chunk). A static or slowly varying film grain at 1–3 % amplitude also hides banding and adds "analog" texture. Keep it below the level where it flickers, and freeze it under reduced motion. **[Backend: no] [Mobile cost: low, one ALU op per pixel]**
5. **Mobile bloom.** Use pmndrs `BloomEffect({ mipmapBlur: true })` or render UnrealBloomPass at half resolution. On a low tier, replace post bloom with a baked "halo" sprite per light (a second, larger, low-alpha point), which is nearly free. **[Mobile cost: high → low]**

### Gaps
- No published mobile benchmark (ms/frame) for UnrealBloomPass vs pmndrs mipmap bloom was found. Measure with `EXT_disjoint_timer_query_webgl2` (often unavailable on mobile) or by watching frame time.
- The first release containing NeutralToneMapping (believed r162) was not confirmed by a fetched source.
- No first-party Codrops or Three.js Journey page was fetched in this session. Bruno Simon's course covers these exact topics (bloom, tone mapping, render-target type), but it is paywalled.

---

## 2. Color grading for dark UIs, banding, and text contrast over WebGL

### Takeaway
Dark gradients band because of 8-bit quantization, so dither the final output (section 1.4) and avoid large smooth near-black ramps rendered in an 8-bit framebuffer. For text, WCAG 2.x requires 4.5:1 for small text and 3:1 for large text and for UI components. Over animated WebGL, measure against the brightest pixel that can appear behind the text, not the average.

### Cited Findings
- **WCAG contrast thresholds.** SC 1.4.3 (AA): 4.5:1 for normal text and 3:1 for large text (≥18 pt, or ≥14 pt bold). SC 1.4.11: 3:1 for UI components and graphical objects such as focus rings and icons. — [W3C Understanding SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html); [W3C Understanding SC 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) (standard references, not re-fetched this session)
- **Dark backgrounds.** A dark background reduces visible bloom banding but does not eliminate it. — [three.js forum](https://discourse.threejs.org/t/is-the-best-practice-a-dark-background-for-bloom-to-avoid-banding/72377)

### Inferences
- **Small mono text over a near-black field** (for example `#8a8a8a` on `#050505`, about 5.6:1) passes AA. Additive lights passing behind the text can raise local luminance, though, so put a subtle radial scrim (`rgba(0,0,0,.5)` with a blurred edge) or `backdrop-filter` behind HUD text, or reserve a light-free zone. **[Backend: no] [Mobile cost: low; backdrop-filter is medium on some Android]**
- **Thin mono at 11–12 px** renders lighter than its nominal color because of antialiasing. Practitioners compensate by going one step brighter than the contrast math says. This is a design heuristic, not a sourced rule.
- **Grading.** Keep the disc's darkest value slightly above pure black (for example sRGB 4–8) so dither noise has something to modulate. Pure 0 cannot dither downward, which leaves "crushed" blotches. Grade warm/cool split-tone in linear space before tone mapping, not in CSS.

### Gaps
- APCA (WCAG 3 draft) contrast for light-on-dark small text is arguably more accurate, but WCAG 3 is not normative. I found no fetched source in this session.

---

## 3. Accessibility for WebGL art, autoplay rules, iOS audio, Media Session, background playback

### Takeaway
Treat the canvas as decoration over a real DOM: a keyboard-navigable list of stations as buttons, an `aria-live` "now playing" region, visible focus, and reduced motion. Audio must start from a click, and the `play()` promise must be handled. On iOS the hard problems are threefold:
- Routing `<audio>` through Web Audio can silence it in the background.
- `navigator.audioSession.type='playback'` is needed to ignore the silent switch.
- Media Session metadata and artwork are flaky across iOS versions.

### Cited Findings
- **Chrome autoplay.** Audible autoplay is allowed only after user interaction with the domain, after the Media Engagement Index threshold (desktop) is crossed, or for an installed PWA / home-screen site. An `AudioContext` created before a gesture starts `suspended` and needs `resume()` after a gesture. Recommended: "Don't assume playback will start", so use the `play()` promise and show a Play button on rejection. `click` is the most reliable activation event. MEI counts only plays >7 s, unmuted, in an active tab, with a media element larger than 200×140. A pure audio element therefore may never build MEI (inference from that rule). — [Chrome Developers: Autoplay policy](https://developer.chrome.com/blog/autoplay)
- **iOS silent switch.** iOS Web Audio is muted by the ring/silent switch because the default audio session type is `ambient`. A WebKit engineer recommends `navigator.audioSession.type = 'playback'`, and reporters confirm it helps. The setting is page-wide. The AudioSession API is an Editor's Draft implemented only in Safari. — [WebKit bug 237322](https://auto-bugs.webkit.org/show_bug.cgi?id=237322); [webkit-unassigned 2024-09](https://lists.webkit.org/pipermail/webkit-unassigned/2024-September/1186593.html); [blog: web audio iOS unmute](https://portfolio-2024-b6r.pages.dev/blog/web-audio-ios-unmute)
- **iOS background suspension.** Reports say `AudioContext` still gets suspended when the page goes to the background even with `type='playback'`, with a regression around iOS 17.2–17.3. — [WebKit bug 261554](https://bugs.webkit.org/show_bug.cgi?id=261554) / [WebKit bug 264473](https://bugs.webkit.org/show_bug.cgi?id=264473) (bug-tracker evidence; which bug carries which comment was not individually verified)
- **CORS and redirects.** A cross-origin media element without CORS makes `MediaElementAudioSourceNode` output silence (spec behavior, logged by Firefox). Safari outputs silence with *no error* when the media URL goes through a cross-origin 302 redirect, which is very common with Icecast/Shoutcast load balancers. There is an open Web Audio spec issue requesting a way to detect the CORS-silenced state. — [Mozilla bug 937718](https://bugzilla.mozilla.org/show_bug.cgi?id=937718); [WebKit bug 214932](https://www2.webkit.org/show_bug.cgi?id=214932); [WebAudio spec issue #2453](https://www.github.com/WebAudio/web-audio-api/issues/2453)
- **iOS 17 regressions.** `createMediaElementSource` broke on iOS 17.0 and reportedly worked again in 17.1. There are also reports of HLS + `createMediaElementSource` silence on iOS. — [Apple dev forums 740276](https://developer.apple.com/forums/thread/740276); [Apple dev forums 694697](https://developer.apple.com/forums/thread/694697)
- **Media Session.** Set `navigator.mediaSession.metadata = new MediaMetadata({title, artist, album, artwork:[{src,sizes,type}]})` with sizes 96–512 px. Chrome Android targets 512×512 (256 on low-end). Update metadata when the source changes. Set `playbackState` from the element's play/pause events. Wrap `setActionHandler` in try/catch. `setPositionState` requires a positive finite duration. Notifications appear only for playing media, and Chrome takes full audio focus only for media ≥5 s. — [web.dev: Media Session](https://web.dev/articles/media-session); [MDN Media Session API](https://developer.mozilla.org/en-US/docs/Web/API/Media_Session_API) (MDN marks it not Baseline)
- **iOS lock-screen artwork.** Artwork broke after iOS 16.1, was still broken in 16.4, and was reported working on an iOS 17.2 beta. Artwork displays only if the image's actual dimensions match valid `sizes`. — [WebKit bug 251782 (mailing list)](https://lists.webkit.org/pipermail/webkit-unassigned/2023-February/1085776.html); [dbushell: iOS Web Apps and Media Session](https://dbushell.com/2023/03/20/ios-pwa-media-session-api/)
- **Reduced motion and animation rules.** `prefers-reduced-motion` media query. WCAG 2.2.2 (Level A) requires a pause/stop mechanism for auto-starting motion lasting more than 5 s alongside other content. — [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion); [W3C Understanding 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) (standard references, not re-fetched)

### Concrete practices for strayhum (inference unless cited)
- **Parallel DOM.** Keep a visually hidden or collapsible `<ul>` of stations (`<button>` per station, label "Station, City, Country"). Arrow keys move a "focused" station on the disc and mirror the focus ring in WebGL (a brighter ring around the point). Enter plays it. Use an `aria-live="polite"` region for "Now playing: X, City" and "Station offline, trying next…". **[Backend: no] [Mobile cost: low]**
- **Reduced motion.** Stop disc rotation (or slow it to near-still), disable the needle-drop camera move, freeze grain, keep audio-reactive glow but cap its amplitude, and offer an explicit pause-animation control (WCAG 2.2.2). **[Backend: no]**
- **iOS background trap (key risk).** Once `createMediaElementSource(audio)` is called, the element's audio is routed *only* through the AudioContext. If iOS suspends the context in the background, the stream goes silent on lock screen. Options:
  - (a) Skip Web Audio analysis on iOS.
  - (b) On `visibilitychange→hidden`, accept that the glow is not needed, but call `ctx.resume()` on return and verify output.
  - (c) Set `navigator.audioSession.type='playback'` before creating the context.
  - Test (a) vs (c) on a device. **[Backend: no]**
- **Needle-drop thump.** Synthesize it in an AudioContext created and `resume()`d inside the same click handler that calls `audio.play()`. Both must start inside the user-gesture task. iOS is strict about awaiting other promises before `play()`, so call `play()` synchronously in the handler and handle the promise. **[Backend: no]**
- **Media Session for live radio.**
  - Metadata: title = station name, artist = "City, Country", album = "strayhum", plus artwork. Without a backend the artwork is a static PNG or a per-station data URL rendered from the canvas (`canvas.toDataURL()` of a crop, which web.dev says blob/data URLs support).
  - Do not call `setPositionState` or register seek handlers.
  - Map `nexttrack`/`previoustrack` to "next/previous station" (geographically adjacent, or a random spin). This gives lock-screen and headset skip buttons, which is a strong UX win.
  - **[Backend: no] [Mobile cost: low]**
- **Background playback.** A plain `<audio>` keeps playing in the background on Android Chrome and iOS Safari. Rendering should stop while hidden (section 4).

### Gaps
- No current (iOS 26-era) authoritative statement on whether background `AudioContext` suspension is fixed. Device testing is required.
- Whether Chrome's MEI ever accrues for audio-only sites (the size rule implies a visible element) is not confirmed.
- Whether iOS still makes `HTMLMediaElement.volume` read-only was not re-verified this session. If it does, element-volume fades and crossfades are no-ops on iOS (see section 5). Apple's legacy "Safari HTML5 Audio and Video Guide" states the volume is under the user's physical control on iOS.

---

## 4. Mobile performance for an app that plays for hours

### Takeaway
The best battery optimization for a "radio you leave on" is to stop rendering whenever no one is looking and to throttle when nothing changes:
- Pause the loop on `visibilitychange`.
- Drop to a low frame rate (or render on demand) when idle.
- Cap DPR around 1.5–2, and adapt it down on frame-time regression.

### Cited Findings
- **Render on demand.** The three.js manual recommends it for apps that don't need continuous animation. R3F's docs say constant rendering "generally drains batteries the most and makes fans spin up" and offer `frameloop="demand"` plus `invalidate()`. — [three.js manual: Rendering on Demand](https://threejs.org/manual/en/rendering-on-demand); [R3F: Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- **Adaptive DPR (PerformanceMonitor pattern).** Start DPR at 1.5, lower it to 1 on decline, raise it to 2 on incline. Map a 0–1 factor to DPR `0.5 + 1.5·factor`. Use `flipflops` + `onFallback` to stop oscillation, and `regress()` while interacting, with a 200 ms debounce back to full quality. — [R3F: Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- **Draw calls.** Keep "a few hundred or less" (max ~1000). strayhum's few Points/LineSegments objects are well under this. — [R3F: Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- **Pausing off-screen.** `renderer.setAnimationLoop(null)` pauses and `setAnimationLoop(tick)` resumes, for example via IntersectionObserver for off-screen canvases. — [dev.to: Optimizing three.js](https://dev.to/didof/optimizing-threejs-4-key-techniques-4lad)
- **Hidden tabs.** `requestAnimationFrame` callbacks are paused in most browsers in background tabs and hidden iframes. The Page Visibility API (`document.visibilityState`, `visibilitychange`) lets the app stop its own timers and analysis too. — [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame); [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) (standard references, not re-fetched)

### Concrete practices (inference)
- **Visibility-driven loop.** On `hidden`, call `setAnimationLoop(null)`, stop AnalyserNode polling, and keep `<audio>` playing. On `visible`, resume and render one frame immediately. Note that rAF pausing does not stop `setInterval`/`setTimeout` work you run yourself. **[Backend: no] [Mobile cost: saves the most]**
- **Idle tier.** After about 30–60 s with no input, drop to about 20–30 fps by skipping frames in the rAF callback (`if (t - last < 33) return`). Slow disc rotation looks identical at 30 fps, and the audio-reactive glow can be low-passed so it does not need 60 Hz. ProMotion/120 Hz phones otherwise render 2× the frames for no visual gain. **[Mobile cost: roughly halves GPU time, inference]**
- **DPR cap.** `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` on desktop and `1.5` on phones. Render bloom at 0.5× of that. **[Mobile cost: big win; a 3× DPR phone renders 4× the pixels of DPR 1.5]**
- **Low-power hint.** Create the context with `powerPreference: 'low-power'` on laptops with dual GPUs, since for this scene the iGPU is sufficient. Skip `antialias: true` when DPR ≥ 2 (MSAA on high DPR is expensive and adds little).
- **Battery Status API.** Unreliable (removed or unsupported in Safari and Firefox). Use `prefers-reduced-motion` plus frame-time measurement instead. (Inference; not sourced this session.)

### Gaps
- No measured mWh/hour data for continuous WebGL vs paused rendering on phones was found.

---

## 5. Live-radio playback UX: buffering, transitions, HLS vs Icecast, CORS/proxies, dead air, failures

### Takeaway
Stall events are unreliable across browsers, and a dying Icecast mount often yields silence rather than an error. Use a watchdog combining three checks:
- media events,
- `currentTime` advancing,
- (when CORS allows) an RMS silence check.

Pre-filter stations with radio-browser's `lastcheckok`/`ssl_error`/`url_resolved` and report clicks. A *backend* is needed only for ICY now-playing on servers without permissive CORS, and for proxying non-CORS streams. Proxying audio has bandwidth cost and rights risk.

### Cited Findings
- **Reliability fields.** radio-browser exposes, per station:
  - `lastcheckok` (majority vote of check servers in different countries),
  - `lastchecktime` and `lastcheckoktime`,
  - `url_resolved` (playlists and 301/302 already resolved),
  - `ssl_error`, `hls`, `codec`, and `bitrate`,
  - `clickcount` (24 h) and `clicktrend` (2-day change).
  The site says stations are checked "at least every day". — [Radio Browser API docs](https://docs.radio-browser.info/)
- **API etiquette.** Call `/json/url/{stationuuid}` "everytime when a user starts playing a stream"; it counts once per IP per station per day. Send a descriptive User-Agent (`appname/version`). Discover mirrors via DNS of `all.api.radio-browser.info` (or `/json/servers`). The service is "free but without guarantee to work". `/json/stations/broken` and `/json/checks` exist. — [Radio Browser API docs](https://docs.radio-browser.info/)
- **Buffering events.** Use `waiting` → buffering flag, `playing` → clear it, and reconnect if `currentTime` stops advancing past a timeout. Chrome fires `stalled` on input loss but Safari may not, and Chrome may never progress to `error`. — [MDN stalled event](https://developer.mozilla.org/docs/Web/Events/stalled); [SO-archive: detect when html5 audio stream breaks](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/35597002/detect-when-html5-audio-stream-breaks-or-pauses); [OvenPlayer #362](https://www.github.com/AirenSoft/OvenPlayer/issues/362)
- **Dead air.** When a live Icecast source drops, listeners may get silence instead of a disconnect, because fallback mounts and silence padding keep the connection alive. Error-based logic never fires. Commercial monitoring (Radio Mast) uses server-side silence detection. — [Mozilla bug 777642](https://bugzilla.mozilla.org/show_bug.cgi?id=777642); [Radio Mast stream monitoring](https://radiomast.io/solutions/stream-monitoring)
- **ICY metadata in the browser.** It needs the server to allow the `Icy-MetaData` request header and expose `Icy-MetaInt` via CORS. Many public streams send `Access-Control-Allow-Origin: *` but not those, which blocks browsers; an open Icecast issue asks to add them to the default CORS config. icecast-metadata-player can auto-detect the metadata interval when `Icy-MetaInt` is hidden. It plays via MSE, WASM decoders, or HTML5 audio and has reconnect logic. — [Xiph Icecast issue #2401](https://gitlab.xiph.org/xiph/icecast-server/-/issues/2401); [icecast-metadata-player README](https://unpkg.com/icecast-metadata-player@1.17.13/README.md); [@music-metadata/icy](https://app.unpkg.com/@music-metadata/icy@0.2.1/files/README.md)
- **Icecast `status-json.xsl`.** It returns per-mount `title`. Some servers send `Access-Control-Allow-Origin: *` on it, and custom headers can be configured per mount. Icecast devs discourage heavy polling. `icecast-metadata-stats` wraps status-json, ICY, and OGG stats in the browser. — [Icecast list: CORS issue](https://lists.xiph.org/pipermail/icecast/2020-February/014964.html); [Xiph wiki: Custom HTTP headers](https://wiki.xiph.org/Icecast_Server/Custom_HTTP_Headers); [icecast-metadata-stats](https://www.npmjs.com/package/icecast-metadata-stats)
- **Silent analysis.** A cross-origin 302 redirect silently zeros Web Audio in Safari (section 3). Detect it by checking AnalyserNode RMS == 0 while `currentTime` advances, then fall back to "no analysis" mode. Using `url_resolved` from radio-browser avoids many redirects. — [WebKit bug 214932](https://www2.webkit.org/show_bug.cgi?id=214932); [Radio Browser API docs](https://docs.radio-browser.info/)

### Concrete practices (inference unless cited)
- **Watchdog state machine.** `connecting → buffering → playing → stalled → failed`:
  - Use the radio-browser `bitrate` to set expectations: connect timeout 8–12 s; stall timeout of 6–8 s with `currentTime` frozen.
  - On stall, retry the *same* station once with a cache-busting query, then advance.
  - Silence: RMS < −60 dBFS for >15–20 s while `currentTime` advances means dead air. Show "quiet here… moving on" and advance. This works only for CORS-clean streams; otherwise rely on time-based checks.
  - **[Backend: no] [Mobile cost: low; analyser at 10 Hz is enough]**
- **Failure aesthetics.** Radio Garden-style apps use radio static or noise during tuning, which turns latency into atmosphere. strayhum's crackle can loop as "tuning noise" until `playing`, then crossfade out. The failing light could dim or flicker out on the globe, which is honest feedback in the art's own language. Show a short text line in the aria-live region. (This is inference from general app behavior; I found no fetched source documenting Radio Garden or TuneIn failure UX.)
- **Crossfading between stations.**
  - Two `<audio>` elements: start B at volume 0, ramp A→0 and B→1 over 1–2 s once B fires `playing`.
  - On iOS, element `volume` may be read-only (see Gaps in section 3), so a true crossfade there needs GainNodes. That requires `createMediaElementSource`, and therefore CORS on both streams.
  - Fallback on iOS or non-CORS: a "needle lift" (pause A), crackle bridge, then "needle drop" (B). The vinyl metaphor makes a hard cut feel intentional.
  - **[Backend: no] [Mobile cost: two concurrent streams double bandwidth for ~2 s]**
- **Pre-warming.** Pre-connect the *next* station (`preload="none"` until needed; create the element and set `src` only on hover or keyboard focus) to cut perceived latency. Close it within ~10 s if unused, because live streams download continuously.
- **HLS vs Icecast.** Icecast/Shoutcast MP3 and AAC play natively in `<audio>` everywhere. For HLS (radio-browser `hls=1`), Safari plays it natively; other browsers need hls.js (MSE), and recent Chrome builds may play HLS natively (not verified). Simplest is to filter `hls=1` out, or lazy-load hls.js only when needed. **[Backend: no]**
- **Mixed content.** An HTTPS page cannot load `http://` streams. Browsers auto-upgrade or block mixed audio. Filter to https `url_resolved` and `ssl_error=0`. Without a proxy, http-only stations are unreachable (this is what forces some apps to run a proxy).
- **Proxies.** A CORS or mixed-content audio proxy (for example a Cloudflare Worker piping the stream) costs egress per listener-hour. At 128 kbps that is about 58 MB per listener-hour (arithmetic). It also raises rights questions: re-transmitting a station's stream from your domain may count as a separate public performance or redistribution under licensing regimes. That is legal territory, so get advice. Inference; this session found no sourced cost or legal page. **[Backend: yes] [Cost: scales with listening hours]**
- **ICY now-playing without proxying audio.** Two options:
  - (a) Client-side `fetch(url, {headers:{'Icy-MetaData':'1'}})` works only on permissive servers. Read up to the first metadata block, then `abort()` (costs ~1× `icy-metaint` bytes, typically 8–16 KB).
  - (b) A tiny server or Worker does the same per station, caches the title for 15–30 s, and returns JSON with CORS. Bandwidth per poll ≈ one metaint block, far cheaper than proxying audio.
  - (c) Poll Icecast `status-json.xsl` or Shoutcast stats where available.
  - **[Backend: (a) no, (b) yes but cheap, (c) no if CORS is open]**

### Gaps
- No primary source was fetched on Radio Garden, TuneIn, or RoamDial failure messaging, or on their engineering blogs. Descriptions above are inference.
- Cloudflare's current terms on serving audio through Workers or CDN were not verified, and neither were Workers free-tier limits (commonly cited as 100k requests/day and 10 ms CPU per request). Check developers.cloudflare.com/workers/platform/limits.
- Which Chrome version (if any) shipped native HLS for desktop was not verified.

---

## 6. Shareability: deep links, OG images, Web Share, PWA

### Takeaway
Crawlers don't run JS, so per-station previews need real HTML with OG tags at the station URL. A static site can do this with *no backend* by pre-generating one tiny HTML stub plus one PNG per station (or per city) at build time with Satori. Use edge generation (Workers / Vercel OG) only if the station set must stay live.

### Cited Findings
- **Satori on the edge.** Satori (HTML/JSX to SVG, then resvg to PNG) powers `@vercel/og`. On Cloudflare Workers, use the `workers-og` port or Satori's standalone build with manual `yoga.wasm` init, because `@vercel/og`'s WASM bundling breaks on Workers. Images inside Satori should be fetched manually and inlined as base64. Bundle size: `workers-og`/`@vercel/og` ≈ 1.4 MB WASM vs `satori-cf` ≈ 90 KB (SVG-only). Cloudflare has an official tutorial. — [workers-og](https://www.github.com/kvnang/workers-og); [Satori](https://github.com/vercel/satori/); [dev.to: 6 pitfalls of OG on Workers](https://dev.to/devoresyah/6-pitfalls-of-dynamic-og-image-generation-on-cloudflare-workers-satori-resvg-wasm-1kle); [Cloudflare tutorial](https://developers.cloudflare.com/workers/tutorials/generate-dynamic-og-images-using-workers)
- **Autoplay for installed apps.** Chrome allows audible autoplay for installed PWAs (desktop) and home-screen sites (mobile). That is a concrete UX payoff for installation: a returning user could resume the last station immediately. — [Chrome autoplay policy](https://developer.chrome.com/blog/autoplay)
- **Web Share API.** `navigator.share({title, text, url})` requires a secure context and transient user activation. It is supported in Safari, Chrome Android, and Chromium on Windows/ChromeOS; Firefox desktop is not supported by default. Fall back to `navigator.clipboard.writeText`. — [MDN Navigator.share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) (standard reference, not re-fetched)
- **Open Graph tags.** `og:title`, `og:image`, `og:url`, and `og:description`, plus `twitter:card=summary_large_image`. — [ogp.me](https://ogp.me/) (standard reference)

### Concrete practices (inference)
- **URL design.** Use human-readable, stable paths: `/s/{stationuuid-short}/{slug}` (e.g. `/s/9617a958/kexp-seattle`) and/or `/c/{city-slug}`. The slug is cosmetic and the ID is authoritative, so renamed stations don't break links. Use a query-free path so that static hosting with per-path `index.html` stubs works (`/s/9617a958/index.html` containing OG tags plus the SPA bootstrap).
  - Opening a deep link should fly the camera to the station and show a "Tap to listen" affordance; autoplay will usually be blocked, which is also polite.
  - Radio Garden uses this path-based pattern (`radio.garden/listen/{slug}/{id}`, `/visit/{city}/{id}`). That is from memory and was not fetched this session.
  - **[Backend: no if prebuilt; optional edge]**
- **OG image per station.** At build, render with Satori or headless three in Node (~3,100 images at about 1200×630, 50–100 KB each ≈ 150–300 MB). That may exceed free static-host limits, so do it per city (fewer) or for the top N stations plus a generic image. The alternative is a Worker on demand with a cache-forever header (cheap; Workers free tier is likely sufficient for share traffic, unverified). **[Backend: optional]**
- **Share-card content.** Make the share card the "moment": a disc crop centered on the city's light, the station name in the display serif, and the city plus local time ("listening in Reykjavík at 03:12"). Local time is computed client-side for the Web Share text; for OG it needs per-request generation (edge).
- **PWA.** A manifest plus a minimal service worker (cache the app shell, never cache streams) unlocks install, standalone mode, MEI-free autoplay on Chrome, and the iOS home-screen icon. **[Backend: no] [Mobile cost: none]**

### Gaps
- neal.fun's sharing structure was not researched. No source was found on how viral web toys structure share links beyond the Radio Garden pattern (unverified).

---

## 7. Loading and first paint for WebGL sites; fonts

### Takeaway
Show something meaningful within about 1 s without WebGL: an inline SVG or CSS still of the disc, or a poster image with the title in a metric-matched fallback font. Then fade in the canvas once the first frame renders. For a display serif, either preload WOFF2 with `font-display: optional` (no swap or layout shift, but first-time visitors may see the fallback) or use `swap` with a `size-adjust`-tuned fallback.

### Cited Findings
- **`font-display: optional`.** It uses the web font only if it arrives within about 100 ms, so there is no layout shift but some first-time users won't see it. Since Chrome 83, `<link rel="preload">` plus `optional` removes layout jank completely. — [web.dev: Preload optional fonts](https://web.dev/articles/preload-optional-fonts); [web.dev: Optimize web fonts](https://web.dev/learn/performance/optimize-web-fonts)
- **Metric-matched fallbacks.** `@font-face` descriptors `size-adjust`, `ascent-override`, `descent-override`, and `line-gap-override` let a local fallback (e.g. Georgia/Times for a serif) match the web font's metrics. Tools like Fontaine and Next.js `adjustFontFallback` compute them. — [Chrome: Visually stable font fallbacks](https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/visually-stable-font-fallbacks); [Chrome: framework tools font fallback](https://developer.chrome.com/blog/framework-tools-font-fallback)

### Concrete practices (inference)
- **Poster first.** Inline a ~5–15 KB SVG or WebP of the disc (or a blurred dark radial gradient with the title) in `index.html`, so it paints before any JS executes. Keep it critical-CSS only. **[Backend: no]**
- **Progressive reveal as art.** Draw the grooves first, then land, then lights "switching on" in a sweep: night side first, cities blinking in by population or clickcount. Loading becomes the opening shot. Fetch the station JSON as a precompressed static file (Brotli; 3,100 stations trimmed to the needed fields is likely ≤100 KB) with `<link rel="preload" as="fetch" crossorigin>`.
- **Defer the heavy parts.** Load the bloom/postprocessing module lazily after first frame; the first frame can be the un-bloomed scene, with bloom intensity tweened from 0. Avoid shader-compile hitches by calling `renderer.compile(scene, camera)` (or `compileAsync` in recent three) before revealing the canvas.
- **Display serif.** Subset to Latin plus the needed glyphs (the title and UI only; often <20 KB WOFF2), preload it, and use `font-display: optional` for the hero, so the title never jumps. If brand fidelity on first visit matters more, use `swap` plus a `size-adjust`-tuned Georgia fallback. Mono UI text can use the system mono stack and avoid a font request entirely.
- **Audio readiness.** Don't fetch any stream until the user clicks. Do `preconnect` to the top 1–2 stream hosts only after the first interaction, or after hover or focus on a station.

### Gaps
- No Codrops or Three.js Journey article was fetched this session on WebGL loading choreography. The recommendations above combine general web-performance guidance with my inference.
