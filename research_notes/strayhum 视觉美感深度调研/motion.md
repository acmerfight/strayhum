# Motion design and choreography for strayhum (rotating light-record)

Scope: motion principles and numeric parameters (durations, easing, inertia, stagger) for a three.js "Earth as a vinyl record of light" experience. Product facts used in derived calculations come from the brief: idle 0.045 rad/s, hover slows to 0 by exponential approach, flick by drag, first drop 3.4 s with easeInOutCubic (often more than one full turn), needle retract 0-30% / extend 70-100%, intro text 1.8 s blur+fade+12px rise at 1.1/1.5/2.2/2.8 s with cubic-bezier(0.2,0.7,0.1,1), city name 1.4 s blur(12px) to 0, twinkle sin ±18%.

## 1. Physical rotation: how real turntables start and stop, and how to model spin (springs vs cubic easing)

### Takeaway
A real direct-drive deck reaches 33⅓ rpm in 0.7 s and holds speed to within 0.025%; belt-drive decks take about 3-5 s to settle. Both behave like a motor pulling a mass toward a target speed, not like a symmetric ease-in-out. Apple, Motion (Framer) and react-spring all treat critically damped or near-critically damped springs as the default because they keep any velocity already present. A fixed easeInOutCubic cannot do that: it always starts from rest, and its peak speed is 3x its average speed.

