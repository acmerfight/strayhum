# Perception and motion evidence for strayhum's tap-to-music ritual

Scope: response-time thresholds, perceived waiting, feedback timing, deliberate "ritual" animation versus real latency, media start-up abandonment, motion durations, turntable physics, and immediate audio/haptic feedback. Research only; no code was touched.

Source note: items marked "(canonical, not re-fetched)" are well-known primary sources whose content I am confident of but did not re-open this session. Everything else was checked against a search result or fetched page this session.

Reference timeline for strayhum, taken from the brief:
- First drop of a visit: tap -> record turns 3.4-3.7 s -> needle lands (thump and crackle are the first sounds) -> music fades in over 2.4 s, audible about 1.5 s after landing -> **first music about 4.9-5.2 s after the tap**. The stream is usually ready 1-2 s after the tap, so **about 3-4 s of the wait is added by the design, not by the network**.
- Later drops: turn 1.4-3 s, so first music about 2.9-4.5 s after the tap.
- Before the app is ready (3-7 s on mobile), taps on the visible button do nothing.

---

## 1. Response-time thresholds (general, web, and audio-specific)

### Takeaway
Every framework agrees on roughly three thresholds. Under about 100 ms, the response feels caused by the user's own action. Under about 1 s, the user stays in flow. Past about 10 s, attention is lost. For sound, a tap's audio must start within about 20-70 ms to feel like the tap made it. strayhum's first sound arrives about 3.5 s after the tap. That is about 50x the audio-causality window and 35x the 100 ms "instant" limit, so the tap itself currently has no perceptible response apart from the visual turn.

