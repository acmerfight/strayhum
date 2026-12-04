# Interaction & micro-interaction craft in award-winning immersive web; how celebrated WebGL globes render points, arcs and glow

Scope note: researched 2026-12-04 with ~17 tool calls. Primary engineering posts (GitHub, Stripe, Shopify, Awwwards case study, COBE README, HCI papers) were readable. Codrops (403), Medium/Google Design (403) and Material m2 sound pages (JS-rendered, empty) could not be fetched in full; findings from those come from search snippets and are flagged. Product context = "strayhum" (three.js vinyl-record Earth, ~11k station lights, 14 px hover radius, serif/mono caption, "Drop the needle" ring button, 12 s idle fade, synthesized thump + crackle, inline SVG poster before WebGL).

## 1. Awwwards/FWA-level winners: what jurors and studios praise or criticize (cursors, hover, sound, intro/loading, ambient UI, typography, pitfalls)

### Takeaway
I could not retrieve verbatim Awwwards jury comments. The one primary case study I read (Abeto's Igloo Inc, credited as Awwwards Developer Site of the Year 2024) puts its effort into a real-time in-engine intro instead of a loader, sound tied to the motion of visual elements, and UI text rendered in WebGL for glitch and scramble effects. The documented community pushback is aimed at custom cursors and autoplaying music, not at sound used with purpose.

### Cited Findings
- Igloo Inc (abeto × Bureaux) is listed as Awwwards Annual Awards 2024 **Developer Site of the Year** — [Awwwards Annual Awards 2024](https://awwwards.com/annual-awards-2024/developer-site-of-the-year) (via search snippet).
- Igloo Inc intro: the intro animation is "rendered in real-time" in-engine with code and custom shaders, which keeps file size small and lets the team iterate without re-rendering video. It flows straight into the rest of the site. **No dedicated loading screen is described.** Load time is minimised with custom geometry exporters, staged texture loading and shader compilation "both at startup and in the background." — [Awwwards: Igloo Inc case study](https://www.awwwards.com/igloo-inc-case-study.html)
- Igloo Inc sound: "The team at Bureaux provided us with music and sound effects which we implemented to match the movement of the particles." The case study does not say whether sound is on by default. — [Awwwards: Igloo Inc case study](https://www.awwwards.com/igloo-inc-case-study.html)
- Igloo Inc UI typography is rendered **in WebGL, not HTML/CSS**, for two effects. Glitches come from a cheap shader. Text scrambles are done "by shifting the offset of an SDF texture," which avoids the style recalculation that changing DOM text would cause. — [Awwwards: Igloo Inc case study](https://www.awwwards.com/igloo-inc-case-study.html)
- Igloo Inc links section: particles swirl into a different shape for each hovered/selected link, change colour with speed and glow while they transition. Scene transitions mix chromatic aberration, "tech displacement" and frost. Performance was measured continuously so navigation stays smooth on low-end devices. — [Awwwards: Igloo Inc case study](https://www.awwwards.com/igloo-inc-case-study.html)
- Igloo Inc ice blocks: the team first used one shared ice block, but every project looked too similar while scrolling. They switched to a unique procedural crystal per project, so **each item has its own visual identity**. — [Awwwards: Igloo Inc case study](https://www.awwwards.com/igloo-inc-case-study.html)
- Awwwards scores sites on design, usability, creativity and content (10-point scale, rotating jury of designers, developers and creative directors). This is a secondary source. — [Slider Revolution summary](https://www.sliderrevolution.com/design/award-winning-websites/)
- Music on websites is widely seen as intrusive, especially in public or on mobile, and most browsers block autoplay. (Opinion piece, search snippet.) — [UX Collective, "Back when websites had a pulse"](https://uxdesign.cc/back-when-websites-had-a-pulse-cccab1e4ab8c)
- Codrops' Arts Corporation case study argues that sound "when used thoughtfully" strengthens experience and brand, and that autoplay should be limited to purposeful moments. (Search snippet only; the page returned 403.) — [Codrops, Designing for Flow, Not Frustration](https://tympanus.net/codrops/2025/04/22/designing-for-flow-not-frustration-the-transformation-of-arts-corporation/)
- Radio Garden, the closest precedent: Jonathan Puckey says the aim was to recreate an old radio dial with the world's cities on the glass. Stripping out all city and country names was "a big conceptual decision," and satellite imagery was chosen over maps to suggest radio has no borders. The globe is dotted with bright green points, one per station, and is built on CesiumJS. 12M unique visitors in the first month. — [NPR / NHPR](https://www.nhpr.org/2016-12-18/jonathan-puckeys-radio-garden-knows-no-borders); [Cesium blog](https://cesium.com/blog/2019/07/19/radio-garden/); [Vice interview](https://vice.com/en/article/radio-garden-global-radio-jonathan-puckey-interview)

### Inferences
- (Inference) strayhum's "no loading screen + inline SVG poster" matches what top studios do: Igloo Inc uses an in-engine intro instead of a loader, and GitHub uses an SVG placeholder (section 2). To match Igloo-level craft, the poster→WebGL hand-off should be choreographed as an intro (for example, the record "spins up" from the poster pose) rather than a plain swap.
- (Inference) The Igloo pattern of sound locked to visual motion suggests strayhum's thump and crackle should be driven by on-screen events: crackle intensity following record spin speed, and the thump landing on the frame where the needle visually lands. Sound playing independently of the visuals would lose that link.
- (Inference) Igloo's per-item identity lesson applies to the 11k stations. If every light looks identical, the field reads as noise. Small per-station variation (hue from genre or language, twinkle phase, size from listener count or stream bitrate) gives each light a reason to be hovered.
- (Inference) Radio Garden already owns "green dots on a satellite globe". strayhum's vinyl-from-the-pole framing is its point of difference, so interactions should keep reinforcing the record metaphor (spin, groove, needle) rather than borrowing map conventions.

### Gaps
- I could not retrieve verbatim Awwwards jury comments for Site of the Year / Site of the Month winners (Lusion, Active Theory, Messenger by Abeto, Bruno Simon, Resn, Immersive Garden, Locomotive). Awwwards site pages only show scores, and no jury quotes were found by search.
- I could not confirm whether Igloo Inc also won overall Site of the Year 2024. Only the Developer SOTY listing was retrieved.
- I found no primary source that measures the jury penalising custom cursors, scroll-jacking or sound-on-by-default. Those pitfalls are documented by accessibility and UX writers (section 3), not by juries.
- I found nothing on Spotify Wrapped microsites or Neal.fun micro-interactions.
- I found nothing primary on Radio Garden's UI mechanics (centre-snapping or crosshair tuning). The interviews cover only concept.

## 2. How celebrated WebGL globes render points, arcs, glow; performance and rationale (GitHub, Stripe, Shopify, Vercel/COBE)

### Takeaway
All four globes are built the same way. Land is many tiny instanced dots, placed evenly by latitude ring or spiral and masked by a low-res land PNG. Arcs are Bézier curves lifted off the surface, drawn and retracted over time, with height proportional to distance. The glow is a cheap back-face gradient sphere or bloom. Antialiasing is off, pixel ratio is capped, and quality degrades adaptively. Each team also attaches an explicit emotional goal to the globe ("awe", "whimsy", "conceals details for discovery").

### Cited Findings
**GitHub homepage globe**
- Land is drawn with "about 12,000 five-sided circles" (about 8,000 at lower tiers). Circles are distributed evenly along latitude rings. Land and water come from a small world PNG: "If that pixel's alpha is at least 90 (out of 255), we draw the circle." All of it is rendered with one `InstancedMesh`. — [GitHub Blog, How we built the GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Moiré control: "fading out every individual circle as it moves further away." — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Arcs: "draw a bezier curve between these two locations." "the longer the two points are apart, the further out we'll pull out any specific arc into space." Arcs appear and disappear via `setDrawRange()`. Landing: a circle at the merge point plus "one ring that scales up and immediately fades out." — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Easing: "for every frame we step 6% closer to the target." — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Halo: "a gradient on the backside of a sphere that's slightly larger than the globe". It also hides the aliased edge, which is a "much more performant operation than turning on antialias." Lighting: "We don't use any textures"; "we point four lights at a sphere." — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Colour coding: blue spikes for open PRs, pink arcs for merged PRs. — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Hover: every arc is clickable, with "clear hover states that showed the pull request, repo, timestamp, language, and locations". Hit-testing is by raycast, and raycast frequency is itself a quality knob. Initial rotation comes from the visitor's timezone offset: "not an exact measurement of your location, but it's quick, and does the job." — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Adaptive quality: "if we fail to maintain 55.5 FPS over the last 50 frames we start to degrade the quality of the scene"; "four quality tiers". Lower tiers show fewer arcs, raycast less often and use lower dot density. Pixel ratio is capped with `Math.min(pixelRatio, 1.5)`. — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Loading: "a bare version of the globe using only gradients in Figma and exported it as an SVG". The swap to WebGL is a crossfade plus scale over **600 ms**, run with the Web Animations API "to not touch the DOM at all during the transition." — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)

**Stripe globe**
- Goal: "a globe that inspires a sense of awe, invites people to explore, and conceals details for discovery"; "spinning a globe is much more satisfying than scanning a map." — [Stripe Blog, globe](https://stripe.com/blog/globe)
- Dots: a sunflower/spiral distribution keeps spacing even from pole to pole ("a sequence of hexagons tightly coiled around latitudes"). "A hexagon with a radius of 2 pixels looks like a circle." Rows range "from zero at the poles to five hundred at the equator". The image has nearly 80,000 dots, and culling dots over water brought ~60k down to ~20k. Dots twinkle via a custom fragment shader. — [Stripe Blog](https://stripe.com/blog/globe)
- Arcs: "animated arcs of color which travel from one pulsing disc to another". Cubic Bézier curves let arcs "travel half way around the globe without penetrating the sphere". The draw animation lasts 2.5 s (code comment). The base is "a semi-transparent sphere", plus "aurora borealis-like lights." — [Stripe Blog](https://stripe.com/blog/globe)
- Performance: a 60 fps target with a static-image fallback planned. Animations pause during scroll (debounced). Disabling antialias "improved performance … on all devices," and the team accepted minimal pixelation on the arcs. — [Stripe Blog](https://stripe.com/blog/globe)

**Shopify BFCM globe (2023 write-up; 2024/2025 news)**
- Arcs are cubic Bézier curves with control points at 25%/75% lifted off the surface. The mesh is a camera-facing triangle strip (cross product of the tangent and the camera direction, applied in the vertex shader). Arc "age" runs 0→2 (0 start, 1 arrived, 2 trail fully gone), and noise over UV × age creates a dissolving tail. — [Shopify Engineering, BFCM 2023 globe](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)
- "Rendering over 1000 arcs at once would bring some mobile devices to a crawl." Moving the curve into the vertex shader with instanced buffers gave "tens of thousands of arcs in a single draw call," and benchmarks reached "up to a million arcs at once on an M1 laptop." WebGL limits the instanced-attribute stride to 255 bytes, so they packed the data down to 17 floats per arc. — [Shopify Engineering](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)
- City dots are instanced `gl.POINTS` rather than surface-aligned quads because "they lead to a nicer glow on the horizon." Tappable pins pop out with spring easing for a "polished feel." "The whole effect really comes together once bloom is added." — [Shopify Engineering](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)
- Style: the team tried toon and ink shading, then chose a risograph-like noise and dot texture because it "felt right". It uses 2D psrdnoise with a six-plane UV layout because 3D noise was too expensive. The PBR shader was replaced with a ~100-line custom shader. Loopy arcs were kept for "a nice whimsical feel." — [Shopify Engineering](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)
- Camera fly-to: spherical interpolation of radius/phi/theta, with phi offset to frame the city on the horizon. The `up` vector is updated every frame to avoid flipping near Sydney. — [Shopify Engineering](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)
- The 2024 globe added VR and a "gravity toggle". The 2025 globe is r3f, each arc is a real order streamed via SSE, and it is housed in a pinball-machine design. — [Shopify News 2024](https://www.shopify.com/news/live-globe-2024); [Shopify Engineering 2025](https://shopify.engineering/2025-bfcm-live-globe)

**Vercel / COBE (shuding)**
- "High perf, zero deps, ~6KB." Example params: `mapSamples: 16000`, `mapBrightness: 6`, `diffuse: 1.2`, `dark`, `baseColor [0.3,0.3,0.3]`, `glowColor [1,1,1]`, `markerColor`, `devicePixelRatio: 2`, `arcWidth 0.5`, `arcHeight 0.3`, `markerElevation 0.02`. `flatten`: "0 = globe, 1 = flat map." — [COBE README](https://raw.githubusercontent.com/shuding/cobe/HEAD/README.md)
- DOM labels anchor to markers and arcs via CSS Anchor Positioning (`--cobe-{id}`). `--cobe-visible-{id}` is "0 when behind globe, 1 when visible," and can drive opacity, blur or scale of the label. — [COBE README](https://raw.githubusercontent.com/shuding/cobe/HEAD/README.md)

### Inferences
- (Inference) strayhum is already ahead on poster-first loading. GitHub's 600 ms crossfade + scale via the Web Animations API is a concrete, citable timing to copy for the poster→canvas hand-off.
- (Inference) For 11k station lights, Shopify's choice of `gl.POINTS` for "a nicer glow on the horizon" and GitHub's per-dot distance fade (anti-moiré) both apply directly. Dimming lights toward the record's rim or the far side reads as depth, and prevents shimmer from dense sub-pixel points.
- (Inference) Shopify's 0→1→2 "age" model (draw, then dissolve the tail with noise) maps neatly onto strayhum's latitude trails. A trail could dissolve with noise rather than fading uniformly, which reads as "groove dust".
- (Inference) GitHub's landing ring ("scales up and immediately fades out") is the canonical micro-confirmation for a pick. strayhum's hairline hover ring could play one expanding, fading ring on click or "Drop the needle", in sync with the thump.
- (Inference) Adopt GitHub's adaptive-quality loop (55.5 fps over 50 frames, DPR cap 1.5, fewer trails and less frequent picking at lower tiers). Love at first sight dies with jank on a mid-range laptop.
- (Inference) Each team states its emotional brief in one sentence ("awe… conceals details for discovery", "whimsical", "felt right"). strayhum should write its own one-line brief and test each micro-interaction against it.

### Gaps
- I found no primary write-up for Linear's globe or Google's original WebGL Globe (Chrome Experiments 2011) in this pass.
- Stripe's post doesn't describe drag inertia or hover. GitHub's doesn't describe drag or offscreen pausing.
- No source gave colour values for halos or bloom intensity.

## 3. Cursor and hover design: when custom cursors help or hurt; picking small targets in dense point fields; anchored captions

### Takeaway
Accessibility writers strongly oppose replacing the OS cursor (low-vision users enlarge it, and a custom one may "effectively disappear"). Augmenting it with standard state changes is fine. For dense point fields, HCI research gives a clear recipe: an area cursor that resolves to the single nearest target (Voronoi "bubble cursor"), plus magnification where targets are very dense (Bubble Lens). strayhum's "default cursor + 14 px nearest-light radius" is already a capped bubble cursor.

### Cited Findings
- Eric Bailey: for low-vision users, "Removing it to load a custom cursor in its place means the cursor might effectively disappear". He says this "alone should be a hard stop". Overriding an enlarged OS cursor is "denying someone something they need for a core OS operating mechanism"; "Changing the cursor without notice might be just enough of a disruption" to make people leave. Standard state changes (such as the link hand) are fine. If you must use a custom cursor: "Test extensively before committing to this path." — [Eric Bailey, Don't use custom CSS mouse cursors](https://ericwbailey.website/published/dont-use-custom-css-mouse-cursors/)
- A UXCel lesson says custom cursors "often trade clarity for style" (search snippet). A claimed NN/g statistic ("72% of users feel positively toward custom cursors") appears only on a tutorial site with no traceable NN/g source, so treat it as **unverified**. — [UXCel](https://app.uxcel.com/glossary/cursors); [search context](https://expertbeacon.com/how-to-make-a-custom-mouse-cursor-with-css-and-javascript-the-ultimate-2650-word-guide/)
- Bubble cursor (Grossman & Balakrishnan, CHI 2005): an area cursor that resizes its activation area so exactly one target is selectable at a time. It is equivalent to expanding each target to its Voronoi cell, and it "significantly outperforms the point cursor and the object pointing technique." — [Grossman & Balakrishnan CHI 2005 (PDF)](https://www.dgp.toronto.edu/papers/tgrossman_CHI2005.pdf); [ACM DOI](https://dx.doi.org/10.1145/1054972.1055012)
- Limitation: the benefit "highly depends on the density of the targets," because Voronoi cells shrink in clusters. Bubble Lens (Mott & Wobbrock, CHI 2014) automatically magnifies small, dense targets in both visual and motor space, giving a **10.2% decrease in movement time and 37.9% fewer errors** vs the bubble cursor. — [Bubble Lens project](https://depts.washington.edu/acelab/proj/bubblelens); [Mott & Wobbrock CHI 2014 (PDF)](https://faculty.washington.edu/wobbrock/pubs/chi-12.05.pdf)
- Related techniques: Starburst (Baudisch et al., AVI 2008) reshapes the tiles of clustered targets. DynaSpot is an area cursor whose size depends on pointer speed. — [Starburst PDF](https://microsoft.com/en-us/research/wp-content/uploads/2016/02/2008-Baudisch-AVI08-Starburst.pdf); [DynaSpot PDF](https://web.media.mit.edu/~labrune/publications/2009.CHI_dynaspot.pdf)
- Anchored captions in the wild: GitHub's arc hover shows a structured card (PR, repo, timestamp, language, locations). COBE anchors DOM labels to 3D points with CSS Anchor Positioning and exposes a 0/1 "behind globe" variable to fade them. — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/); [COBE README](https://raw.githubusercontent.com/shuding/cobe/HEAD/README.md)

### Inferences
- (Inference) Keeping the **default OS cursor** is defensible and matches accessibility guidance. The craft moves into the scene (hairline ring, caption), not into the cursor. Keep it that way, but switch to `cursor: grab/grabbing` while dragging the record and `pointer` when a light is resolved.
- (Inference) strayhum's 14 px radius is a capped bubble cursor. Possible upgrades from the literature: (a) a DynaSpot-style radius that grows when the pointer moves fast and shrinks when it moves slowly; (b) a Bubble-Lens-style local magnification in dense clusters (Europe, US East Coast), such as gently pushing neighbouring lights apart or scaling them up within ~40 px; (c) hysteresis, where the current target stays selected until another light is clearly closer, so captions don't flicker between near-equidistant stations.
- (Inference) Captions should behave like COBE labels. They stay anchored to the light, fade when the light rotates behind or under the UI, and flip side near screen edges. A serif-italic city with mono meta matches the "structured card" pattern (GitHub) with more editorial taste.

### Gaps
- I found no NN/g article specifically on custom cursors. Its hover and tooltip articles were not fetched in this pass.
- I found no published Awwwards juror statement specifically on magnetic buttons or cursor followers.

## 4. UI sound design: guidance, volume/frequency, avoiding fatigue, loved examples

### Takeaway
Material's sound guidance sets a hierarchy. Rare, distinctive "hero" sounds go on emotional moments. Frequent feedback sounds must be shorter and tolerable on repeat. Silence is the default. For strayhum this means the needle-drop thump is the hero sound and should stay rare and consistent, while the crackle is ambient and must be quiet and loop-tolerant.

### Cited Findings
- Material Design: "Hero sounds are representations of a product and brand that highlight an important moment, evoke an emotional state, or express celebration. Hero sounds occur infrequently, and because of their prominence, they should be applied in consistent ways." (search snippet; page JS-rendered) — [Material: Applying sound to UI](https://m2.material.io/design/sound/applying-sound-to-ui.html)
- Material: frequent sounds "should generally be shorter than hero sounds and crafted in a way that is suitable for being played multiple times"; "Sound can be applied to interactions by linking an action, or a state change, to an audio cue." The sound-choreography page ranks priority as brand > hero > alerts > primary UX > secondary UX. Silence is part of the design ("in many instances, sound isn't needed"). (search snippets) — [Material: Applying sound to UI](https://m2.material.io/design/sound/applying-sound-to-ui.html); [Material: Sound choreography](https://m2.material.io/design/sound/sound-choreography.html); [Material: About sound](https://m2.material.io/design/sound/about-sound.html)
- Google Design's essay "Designing Sound and Silence" exists as the companion article, but it returned 403 and could not be quoted. — [Google Design on Medium](https://medium.com/google-design/designing-sound-and-silence-1b9674301ec1)
- Google's earcon guidance (Assistant, Android XR glasses) treats earcons as short, branded state cues. Not fetched in detail. — [Google Assistant earcons](https://developers.google.com/assistant/conversation-design/earcons); [Android AI glasses earcons](https://developer.android.com/design/ui/ai-glasses/guides/interaction/earcons)
- Igloo Inc ties sound effects to particle movement, a loved example of sound synced to motion. — [Awwwards: Igloo Inc case study](https://www.awwwards.com/igloo-inc-case-study.html)
- Autoplaying site music is commonly perceived as intrusive and is blocked by browsers. — [UX Collective](https://uxdesign.cc/back-when-websites-had-a-pulse-cccab1e4ab8c)

### Inferences
- (Inference) Hierarchy for strayhum: **hero** = the needle-drop thump (only on "Drop the needle" / pick, never on hover). **Ambient** = vinyl crackle (low level, ducked under the station audio, fading out a few seconds after the stream starts so it doesn't fatigue). **Secondary UX** = hover should stay silent; with 11k lights, a hover tick would fire constantly and become the fatigue case Material warns about.
- (Inference) Because browsers block autoplay, the first user gesture is the natural moment to unlock audio. The thump on the first "Drop the needle" press then doubles as the audio unlock. That is ideal, because the first sound the user hears is the hero sound.
- (Inference) Provide a persistent, quiet sound toggle (and respect `prefers-reduced-motion` as a proxy for a "calm" preference), since sound-on-by-default is a known complaint.

### Gaps
- No numeric guidance on loudness (LUFS/dB) or earcon duration was found in the sources retrieved. Apple HIG audio pages, Teenage Engineering and named sound designers (such as the Lisa Kori Chung essay in the brief) were not reached in this pass.

## 5. Ambient/idle UI: hiding chrome, fade timings, keeping discoverability; music-app "screen-saver" modes

### Takeaway
I found little primary material. The only hard numbers are GitHub's 600 ms crossfade for the poster→WebGL swap, Stripe pausing animation during scroll, and GitHub's 6%-per-frame easing toward targets. No source gave canonical auto-hide durations for immersive sites or for Apple Music / Spotify Canvas.

### Cited Findings
- GitHub crossfades plus scales the placeholder→globe over 600 ms using the Web Animations API, with no DOM thrash. — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Stripe pauses globe animation during scroll (debounced) "so the globe spins without visual hiccups," and moves the globe off-screen once the page scrolls past it. — [Stripe Blog](https://stripe.com/blog/globe)
- GitHub's per-frame exponential approach: "for every frame we step 6% closer to the target." — [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)

### Inferences
- (Inference) strayhum's 12 s idle fade is in a reasonable range for an "ambient display" mode, but discoverability depends on the return path. Any pointer move or key should restore the chrome quickly (around 150–250 ms) while the fade-out stays slow (around 600–1000 ms, borrowing GitHub's 600 ms as a floor). This asymmetry is a common motion convention, not something a source here prescribes.
- (Inference) While idle, keep one minimal, always-visible anchor (the current station caption or a dim "Drop the needle" ring) so a returning user immediately knows what to do. That matches the "conceals details for discovery" brief without hiding the primary action.

### Gaps
- No primary source found for auto-hide timings (YouTube, Apple Music full-screen, Spotify Canvas) or for juror opinions on ambient UI.

## 6. Button and control craft: ring/play buttons, toggles, pressed states, elegant focus rings on dark backgrounds

### Takeaway
On a dark, glowing scene, the elegant and conformant focus ring is a **two-colour indicator**: an outline plus an offset box-shadow band, shown with `:focus-visible`. A light/dark pair with at least 9:1 contrast between the two colours guarantees one of them meets 3:1 against any background. For press and confirm feedback, the globe precedents use an expanding ring that fades, plus spring easing on pop-in elements.

### Cited Findings
- W3C technique C40 creates a two-colour focus indicator so it contrasts with all components. Combine `outline` and `box-shadow` with `:focus` or `:focus-visible`. Don't rely on `outline: none` + box-shadow alone. If the two colours have ≥9:1 contrast with each other, at least one meets 3:1 against any solid background. — [W3C WCAG 2.2 Technique C40](https://www.w3.org/WAI/WCAG22/Techniques/css/C40); [WCAG 2.2 Understanding Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance)
- Sara Soueidan's guide covers designing WCAG-conformant focus indicators and notes that browser default contrast is inconsistent. A secondary summary says to flip the colour order (white outermost) when most components are dark. — [Sara Soueidan, focus indicators guide](https://www.sarasoueidan.com/blog/focus-indicators/); [summary](https://anthonycosgrave.github.io/fasthtml-web-a11y/focus-indicators)
- Fixing the "double focus ring" problem with modern CSS. — [Piccalil.li](https://piccalil.li/blog/taking-a-shot-at-the-double-focus-ring-problem-using-modern-css/)
- Pins that pop out with spring easing gave a "polished feel" (Shopify). Confirmation uses "one ring that scales up and immediately fades out" (GitHub). — [Shopify Engineering](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe); [GitHub Blog](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)

### Inferences
- (Inference) For the 58 px "Drop the needle" ring, the focus state could reuse the hairline hover-ring language: a second concentric hairline ring at +4 px offset (white at ~90%), plus a dark 1 px separator via box-shadow. That is conformant with C40 and visually native to the "record of light" identity.
- (Inference) Hover scale 1.06 is fine. Pressed states usually read best with a quick dip (around 0.96) and a spring back on release, paired with the thump and a single expanding ring (GitHub's landing ring) so sight, sound and touch land on the same frame. Mono uppercase text buttons need a visible non-colour hover change (underline or tracking shift), not just an opacity change, on a dark field.

### Gaps
- No primary source gave studio-level specs for ring/play buttons (sizes, stroke widths) or magnetic-button guidance. Apple HIG button pages were not fetched.