### Cited Findings
- Technics SL-1200MK7 spec: starting torque 0.18 N·m, build-up time **0.7 s from standstill to 33⅓ rpm**, wow and flutter **0.025% W.R.M.S.** — [Panasonic SL-1200MK7 spec sheet (PDF)](https://help.na.panasonic.com/wp-content/uploads/2024/11/SL1200MK7_Specifications_US_1.pdf); the SL-1200G is also listed at 0.7 s and 0.025%, with 3.3 kg·cm torque — [SL-1200G catalog (PDF)](https://help.na.panasonic.com/wp-content/uploads/2024/11/SL-1200G_Catalog_US_0512.pdf), [Technics SL-1200G specs](https://technics.com/ca/products/grand-class/sl1200g-series/sl-1200g.specs.html)
- Stereophile measured 0.014% wow and flutter on an SL-1200G, better than the official spec. Wikipedia gives 0.01% for the 2016 Grand Class models, which conflicts with Panasonic's 0.025% — [Stereophile SL-1200G review](https://stereophile.com/content/technics-sl-1200g-turntable); [Wikipedia SL-1200](https://en.wikipedia.org/wiki/Technics_SL-1200)
- Belt-drive start-up, measured by HiFi News lab tests: Pro-Ject X1 "~3-4 secs"; Pro-Ject X2 "4-5 secs"; Pro-Ject Signature 12.2 (flywheel) "time to audible stabilisation 4-5 sec"; Debut PRO S 3-4 s — [HFN X1](https://hifinews.com/content/pro-ject-audio-systems-x1-turntable-lab-report), [HFN X2](https://hifinews.com/content/pro-ject-audio-systems-x2-turntable-lab-report), [HFN Signature 12.2](https://www.hifinews.com/content/pro-ject-signature-122-turntablearm-lab-report), [HFN Debut PRO S](https://www.hifinews.com/content/pro-ject-debut-pro-s-turntable-package-lab-report)
- Apple (WWDC23 "Animate with springs") on the physics: a spring is defined by "the object's mass, the spring's stiffness, and the damping"; bounce > 0 overshoots; "When bounce is 0, we get this smooth curve with a long tail gradually going towards its target"; Apple calls the three regimes underdamped, critically damped and overdamped, or "bouncy, smooth, and flattened" — [WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/)
- Apple on curves versus springs: an ease curve "is just a prespecified curve, so there's no way to represent an initial velocity". "Springs are the only type of animation that maintains continuity both for static cases and cases with an initial velocity". When a spring is retargeted it "uses the velocity it had when it was retargeted as the initial velocity", so interruptions "feel smooth and natural" — [WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/)
- Apple's parameters: `duration` is "a perceptual duration", and bounce runs from -1 to 1. Conversion with mass = 1: stiffness = (2π ÷ duration)². Apple's default is bounce 0: "When you're not sure, use a spring with bounce 0". About 15% bounce "doesn't feel very bouncy yet" but feels more brisk, 30% is noticeably bouncy, and Apple advises caution above about 0.4. Bounce "can also make sense when you want an animation to feel more physical, like if it's going to be used at the end of a gesture" — [WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/)
- Apple separates *settling duration*, which is unpredictable, from *perceptual duration*. Completion handlers fire on the perceptual duration — [WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/)
- Motion (formerly Framer Motion) `spring` docs list defaults of duration 800 ms, **bounce 0.25**, damping 10, mass 1, stiffness 1 (as listed), restSpeed 0.1, restDelta 0.01. `visualDuration` is "the time … the animation will take to visually appear to reach its target". A `visualDuration` spring "incorporates the velocity of any animation or gesture it interrupts", but "a spring set with `duration` always lasts exactly its duration, so it starts from rest and ignores `velocity`" — [motion.dev/docs/spring](https://motion.dev/docs/spring). (The listed stiffness default of 1 looks inconsistent with the bounce/duration defaults. Treat it as unverified.)
- react-spring defaults are mass 1, **tension 170, friction 26**. Presets: gentle 120/14, wobbly 180/12, stiff 210/20, slow 280/60, molasses 280/120 — [react-spring configs](https://react-spring.dev/common/configs)
- Material 3 Expressive spring tokens, reported by third-party implementations rather than the official spec: standard spatial default stiffness 700, damping ratio 0.9; expressive spatial default stiffness 380 with damping ratio 0.8 [M3EMotion](https://pub.dev/documentation/m3e_slider/0.0.2/common_m3e_common/M3EMotion-class.html) or 0.73 [material_expressive](https://pub.dev/documentation/material_expressive/0.8.0/) (the two disagree). "Effects" springs (colour, opacity) use damping ratio 1, with no bounce.

### Inferences (derived, not sourced)
- **Scale of real record motion.** 33⅓ rpm is 3.49 rad/s. The Technics reaches it in 0.7 s, an average of about 5 rad/s². strayhum idles at 0.045 rad/s, one turn per ~140 s, which is 1/78 of record speed. That fits "a record of the planet" rather than a playing record. The calm comes from this slowness, so keep it.
- **easeInOutCubic peaks at 3x its average speed.** The derivative of 4t³ at t = 0.5 is 3. A 3.4 s drop through 1 turn averages 1.85 rad/s and peaks at about **5.5 rad/s (~53 rpm)**; 1.5 turns peaks at about 8.3 rad/s (~79 rpm). That is faster than a 45 rpm single and 120-180x the idle speed, across a full-screen disc. Peak-to-mean ratios for alternatives: easeInOutSine π/2 ≈ 1.57x, easeInOutQuad 2x, a trapezoidal "motor" profile about 1.2-1.3x. This is the strongest numeric reason the drop can feel artificial and risk motion sickness (see §5).
- **Why easeInOut reads as artificial for rotating mass.** (a) It is symmetric, but real decks are asymmetric: motor torque spins them up quickly, and friction or the brake stops them in a different way. (b) It starts from zero velocity, so it discards idle or flick velocity, which is exactly the discontinuity Apple describes. (c) Its acceleration changes continuously with no "cruise" phase, while a heavy platter visibly cruises.
- **Recommended model for the drop.** Animate angular *velocity*, not angle. Use a first-order (exponential) approach to a capped cruise speed, with a time constant around 0.25-0.4 s, about Technics-like given 0.7 s to ~95%. Then land on the target angle with a critically damped spring on angle (bounce 0) that is seeded with the current velocity. In Apple terms: stiffness = (2π/d)², and critical damping c = 2√k = 4π/d. For bounce 0, Apple's damping formula reduces to 4π/d; the fetched transcript text read "1 - 4π × bounce ÷ duration", which looks garbled, but 4π/d is consistent with critical damping. With d ≈ 1.2-1.6 s, the position at t = d is about 98.6% of the way, since (1+2π)e^(-2π) ≈ 0.014.
- Spring equivalents: react-spring's default 170/26 has damping ratio ≈ 0.997, which is effectively critical, with a perceptual period ≈ 0.48 s. "slow" (280/60, ζ ≈ 1.8) and "molasses" (280/120, ζ ≈ 3.6) are overdamped. Overdamped springs suit a "heavy record settling under the needle" feel.
- **Hover slowdown.** The existing exponential approach is physically right; it is viscous braking. A time constant of about 0.5-0.8 s would match the 0.7 s deck feel. Avoid anything under about 0.3 s, which reads as a "stop" rather than a "settle".
- **Flick.** Use exponential velocity decay (viscous friction). Do not use cubic deceleration. Hand the flick velocity straight into the same velocity state, so flick, idle, hover and drop are one continuous system.
- **Wow and flutter.** Real speed variation of 0.014-0.025% is imperceptible. Adding visible speed wobble "for realism" would be fake. If the idle should feel alive, the variation should be far under the threshold of conscious notice.

### Gaps
- Inertia/decay defaults in Motion/Popmotion (power, timeConstant) could not be verified: the motion.dev inertia page returned 404. Values commonly quoted from memory (timeConstant ≈ 700 ms, power ≈ 0.8) are unconfirmed.
- I found no manufacturer spec for SL-1200 stop or brake time, or for Rega start-up time.
- Official m3.material.io spring token values could not be fetched; the page rendered empty.

## 2. Choreography: Disney principles in UI, Material, Apple HIG and IBM Carbon (exact curves and durations)

### Takeaway
Design systems keep most UI motion between 70 and 700 ms (Carbon) or 50 and 1000 ms (M3), and reserve "expressive" motion for "occasional, important moments". Longer movement should take longer. strayhum's intro curve (0.2,0.7,0.1,1) is a near-relative of M3's emphasized-decelerate curve. Its long durations of 1.4-3.4 s sit well beyond product-UI tokens, in cinematic territory, which suits a once-per-session overture but not repeated interactions.

### Cited Findings
- IBM Carbon easing (cubic-bezier). Productive: standard (0.2, 0, 0.38, 0.9), entrance (0, 0, 0.38, 0.9), exit (0.2, 0, 1, 0.9). Expressive: standard (0.4, 0.14, 0.3, 1), entrance (0, 0, 0.3, 1), exit (0.4, 0.14, 1, 1) — [Carbon motion](https://carbondesignsystem.com/elements/motion/overview/)
- Carbon durations: fast-01 70 ms, fast-02 110 ms, moderate-01 150 ms, moderate-02 240 ms, slow-01 400 ms, slow-02 700 ms. "Reserve expressive motion for occasional, important moments" (examples: opening a new page, the primary action, system alerts). "Productive motion is significantly faster than expressive motion." "The larger the change in distance (traveled) or size (scaling) of the element, the longer the animation takes" — [Carbon motion](https://carbondesignsystem.com/elements/motion/overview/)
- Material 3 emphasized decelerate = Cubic(0.05, 0.7, 0.1, 1.0) — [Flutter Easing.emphasizedDecelerate](https://api.flutter.dev/flutter/material/Easing/emphasizedDecelerate-constant.html); emphasized accelerate = (0.3, 0, 0.8, 0.15), used for exits — [Flutter Easing.emphasizedAccelerate](https://api.flutter.dev/flutter/material/Easing/emphasizedAccelerate-constant.html), [MDC-Android Motion.md](https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md); M3 duration tokens run from Short1 50 ms to ExtraLong4 1000 ms — [Flutter Easing class](https://api.flutter.dev/flutter/material/Easing-class.html) / community references (official token page not retrieved)
- Apple HIG: feedback animation should be brief and precise. "Gratuitous or excessive animation can distract people or make them feel disconnected or physically uncomfortable", "especially in an app that doesn't provide an immersive experience". Apple also says to let people cancel animations instead of waiting, "especially if they have to experience the animation more than once" — [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- Willenskomer's "UX in Motion" principles (2017): *offset and delay* staggers elements that move together to show they are related but distinct, and comes from Disney's "follow through and overlapping action"; *obscuration* (frosted-glass hinting) and *parenting* define object relationships — [UX Mag manifesto](https://uxmag.com/articles/creating-usability-with-motion-the-ux-in-motion-manifesto), [Medium UX in Motion](https://medium.com/ux-in-motion/a87a4584ddc)
- Apple's spring guidance on character: "Think about what kind of character your app has. Is it serious or playful? Should it feel relaxed or fast-paced?" Pick the duration first, then add bounce — [WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/)

### Inferences
- strayhum's text curve, cubic-bezier(0.2,0.7,0.1,1), is close to M3 emphasized decelerate (0.05,0.7,0.1,1). It has a slightly gentler start and the same long settle, so it is a defensible "arrive and settle" curve. Carbon's expressive entrance (0,0,0.3,1) is a softer alternative.
- Disney principles mapped to strayhum:
  - **Anticipation**: a tiny counter-rotation or pause before the drop. Use it sparingly, because a record does not wind up.
  - **Slow in/slow out**: already present, but make it *asymmetric* (see §1).
  - **Follow-through and overlapping action**: the needle should finish settling after the record arrives, and the city name should start as the needle touches down, not on a fixed clock.
  - **Arcs**: the needle tip should travel along the groove's circular arc, not a straight chord.
  - **Secondary action**: twinkle and lights.
- Carbon's "longer distance → longer duration" rule argues for scaling drop duration with angular distance, and for choosing the shortest rotational path instead of adding extra full turns. Extra turns raise peak speed without carrying any information.
- Overlap rather than sequence: the drop currently runs three serial phases (retract 0-30%, turn, extend 70-100%). Professional choreography would overlap them, starting the needle descent while the record is still decelerating (about the last 20-25% of the turn) so that the record settles and the stylus lands together. That is follow-through and overlapping action.

### Gaps
- Material's own "container transform" and choreography pages (m3.material.io) did not render. Durations for container transform (commonly about 300-500 ms) are unverified here.

## 3. Intro sequences, title design and blur reveals

### Takeaway
I found no primary source for a "first 3 seconds" rule, and the title-design interviews found do not give timings. Two facts do bear on blur. WCAG counts blur and opacity changes as *not* "motion animation", so they are vestibular-safe. Animating CSS blur is expensive, according to the Chrome team. Blur-reveal text is also now a widely sold template effect (Framer marketplace), so heavy reliance on it risks reading as generic. That last point is an inference.

### Cited Findings
- WCAG 2.3.3: "Motion animation does not include changes of color, blurring, or opacity". However, "an element which moves into place or changes size while appearing is considered to be animated" — [W3C Understanding 2.3.3](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html)
- Chrome team: "animating a blur is not really an option as it is very slow". Their workaround is to pre-compute blur levels and cross-fade them — [Chrome for Developers, "Animating a blur"](https://developer.chrome.com/blog/animated-blur/)
- Blur text reveals are sold as stock components ("polished and modern … perfect for hero sections, landing pages, portfolios"). A Codrops tutorial credits Rauno's "Blur reveal" as its inspiration — [Framer marketplace unblur text reveal](https://www.framer.com/marketplace/components/unblur-text-reveal), [Codrops 2024](https://tympanus.net/codrops/2024/04/23/blurry-text-reveal-on-scroll); one component advises animating whole words "for a cleaner rhythm and better performance"
- Kyle Cooper's Se7en titles were assembled largely by hand, and he speaks of loving "the imperfection of handmade things". The handwritten type exists "because the killer keeps those journals", meaning the motion and type grow from the story's own material — [Watch the Titles interview](https://www.watchthetitles.com/?p=522), [Art of the Title: Se7en](https://www.artofthetitle.com/title/se7en/)

### Inferences
- strayhum's intro text ends at 2.8 s + 1.8 s = **4.6 s**, overlapping a 3.2 s light-up. That is within "title sequence" length and well beyond UI tokens (Carbon maxes at 0.7 s), which is fine once per visit. It should be skippable, or shortened on return visits, per Apple's guidance on repeated animations.
- The stagger gaps (0.4, 0.7, 0.6 s) are irregular. If they are not tied to something on screen, such as a specific light cluster switching on, they may read as arbitrary. Linking each line to a visual event is the Cooper idea of motion grown from the content's own material, applied here.
- Blur: keep blur radius modest on large type (≤6-8 px), or reveal through the *light itself*: luminance rising, a slight bloom, letter-spacing settling. That makes the text look lit like the cities instead of de-focused like a camera. This is an aesthetic inference. Using blur on both the intro *and* every city reveal repeats one trick; vary it.
- Performance: in three.js, do blur reveals in a shader or pre-blurred cross-fade rather than CSS `filter: blur()` over a WebGL canvas, per the Chrome cost note.

### Gaps
- No primary sources were retrieved for Saul Bass, Imaginary Forces, or "first 3 seconds" web-experience theory. Treat any such claims as unsourced.
- No primary designer critique of blur reveals as "cheap" was found. The overuse judgment is inference only.

## 4. Slowness, calm technology and ambient motion for an app left open for hours (ma, slow tech, breathing, twinkle)

### Takeaway
Calm technology says ambient motion should live in the periphery, move to the centre only when it matters, and "offer, but not demand". The Dangling String's quiet state was "a small twitch every few seconds". Physiology gives a natural calm reference near 0.1 Hz (6 breaths per minute). Real starlight twinkles much faster, from several times per second up to ~200 Hz, which reads as nervous. A city "breathing" should therefore be slow, small and non-uniform, not star-like.

### Cited Findings
- Weiser and Brown: "A calm technology will move easily from the periphery of our attention, to the center, and back"; "Technologies encalm as they empower our periphery"; "The individual, not the environment, must be in charge of moving things from center to periphery and back"
- On the Dangling String: on a quiet network, "a small twitch every few seconds", while a busy network gives "a madly whirling string"; "the gentle waving of the string moves easily to the background" — [Weiser & Brown, Designing Calm Technology (calmtech.com)](https://calmtech.com/papers/designing-calm-technology)
- Hallnäs and Redström, "Slow Technology – Designing for Reflection", *Personal and Ubiquitous Computing* 5:201-212 (2001): slow technology is a design agenda aimed at reflection and mental rest, not efficiency — [DOI 10.1007/PL00000019](https://unpaywall.org/10.1007%2FPL00000019), [Linn et al. IDSA10 summary](https://people.cs.vt.edu/~aislingk/papers/linn_IDSA10.pdf)
- Resonance breathing: maximum heart-rate-variability effects usually occur near **0.1 Hz (6 breaths/min)**. Individual resonance ranges from about 4.5 to 7.0 breaths/min (0.075-0.117 Hz) — [Lehrer & Gevirtz 2014](https://doi.org/10.3389/fpsyg.2014.00756), [Shaffer & Meehan 2020](https://frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2020.570400/full)
- Atmospheric scintillation: fluctuations measured with a peak around 200 Hz; "abrupt signal variations of 10 to 50% every 1 to 50 ms" — [arXiv 1804.01251](https://arxiv.org/pdf/1804.01251); a star's apparent position shifts "several times per second" — [Scientific American](https://www.scientificamerican.com/article/what-makes-stars-twinkle/)

### Inferences
- **Idle is already "slow technology" grade.** One turn per ~140 s is roughly 14 breaths per turn at 0.1 Hz. After landing, real Earth rate (7.29×10⁻⁵ rad/s) is effectively stillness, so change is only noticed over minutes. That suits a page left open for hours.
- **Twinkle.** ±18% with a pure sine is strong and regular. For a page left open for hours, suggested values (inference):
  - amplitude ±4-10%
  - per-light frequencies in 0.03-0.3 Hz, centred near 0.1 Hz, with randomised phase and frequency
  - smooth noise (1D simplex/Perlin) rather than sine, so there are no visible periodic beats or "marquee" synchrony
  - a slow "breath" of the whole field at ~0.08-0.1 Hz with ≤3% amplitude, as an optional ambient layer
  Avoid anything ≥1 Hz in bulk: it reads as star scintillation or flicker, and is nervous. City lights viewed from orbit are not usually described as twinkling (unsourced), so less is more realistic too.
- **Ma / yohaku.** Treat stillness as a designed state: after the drop and the city reveal, let nothing new start for several seconds, and let the empty "record" area (ocean or dark) stay unanimated. This rests only on general knowledge of the concepts; see Gaps.
- Calm-tech control principle: hover-to-stop is good, because the user moves the record from periphery to centre. Any autonomous attention-grabbing (auto-drops, pulsing hints) should be rare and user-invited.

### Gaps
- No primary sources were retrieved on Japanese ma/yohaku aesthetics or Amber Case's calm-tech principles in this pass.
- No perceptual study was found specifying the twinkle frequency at which ambient flicker turns from "alive" to "nervous". The ranges above are inferred from breathing and scintillation data.

## 5. Motion sickness and vestibular safety for large rotating areas

### Takeaway
Large-area and full-screen motion is the main vestibular trigger, and Apple's App Store reduced-motion criteria explicitly name **spinning and vortex effects** as things to disable or replace. strayhum's full-screen disc rotation, especially the multi-turn drop peaking above 50 rpm, is exactly that class. Fades, colour and blur are the safe substitutes.

### Cited Findings
- Val Head: "Animations that move an object across a large amount of space are most apt to trigger a negative response for someone suffering from a vestibular disorder" — [A List Apart, Designing Safer Web Animation for Motion Sensitivity](https://alistapart.com/article/designing-safer-web-animation-for-motion-sensitivity)
- Head's talk: triggers vary by person. Some people with vestibular disorders could play first-person games with full-screen motion but were triggered by a desktop app's full-screen wipe transition. Colour changes, opacity fades and small movements are "not on the list of potentially triggering motion" — [Val Head, Making Motion Inclusive (slides)](https://noti.st/valhead/PkWS2k/slides)
- WCAG 2.3.3 (AAA): "Motion animation triggered by interaction can be disabled, unless the animation is essential". Parallax is the named trigger example. The criterion does not address rotation, area or speed thresholds — [W3C Understanding 2.3.3](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html)
- Apple App Store reduced-motion evaluation criteria: apps with multi-axis, multi-speed, **spinning, or vortex** effects should disable or change them when the user prefers reduced motion; suggested replacements are dissolve, highlight fade or colour shift — [App Store Connect Help: Reduced motion evaluation criteria](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria)
- Apple HIG: when Reduce Motion is on, minimise or eliminate animations — [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion)

### Inferences
- Under `prefers-reduced-motion`:
  - stop idle rotation, or keep only real Earth rate, which is imperceptible
  - replace the drop's turn with a cross-dissolve to the target orientation
  - keep the needle as a fade or brightness change
  - keep the 12 px text rise at most at 0 px, using fade/blur only (WCAG counts blur and opacity as non-motion)
- Even without the reduced-motion preference, cap drop peak angular speed (for example ≤ 3.5 rad/s, about 33⅓ rpm, as a physically grounded ceiling). Prefer the shortest path, under about 180°, instead of adding full turns. Under easeInOutCubic, one turn in 3.4 s already peaks at ~5.5 rad/s (§1).
- Rotation about the view axis keeps the centre nearly still while edges move fastest. Keeping key text near the centre and avoiding fast edge motion reduces the "vortex" impression.

### Gaps
- No published numeric threshold (deg/s or area %) for safe rotation was found in WCAG, Apple or Val Head sources.

## 6. Generative and light artists: noise versus sine, randomness, slowness

### Takeaway
The clearest primary statement comes from Zach Lieberman: noise makes computer motion lifelike, but use it "like salt". Anadol credits Perlin noise as an early influence. No retrieved source ties teamLab or Ikeda to specific noise or slowness parameters.

### Cited Findings
- Lieberman: "I love to use noise functions (which are a kind of randomness) to make things more lifelike and less rigid"; "randomness and noise can help us make forms that are more organic and playful"; "It's like salt; you can use it to flavour a dish but too much salt can ruin a dish too" — [M+ Magazine, Spirit of Blobs](https://magazine.mplus.org.hk/spirit-of-blobs/en)
- Refik Anadol credits Ken Perlin's noise algorithm as an influence on his early computational work, and describes "data painting" where pigment "moves in a dynamic context" — [Cool Hunting studio visit](https://coolhunting.com/culture/studio-visit-artist-refik-anadol)
- teamLab say they are less interested in reproducing natural forms than in evoking a bodily sense of connection through density and movement; *Dissipative Figures* simulates air movement around figures and flocks — [designboom interview](https://www.designboom.com/art/teamlab-borderless-continuity-evolving-worlds-perception-interview/), [Pace Gallery journal](https://www.pacegallery.com/journal/teamlab-members-discuss-their-latest-exhibition-pace-and-their-scenography-debut-turandot-opera-and-collaborative-art-making-today/)

### Inferences
- Replace sine twinkle with low-frequency noise per light (see §4). Keep the noise "salt-level": small amplitude, slow, and not on every light at once. A subset of brighter or bigger cities, or a few percent of lights, could carry visible variation while the rest stay steady. Steady majorities make the variations read as life rather than noise.
- Mixing one slow deterministic motion (rotation) with sparse stochastic detail (light flicker) is a common generative-art balance. This is inference; no source was retrieved for it as a stated principle.

### Gaps
- No primary sources were retrieved for Ryoji Ikeda, Tyler Hobbs (flow fields) or teamLab statements on speed or slowness.

## 7. Needle / tonearm motion: real cueing and a thread-of-light needle

### Takeaway
Real cue lifts are hydraulically damped with very viscous silicone. The lift is quick and the *descent* is slow and overdamped, with no bounce, because a bouncing stylus is a failure. One measured descent took 6.14 s, which is anecdotal. A light-thread needle should therefore retract briskly and descend slowly with a soft, overdamped landing, not overshoot.

### Cited Findings
- Cue lifters are damped with very high-viscosity silicone, about 300,000 cSt recommended (hobbyists use 300k-500k cSt). Too much fluid makes the arm drop too slowly; degraded fluid gives a "drop-dead" fast fall — [webspareparts.eu damping oil](https://www.webspareparts.eu/fr/products/tonearm-cueing-lever-damping-oil-300-000-cst-300k-1-ml), [AudioKarma Dual CS-5000 cue thread](https://audiokarma.org/forums/threads/dual-cs-5000-cue.1114044/), [AudioKarma Technics SL-D2 damping](https://audiokarma.org/forums/threads/technics-sl-d2-tone-arm-damping.850300/)
- One owner timed a Linn Ittok/Ekos cue descent from horizontal to record at **6.14 s**. This is forum anecdote and hard to repeat — [Naim community](https://community.naimaudio.com/t/ittok-arm-lift-damping/25193)
- Apple: bounce suits gesture endings and physical feel, but bounce 0 gives "a smooth curve with a long tail"; negative bounce gives "flattened" (overdamped) springs — [WWDC23 10158](https://developer.apple.com/videos/play/wwdc2023/10158/)

### Inferences
- **Asymmetry.** Retract (lift) in about 0.3-0.6 s with an ease-out such as Carbon expressive entrance (0,0,0.3,1). Descend in about 1.2-2.0 s with an overdamped spring, Apple bounce about -0.2 to -0.4 or react-spring "slow" (ζ ≈ 1.8). That is a stylized compression of the real 2-6 s damped descent. The current symmetric 30% / 30% split of a 3.4 s drop (~1 s each) does not express this.
- **No overshoot on touchdown.** Overshoot would read as a skipping stylus. Express "contact" with a brief luminance or bloom pulse at the tip (≤150-250 ms, Carbon fast/moderate range) and perhaps a faint ring in the groove, not with positional bounce.
- **Lead with the tip.** For a thread of light, let the tip move first and the length follow with a slight lag, using offset and delay (overlapping action). On retract, the thread could gather toward its base. On descent, the tip leads along an arc, the tonearm's real path, and the body "draws in" behind it.
- **Overlap with the record.** Begin the descent while the record is in its final ~20-25% of deceleration, so touchdown coincides with the record settling. Trigger the city name reveal from the touchdown event, so text appears because the needle "found" the city.
- **"Follow the groove".** A tonearm tracks inward slowly and continuously, so the needle slide should run at a constant, slow angular rate with only gentle start and stop, not a fast eased jump.

### Gaps
- No manufacturer-specified cue descent time was found. Values like "1-2 s" are not supported by retrieved sources; the only measurement is 6.14 s (anecdotal).
- No sources were found on animation designers' practice specifically for tonearm or needle motion.