### Cited Findings
- **Miller (1968):** the founding paper on conversational response time. It argued that responses to the activation of a control (such as a key press) need feedback within about 0.1 s, and that about 2 s is the limit for keeping a conversational train of thought — [Miller 1968, AFIPS FJCC, "Response time in man-computer conversational transactions"](https://dl.acm.org/doi/10.1145/1476589.1476628) (canonical, not re-fetched).
- **Card, Moran & Newell (Model Human Processor, 1983):** the perceptual processor cycle is about 100 ms (range about 50-200 ms). Events within one cycle fuse perceptually into one cause-and-effect event, which is the theoretical basis for the 100 ms "instant" limit — [Card, Moran & Newell, *The Psychology of Human-Computer Interaction*](https://doi.org/10.1201/9780203736166) (canonical, not re-fetched).
- **Nielsen's three limits:**
  - 0.1 s: the system feels like it is reacting instantaneously.
  - 1.0 s: the user's flow of thought stays uninterrupted, although they notice the delay.
  - 10 s: the limit for keeping attention. Beyond it, users want progress feedback and an expected end time.

  The article explicitly derives these from Miller 1968 and Card et al. 1991 — [NN/g, "Response Times: The 3 Important Limits"](https://www.nngroup.com/articles/response-times-3-important-limits/) (canonical, not re-fetched).
- **Doherty threshold (Doherty & Thadani, IBM 1982):** productivity rises sharply when the computer responds in under 400 ms. This comes from an IBM systems journal and white paper about productivity, not a peer-reviewed perception study, so treat it as an industry heuristic — [Laws of UX: Doherty Threshold](https://lawsofux.com/doherty-threshold/) (canonical, not re-fetched).
- **Google RAIL:**
  - Response: process input in under 50 ms so that visible feedback lands within 100 ms.
  - Animation: produce a frame in under 10 ms.
  - Load: interactive in under 5 s on the first load on mid-range mobile over slow 3G, and under 2 s on later loads.
  - RAIL's perception bands: 0-100 ms feels instant; 100-300 ms is a slight perceptible delay; 300-1000 ms reads as "part of a natural task progression"; past 1 s users lose focus; past 10 s they are frustrated and may abandon.

  [web.dev, "Measure performance with the RAIL model"](https://web.dev/articles/rail) (canonical, not re-fetched).
- **Interaction to Next Paint (INP), a Core Web Vital:** Good is ≤200 ms, Needs improvement is ≤500 ms, and Poor is >500 ms, measured at the 75th percentile of interactions. INP measures time to the next visual update after a tap. strayhum's turn starts on the tap, so it passes INP *only if the turn begins within 200 ms*. A dead button before the app is ready gives no paint at all, and would count as a failed or ignored interaction in user perception — [web.dev, "Interaction to Next Paint"](https://web.dev/articles/inp) (canonical, not re-fetched).
- **Audio feedback latency for touchscreen buttons (Kaaresoja, PhD thesis, Glasgow 2016):**
  - Recommended unimodal ranges: audio 20-70 ms, visual 30-85 ms, tactile 5-50 ms.
  - For combined visual-plus-audio feedback, the thesis suggests about 95 ms visual and 70 ms audio.
  - Follow-up work reports that audio or visual feedback arriving too early (<20 ms) can also hurt perceived simultaneity.

  [Kaaresoja thesis abstract, theses.gla.ac.uk/7075](https://theses.gla.ac.uk/7075); [Aalto "Impact activation" paper citing it](https://userinterfaces.aalto.fi/impact_activation/resources/impact-activation_CameraReady.pdf).
- **Audio-visual synchrony window (ITU-R BT.1359-1, 1998):**
  - Detectability thresholds: about +45 ms (sound leads picture) to −125 ms (sound lags picture).
  - Acceptability thresholds: about +90 ms to −185 ms.
  - People tolerate sound lagging picture far more than sound leading it.

  [ITU-R BT.1359-1](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf); summarized in [Wikipedia: Audio-to-video synchronization](https://en.wikipedia.org/wiki/Audio-to-video_synchronization).
- **Haptic latency:** in rod-tapping, a vibration-feedback latency of about 5.5 ms was already detectable and made surfaces feel "softer". Touch is the least latency-tolerant channel — [PubMed 28113957](https://pubmed.ncbi.nlm.nih.gov/28113957/).
- **Music-streaming benchmark (Spotify, 2010):** median time from pressing play to playback was **265 ms** (including cached tracks), with a 75th percentile of 515 ms and a 90th percentile of 1047 ms. Fewer than 1% of playbacks stuttered. Spotify treated low playback latency as a core product requirement — [Kreitz & Niemelä, IEEE P2P'10](https://www.csc.kth.se/~gkreitz/spotify-p2p10/kreitz-spotify-p2p10.pdf); [project page](https://www.csc.kth.se/~gkreitz/spotify-p2p10).

### Inferences
- **"Industry-best" responsiveness for a tap-to-sound product has two parts:**
  1. *Something* the user perceives as caused by the tap within about 100 ms. Ideally that includes sound within about 20-70 ms, because this is a music piece and sound is its native channel.
  2. The *payload* (music) within roughly 1 s, which keeps flow by Nielsen's and RAIL's limits.

  Spotify's 2010 median of 265 ms shows what listeners of a mainstream music service are used to. strayhum's first-drop music at about 5 s sits past RAIL's "lose focus" bound and halfway to Nielsen's 10 s attention limit.
- The visual turn starting on the tap probably meets the 100 ms visual limit, provided the render loop is warm. The *audio* channel is silent for about 3.5 s, though. Because the brief forbids new visual elements, sound is the only additional feedback channel available, and it currently goes unused at the moment of causality.
- **Synchrony:** if a motor or platter sound starts at the tap together with the turn, it should start at the same time as the visual or slightly after it, never before. Sound lagging by up to about 45-125 ms is undetectable, while sound leading by more than about 45 ms is detectable. Likewise, the thump should coincide with the visual landing within about +45/−125 ms.

### Gaps
- Apple HIG and Material publish no numeric feedback-*latency* targets that I could find; their guidance is qualitative ("respond immediately"). Material does publish animation *durations* (Section 4).
- I did not verify typical Web Audio output latency on mobile browsers (AudioContext `baseLatency`/`outputLatency`). Mobile output paths are often said to add tens of milliseconds or more, which would eat into the 20-70 ms audio budget, but I have no source for this.
- Jack, Stockman & McPherson (2018, QMUL) studied action-to-sound latency for percussive digital instruments. My recollection is that performers notice about 10-20 ms, but I did not verify the numbers this session: [paper PDF](https://qmro.qmul.ac.uk/xmlui/bitstream/handle/123456789/44614/Jack%20Action-sound%20Latency%202018%20Accepted.pdf?sequence=1). It is in any case about playing instruments, a stricter case than "tap to start".

---

## 2. Perceived waiting: occupied time, progress, masking animation, and the labor illusion

### Takeaway
A wait feels shorter when it is occupied, explained, of known length, and part of the service itself. A deliberate, visible process can *raise* perceived value (the labor illusion), but only when people believe it is real work toward their result. Animation tricks give modest gains of about 10%, and the evidence on skeleton screens is weak or mixed. The ritual earns its time when it reads as "the machine is finding your station". It reads as slowness when the music is visibly ready and the animation is still holding it back, or when the same ritual is repeated many times.

### Cited Findings
- **Maister, "The Psychology of Waiting Lines" (1985):** propositions relevant here:
  - Occupied time feels shorter than unoccupied time.
  - Pre-process waits feel longer than in-process waits.
  - Anxiety makes waits seem longer.
  - Uncertain waits feel longer than known, finite waits.
  - Unexplained waits feel longer than explained waits.
  - The more valuable the service, the longer people will wait.

  [David Maister, "The Psychology of Waiting Lines"](https://davidmaister.com/articles/the-psychology-of-waiting-lines/) (canonical, not re-fetched).
- **Myers (CHI '85):** 86% of participants preferred interfaces with percent-done progress indicators during waits — [Myers 1985, "The importance of percent-done progress indicators for computer-human interfaces"](https://dl.acm.org/doi/10.1145/317456.317459) (canonical, not re-fetched).
- **Harrison et al. (UIST 2007), "Rethinking the progress bar":** perceived duration depends on how progress moves. Progress that accelerates toward the end is preferred, and pauses or slowdowns near the end are judged worst — [CMU KiltHub record](https://kilthub.cmu.edu/articles/journal_contribution/Rethinking_the_Progress_Bar/6470396/1).
- **Harrison, Yeo & Hudson (CHI 2010), "Faster progress bars":** progress bars with backwards-moving, decelerating ribbing cut perceived duration by **11%** compared with a standard bar. The result was statistically significant, and the paper received a Best Paper Honorable Mention — [chrisharrison.net project page](https://chrisharrison.net/index.php/Research/ProgressBars2); [FIG lab](https://www.figlab.com/research/2010/faster-progress-bars).
- **Mejtoft, Långström & Söderström (ECCE 2018), skeleton screens versus spinners on a fictional news site:**
  - Skeleton screens scored higher on *average* for perceived speed and ease of navigation.
  - **No comparison was statistically significant.**
  - Spinner users were actually faster at finding the article on a first visit.

  [Mejtoft et al. 2018 (summary via search)](https://dspace.library.uu.nl/bitstream/handle/1874/431886/3552327.3552329.pdf?sequence=1).
- **Viget (2017):** an informal test with about 136 participants found skeleton screens performed *worst* on perceived wait time — [Viget, "A Bone to Pick with Skeleton Screens"](https://viget.com/articles/a-bone-to-pick-with-skeleton-screens). NN/g's guidance still favors skeleton screens for waits of about 2-10 s on a qualitative basis — [NN/g, Skeleton screens](https://nngroup.com/articles/skeleton-screens/).
- **Buell & Norton (Management Science 2011), "The Labor Illusion":**
  - Across five experiments in online travel and online dating, operational transparency (showing the work being done) raised perceived value.
  - The effect worked through perceived effort and a feeling of reciprocity.
  - The authors report that with such transparency, people can prefer a site with a longer wait over one that returns identical results instantly.

  [INFORMS record](https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.1110.1376); [HBS/DASH PDF](https://dash.harvard.edu/server/api/core/bitstreams/7312037d-8844-6bd4-e053-0100007fdf3b/content). The "prefer longer wait" phrasing is from the paper's abstract as I recall it; the search summary confirmed the mechanism but not that exact sentence.
- **Buell, Kim & Tsay (Management Science 2017):** in food service, reciprocal operational transparency raised customer-reported quality by 22.2% and *cut* throughput times by 19.2%. Transparency adds value on top of speed rather than trading against it — [summary via search, see INFORMS/RePEc](https://ideas.repec.org/a/inm/ormnsc/v57y2011i9p1564-1579.html).
- **Bray (M&SOM 2023) critique:** true transparency shows idleness as well as effort, and customers are especially sensitive to how a service *ends* (peak-end effect) — [Bray, Kellogg PDF](https://www.kellogg.northwestern.edu/faculty/bray/doc/transparency/transparency.pdf).

### Inferences
- **What the labor illusion supports, and where it stops.** It supports keeping *some* ritual: turning the record and "searching" the globe reads as the system working on the listener's behalf, and the first drop of a visit is exactly when perceived effort adds value. The illusion depends on the work being believable as necessary, though. Bray's critique implies that a ritual which keeps going after the music is ready is "visible loafing". Users cannot see that the stream is ready, so they will not consciously detect it. What they do experience is the total wait, and about 3-4 s of first-drop wait is purely added.
- **Maister applied to the pre-ready dead button.** It is an *unexplained, unoccupied, pre-process* wait, the worst kind on three of his propositions at once. Never ignoring early taps (queueing the intent and giving immediate audio feedback) turns it into an in-process wait.
- **Ending strong.** Harrison 2007 and peak-end both favor speeding up near the end over slowing down. The current sequence ends on a 2.4 s exponential fade from silence, a slow "last mile" that by the progress-bar literature should feel longest. A ritual that resolves crisply (land -> thump -> music clearly audible within a few hundred ms) should be remembered as faster than the same total time with a soft tail.
- **What masking can achieve.** Animation masking yields about 10% (Harrison) or statistically non-significant (Mejtoft) gains in perceived time. It cannot turn a 5 s wait into a 1 s feel. Cutting real or added time (options C and D) moves the needle much more than dressing the wait.

### Gaps
- I found no study that directly tests "deliberate ritual animation in an art or entertainment context versus instant start" for perceived value. Labor-illusion studies use search tasks (travel, dating), not aesthetic experiences.
- I found no peer-reviewed measurement of the boundary where a labor-illusion wait flips to annoyance. Buell & Norton reportedly examine boundary conditions, but I did not verify the specific cut-offs.

---

## 3. Abandonment and engagement data for media start and first-visit load

### Takeaway
The best causal evidence on media start delay is Krishnan & Sitaraman's 2012/2013 study of Akamai video data: viewers start abandoning when start-up exceeds **2 s**, and each additional second adds about **5.8 percentage points** of abandonment. The popular "53% leave mobile sites after 3 s" figure is a Google marketing statistic from opt-in Analytics data. It is directional, not rigorous. strayhum's first-drop time to music (about 5 s) is well past the 2 s video threshold. Its pre-ready dead period (3-7 s) sits in the range that commercial web data associates with sharp bounce increases.

### Cited Findings
- **Krishnan & Sitaraman (ACM IMC 2012; IEEE/ACM Transactions on Networking 2013):**
  - Data: Akamai video data, analysed with a quasi-experimental matched design to infer causation.
  - **Viewers begin abandoning when start-up delay exceeds 2 s, and each additional 1 s raises abandonment by about 5.8%.**
  - Viewers are less patient with short-form videos (news clips) than long-form ones.
  - A rebuffering ratio of 1% cut viewing time by about 5%.

  [Paper PDF (UMass)](https://groups.cs.umass.edu/ramesh/wp-content/uploads/sites/3/2019/12/Video-stream-quality-impacts-viewer-behavior-inferring-causality-using-quasi-experimental-designs.pdf); [Akamai copy](https://akamai.com/site/en/documents/technical-publication/video-stream-quality-impacts-viewer-behavior-inferring-causality-using-quasi-experimental-designs-technical-publication.pdf); [ScienceDaily summary](https://www.sciencedaily.com/releases/2012/11/121113134805.htm). The data is from about 2011, and viewer expectations have probably tightened since.
- **Google's "53% of mobile visits abandoned if load >3 s" (2016):**
  - Source: a Google Ad Manager (DoubleClick) marketing blog post.
  - Footnoted to aggregated, anonymized Google Analytics data from about 3.7K mobile sites that *opted in* to benchmark sharing (global, March 2016).
  - The wording is "*likely* to be abandoned", a projection rather than a measured per-visit drop-off.
  - No peer review or independent replication.
  - **Treat as folklore-grade:** directionally right, numerically unreliable, and often misquoted as "53% of users leave after 3 s".

  [Google blog, "The need for mobile speed"](https://blog.google/products/admanager/the-need-for-mobile-speed/).
- **Google/SOASTA (2017):** bounce probability rises 32% as load goes from 1 s to 3 s, and 90% from 1 s to 5 s. The figures come from a machine-learning model on retail site data, and like the 53% figure are vendor marketing statistics, not peer-reviewed — [Think with Google, page load time statistics](https://www.thinkwithgoogle.com/marketing-strategies/app-and-mobile/page-load-time-statistics/) (canonical, not re-fetched).
- **Deloitte/55 "Milliseconds Make Millions" (2020, commissioned by Google):**
  - Scope: 37 brands (retail, travel, luxury, lead generation) over four weeks.
  - Finding: a 0.1 s mobile speed improvement went with **+8.4% conversions (retail)** and +10.1% (travel), and +9.2% average order value in retail. The PDF rounds these to about 8% and 10%.
  - The gain had to hold across four speed metrics and the whole journey.
  - Correlational and commissioned by a party with an interest in the result.

  [web.dev case study](https://web.dev/case-studies/milliseconds-make-millions); [Deloitte PDF](https://www2.deloitte.com/content/dam/Deloitte/ie/Documents/Consulting/Milliseconds_Make_Millions_report.pdf).
- **Akamai survey (2014), via Google's blog:** users "expect" mobile pages to load in 2 s. This is survey self-report, not behaviour — [Google blog](https://blog.google/products/admanager/the-need-for-mobile-speed/).

### Inferences
- **Krishnan's 2 s threshold is the most defensible "media start" number.** strayhum is closer to short-form (a single tap to hear a city) than long-form (a movie), and short-form viewers were the least patient group.

  On a linear extrapolation of Krishnan's slope, a first-drop wait of about 5 s (about 3 s past the threshold) would mean roughly 17 extra percentage points of abandonment. strayhum is an art piece whose visitors have chosen to be there, so the real figure is likely lower. Treat this as an order-of-magnitude warning, not a prediction.
- **The 3-7 s pre-ready window matters more than the ritual on a first visit.** It is unoccupied, unexplained and gives no feedback, and it falls exactly where the commercial bounce curves climb. Making early taps count (queue the intent and play immediate sound) is probably the single highest-value change, and needs no visual elements.
- **Option D (adaptive landing) lines up with the 2 s threshold.** With the stream ready at 1-2 s, a minimum turn of about 1.5-2 s would land music near or just past 2 s in the common case.

### Gaps
- I found no audio-specific or radio-specific abandonment study comparable to Krishnan & Sitaraman. Spotify's 265 ms (Section 1) is a latency benchmark, not an abandonment curve.
- I found no newer peer-reviewed replication of start-up-delay abandonment (post-2015, short-form or mobile). Industry reports (Conviva, Mux) exist but were not checked.
- No published methodology critique of the 53% figure turned up. The caveats above come from reading Google's own footnote.

---

## 4. Motion-design durations, signature rituals, and repeated-exposure fatigue

### Takeaway
Design systems cap ordinary UI transitions at roughly 400-500 ms. Material's largest token is 1000 ms, and NN/g says 500 ms already "feels like a real drag". strayhum's 1.4-3.7 s turn is therefore far outside UI-motion norms. That is defensible only as a *signature ritual*, which should be rare, skippable by intent, and shorter on repeats. Guidance consistently says that the more often an animation is seen, the shorter and subtler it should be.

### Cited Findings
- **NN/g, "Executing UX Animations: Duration":**
  - Most animations should take 100-500 ms, narrowed to 100-400 ms for most cases.
  - Simple feedback takes about 100 ms, which "feels immediate"; a modal entering takes 200-300 ms.
  - 400 ms is the maximum, "only for big movements across large screens"; at 500 ms animations "start to feel like a real drag".
  - "The more frequent the animation, the more subtle and shorter you'll want it to be"; a long animation is "very likely to be annoying with repetition".
  - "It is far more common for animations to be too long than too short", and animations that are too slow "feel like a delay to the user".

  [NN/g](https://www.nngroup.com/articles/animation-duration/).
- **Material Design 1 (legacy) durations:**
  - Mobile: transitions about 300 ms, entering 225 ms, exiting 195 ms, large full-screen transitions 375 ms.
  - Tablet: about 30% longer. Desktop: 150-200 ms.
  - "Transitions that exceed 400ms may feel too slow."

  [m1.material.io, Duration & easing](https://m1.material.io/motion/duration-easing.html).
- **Material 3 duration tokens:** from Short1 (50 ms) to ExtraLong4 (1000 ms), so the longest sanctioned system transition is 1 s — [Compose M3 motion token notes](https://skill-wiki.github.io/atom/android-compose/rule-motion-easing-tokens); official table at m3.material.io/styles/motion/easing-and-duration/tokens-specs (not fetched).
- **Labor-illusion boundary and peak-end:** Bray notes that customers are especially sensitive to how a service ends — [Bray](https://www.kellogg.northwestern.edu/faculty/bray/doc/transparency/transparency.pdf).

### Inferences
- **The ritual should be treated as a signature moment, not UI motion,** and governed by repetition: full ritual once per visit at most, a sharply shorter version on repeat drops, and never slower than the content.

  The NN/g frequency rule argues that repeat drops (the core loop of a radio-hopping experience) should be close to the minimum. The current 1.4-3 s on repeats is long for an action users may perform dozens of times.
- **Signature rituals in respected products share a pattern.** Boot sequences, the Siri orb, the Switch "click" and Teenage Engineering-style feedback (cited from general design knowledge, not verified this session) typically:
  1. give instant acknowledgement (sound, click or haptic at the input),
  2. play the ritual *during* real work (boot or listen), and
  3. end as soon as the work is done.

  This is the pattern of options B and D combined.

### Gaps
- I found no peer-reviewed data on repeated-exposure fatigue for intro or ritual animations (an intro that charms once and annoys on the tenth view). The evidence is practitioner guidance (NN/g) only.
- I did not verify durations or design notes for Apple's Siri orb, the PlayStation boot, the Nintendo Switch click, or Teenage Engineering products. No primary sources were found within budget.
- Apple HIG motion pages give qualitative guidance ("brief", "purposeful") without numbers that I could confirm.

---

## 5. Turntable realism: platter spin-up and tonearm cueing

### Takeaway
A real direct-drive deck reaches 33⅓ rpm in **0.7 s** (Technics SL-1200 family), covering only about 0.4 revolution while doing so. One full revolution at 33⅓ rpm takes 1.8 s. So "start from standstill and complete one revolution" on a real SL-1200 takes about **1.8 s**, and strayhum's 3.4-3.7 s first turn is roughly twice as slow as physical reality. A ~2 s first turn (option C) is *more* physically true than the current timing, not less. Damped cue-lever descents are slow (about 4-10 s, anecdotally), but DJs drop needles by hand, which is near-instant.

### Cited Findings
- **Technics SL-1200MK7:** starting time **0.7 s from standstill to 33⅓ rpm**, starting torque 0.18 N·m — [Panasonic US spec sheet PDF](https://help.na.panasonic.com/wp-content/uploads/2024/11/SL1200MK7_Specifications_US_1.pdf); [Technics SG MK7 specs](https://www.technics.com/sg/products/dj-series/sl-1200mk7.specs.html).
- **Other Technics models:** the SL-1200G lists 0.7 s from standstill to 33⅓ rpm (starting torque 3.3 kg·cm), and the SL-1200MK6 lists 0.7 s at 33⅓ — [Technics AU SL-1200G specs](https://www.technics.com/au/products/turntables/sl-1200g.specs.html); [panasonic.jp MK6 spec](https://panasonic.jp/compo/products/SL-1200MK6/spec.html).
- **Stereophile on the SL-1200GME:** "Startup time: 0.7 seconds to 33 1/3rpm (about 0.4 rotation)", with electronic braking — [Stereophile specifications sidebar](https://www.stereophile.com/content/technics-sl-1200gmesl-1210gme-turntable-specifications).
- **Damped cue-lever descent:** forum measurements cite about 6.1 s (Linn) and 7-10 s (Dual 1019, before and after repair). Pushing the lever down instead of letting it descend makes it considerably faster (SME service sheet). This is anecdotal; I found no manufacturer specification — [Naim community](https://community.naimaudio.com/t/ittok-arm-lift-damping/25193); [AudioKarma, Dual cuing rate](https://audiokarma.org/forums/threads/dual-1009-cuing-rate-question.406337/); [SME service sheet](https://www.hifisentralen.no/forumet/attachments/ve_sme_servicesheet30-pdf.393856/).

### Inferences
- **Arithmetic:** one revolution at 33⅓ rpm is 60/33.33 = 1.8 s, and at 45 rpm 1.33 s. With SL-1200 spin-up (0.7 s, about 0.4 revolution), the remaining 0.6 revolution at full speed takes about 1.08 s, so spin-up plus one full revolution takes about 1.8 s.
  - A 2 s first turn reads as a real deck starting and turning once.
  - A 3.4-3.7 s first turn reads as a slow belt-drive, or as slow motion.
- **Option D is physically plausible.** A real DJ can drop the needle at any point once the platter is up to speed (0.7 s), so landing "as soon as audio is ready, with a minimum of about 0.7-1.8 s" stays faithful to the metaphor. A slow, cue-lever-style descent would be faithful to audiophile ritual rather than DJ practice. The brief's light "needle" landing is a stylized drop, so either reading is available.

### Gaps
- I found no verified spin-up specification for belt-drive decks (Rega, Pro-Ject and similar). They are commonly said to take a few seconds, but this is unverified.
- I found no authoritative cue-lever descent specification. Only forum anecdotes are available.

---

## 6. Immediate audio and haptic feedback, and fade-in curves

### Takeaway
Sound at the tap is the strongest available lever under the "no visual elements" rule. It meets the 20-70 ms audio-causality window, occupies the wait (Maister), and works as an earcon for "the machine is starting". Web haptics are only partly usable: Android Chrome supports `navigator.vibrate`, but iOS Safari does not support the Vibration API. iOS 18+ gives haptics only through a native checkbox-switch workaround. A long exponential fade from silence spends much of its duration below audibility, so it likely reads as delay rather than grace.

### Cited Findings
- **Audio feedback latency:** 20-70 ms for touchscreen buttons (Kaaresoja) — [theses.gla.ac.uk/7075](https://theses.gla.ac.uk/7075).
- **Vibration API on iOS:** caniuse lists iOS Safari as not supporting the Vibration API through 26.5. An Apple Developer Forums reply attributes this to the risk of abuse — [caniuse: navigator.vibrate](https://caniuse.com/mdn-api_navigator_vibrate); [Apple Developer Forums](https://developer.apple.com/forums/thread/760504).
- **iOS haptic workaround:** Safari 18 added haptic feedback for `<input type="checkbox" switch>` on iOS. Developers trigger it by programmatically clicking a label tied to a hidden switch. This is undocumented behaviour that Apple could change, and some sources date it to 17.4 — [Safari 18 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-18-release-notes.md); [WebKit bug 285120](https://bugs.webkit.org/show_bug.cgi?id=285120); [Ionic issue 29942](https://github.com/ionic-team/ionic-framework/issues/29942); [SWM blog on web haptics](https://swmansion.com/blog/haptic-feedback-on-the-web-why-the-web-deliberately-refuses-to-be-as-tactile-as-native-apps).
- **Audio-visual alignment:** sound lagging the visual event by up to about 125 ms is undetectable, while sound leading it by more than about 45 ms is detectable — [ITU-R BT.1359-1](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf).

### Inferences
- **Option B as an earcon.** A soft motor whir or platter rumble, with surface hiss starting on the tap and rising with the turn, would:
  1. answer the tap within the audio-causality window,
  2. occupy the wait (Maister),
  3. make the ritual feel like *labor* (Buell & Norton), and
  4. add no visual elements.

  It fits the vinyl metaphor directly: a real deck makes mechanical noise on start-up. The tap is also the user gesture that unlocks Web Audio, so in principle the sound can start in the same event handler.
- **Early taps (before the app is ready).** The same earcon can acknowledge the tap and "hold" the record (a motor hum that keeps going), then flow into the turn once the catalog arrives. This replaces a dead button with an explained, occupied wait.
- **Fade-in.** An exponential (dB-linear) ramp from true silence over 2.4 s spends its first part far below the crackle and the threshold of audibility. That matches the brief's own note that music is audible only about 1.5 s after landing. By progress-bar logic (a slow ending feels longest) and peak-end logic, this tail likely adds perceived delay at the moment of payoff. Options:
  - start the fade from a low but audible level rather than from silence,
  - shorten the inaudible part, so music is clearly audible within about 200-500 ms of landing while the full-level fade can continue for warmth, or
  - let the crackle duck as the music rises, so the transition is heard as continuous rather than as waiting.

  This is inference from the cited perception findings. I found no study measuring how fade-in length affects perceived start latency.
- **Haptics:** a tap haptic is feasible on Android (`navigator.vibrate`, a short pulse) and fragile on iOS (switch hack). Given that, plus the "no visual elements" constraint, audio should be the primary feedback channel and haptics an optional extra on Android.

### Gaps
- I did not verify how Radio Garden or other radio apps use static or "tuning" sounds during station changes. No primary source was found within budget.
- I found no peer-reviewed study of music-start fade curves versus perceived latency, or of loudness-perception thresholds applied to UI fade-ins.
- I found no data on whether a pre-roll earcon (motor sound) changes abandonment for media start. The supporting logic comes from waiting-psychology research, not media-specific experiments.

---

## Synthesis notes for the report writer: how the options map to the evidence

These are inferences drawn from the sections above, kept for the writer's convenience.

- **(A) Keep the ritual timing.**
  - Conflicts with: the 100 ms causality limit in the audio channel, Krishnan's 2 s start threshold (first drop about 5 s), NN/g's repetition rule (repeat drops of 1.4-3 s), and physical realism (the first turn is about 2x slower than an SL-1200).
  - Supported by: the labor illusion on the *first* drop only.
- **(B) Immediate audible feedback at the tap.**
  - Strongly supported: it hits the 20-70 ms audio window, occupies the wait, and reinforces the "labor" reading with no visual elements.
  - Limitation: it does not reduce real time to music, so on its own it addresses perceived responsiveness, not the 5 s payload delay.
- **(C) Shorten the first turn to about 2 s.**
  - Supported by: physics (spin-up plus one revolution is about 1.8 s), motion-duration norms, and Krishnan's 2 s threshold.
  - Limitation: it is fixed timing, so it can still hold back music that is ready earlier, or land before the stream is ready.
- **(D) Adaptive landing (land when audio is ready, with a minimum) plus never ignoring early taps.**
  - Supported by: Bray (no visible loafing), Maister (in-process, explained wait), and Krishnan (common case near 2 s).
  - It also turns the pre-ready dead window, the worst wait in the experience by Maister's criteria, into an occupied one.
- **Best-supported combination:** **B + D**. Sound on the tap; a minimum turn of about 1.8 s on the first drop (physically true) and shorter on repeats (about 0.7-1.2 s, from platter spin-up time); land as soon as the stream is audible; and a fade that makes music clearly audible within a few hundred ms of landing.

  With the stream ready at 1-2 s, expected time to music would be about 2-2.5 s on the first drop and about 1.5-2 s on repeats, compared with about 5 s and 3-4.5 s today. That still sits past Spotify's 265 ms, which is acceptable for a ritual piece, while respecting the 2 s media threshold in the common case.
