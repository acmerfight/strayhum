# Perception, psychology and UX evidence for a "loved at first sight", delightful-over-time artistic music web experience (strayhum)

Source-quality legend used below:
- **[V]** = verified this session from a search/abstract/record retrieved today (Dec 2026).
- **[R]** = citation (authors/venue/DOI) is well known and the DOI link is given, but the specific number quoted is from the researcher's recall of the paper and was not re-checked this session. The report writer should treat [R] numbers as "verify before printing" or soften them.
- Statements about strayhum are labelled **Inference**.

---

## 1. First impressions: what makes a page judged beautiful in the first moments?

### Takeaway
People form stable visual-appeal judgements of web pages in 17-50 ms. In that window, **low visual complexity** is the strongest driver of appeal; **prototypicality** (looking like what that kind of site "should" look like) matters too and catches up with complexity as viewing time increases. Preferred colourfulness and complexity vary by demographic group, but "simple" is the safest bet. The core 50 ms result has been replicated conceptually. The weaker link is the claim that appeal predicts later usability or loyalty.

### Cited Findings
- **Lindgaard, Fernandes, Dudek & Brown (2006), *Behaviour & IT* 25(2)**, "Attention web designers: You have 50 milliseconds to make a good first impression!". Participants rated the visual appeal of homepages shown for 500 ms, twice. Study 3 added a 50 ms condition using the same stimuli. Appeal ratings were highly correlated between phases, and also between the 50 ms and 500 ms conditions. The authors relate this to a possible mere-exposure effect. [V] — [T&F record](https://tandfonline.com/doi/abs/10.1080/01449290500330448); [Crossref](https://api.crossref.org/works/10.1080%2F01449290500330448)
  - Caveat: the measure was a visual-appeal rating of static screenshots, not usability, trust or retention. Popular coverage overstates it as "users judge your site in 50 ms" ([MediaPost](https://www.mediapost.com/publications/article/39327/the-50-millisecond-judgment.html)). Nature's news item says only that the quick verdicts matched judgements made after longer scrutiny ([Nature News 2006](https://www.nature.com/news/2006/060109/full/news060109-13.html)). [V]
- **Replication: Tractinsky, Cokhavi, Kirschenbaum & Sharfi (2006), *IJHCS*.** Two experiments were designed to replicate and extend Lindgaard. Extreme attractiveness judgements (positive or negative) were made faster than moderate ones. The authors read this as convergent support for immediate aesthetic impressions. [V] — [BGU record](https://www.bgu.ac.il/researcher/noam-tractinsky/publications/349269701/)
- **Tuch, Presslaber, Stöcklin, Opwis & Bargas-Avila (2012), *IJHCS* 70(11):794-811** (the Google / University of Basel study). [V] — [Google Research PDF](https://research.google.com/pubs/archive/38315.pdf); [Google blog summary](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/)
  - Design: Study 1 used 119 real-website screenshots varying in visual complexity (VC: low, medium, high) and prototypicality (PT: low, high), shown for 50, 500 or 1000 ms between subjects. Study 2 shortened exposure to 17, 33 and 50 ms. [V]
  - Both VC and PT affected aesthetic ratings **within 17 ms**. The PT effect was weaker at very short exposures and became as influential as VC with longer exposure. This fits Leder et al.'s (2004) stage model, where low-level features such as complexity are processed before higher-level features such as typicality. [V]
  - **Low VC plus high PT was most appealing.** Highly complex and low-prototypical sites were penalised. [V]
- **Reinecke et al. (2013), CHI**, "Predicting users' first impressions of website aesthetics". 548 volunteers rated 450 websites for colourfulness, complexity and appeal. Computational image metrics predicted perceived colourfulness and complexity, and these in turn predicted appeal. [V] — [CHI 2013 PDF](https://wildlab.cs.washington.edu/Publications_files/Reinecke_CHI2013.pdf)
- **Reinecke & Gajos (2014), CHI**, "Quantifying Visual Preferences Around the World". About 2.4 million ratings from roughly 40,000 participants (LabintheWild). The levels of colourfulness and complexity at which appeal peaks vary strongly by age, gender, education and country. Higher education correlated with preferring less colourful, less complex sites. Russians preferred lower complexity, and Macedonians liked highly colourful designs more than any other country. [V] — [Paper page](https://eecs.harvard.edu/~kgajos/papers/2014/reinecke14visual.shtml); [PDF](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)
- **Tractinsky, Katz & Ikar (2000), *Interacting with Computers* 13(2)**, "What is beautiful is usable". ATM-interface layouts varying in aesthetics were tested with Israeli students. Perceived aesthetics correlated strongly with perceived usability both before and after use, and actual usability manipulations did not change post-use perceptions much. [R: about 132 participants] — [DOI](https://doi.org/10.1016/S0953-5438(00)00031-X)

### Inferences
- **Inference (strayhum):** A single luminous disc on black, with one line of text and one button, sits at the low end of visual complexity. That is the strongest first-glance predictor of appeal in Tuch et al. 2012, and it should land well across demographics (Reinecke & Gajos). Each added HUD element, label, legend or panel on the first screen trades directly against this.
- **Inference (strayhum):** "Earth as a vinyl record seen from above the pole" is deliberately **low-prototypical** (it doesn't look like a radio app or a globe app). Tuch et al. suggest low PT costs some appeal, and the cost grows with viewing time beyond about 50 ms. Two recognisable anchors (a record with grooves, a tone-arm or needle, a recognisable coastline) could lift PT without losing the art concept. Making the metaphor readable in the first second ("it's a record AND it's the Earth") is a concrete design target.
- **Inference:** "Somewhere, a song is playing." is short, concrete and highly fluent (see section 2). Keeping it to one line, high contrast and centred is consistent with the evidence.

### Gaps
- No study found on first impressions of **animated WebGL / 3D art pages**. All the core studies use static screenshots of conventional websites, so dark, motion-heavy, art-directed pages are outside the tested stimulus range.
- Lindgaard 2006 sample sizes and exact reliability coefficients were not retrieved this session.
- No direct pre-registered large-scale replication of the 50 ms paradigm was found. Support is convergent (Tractinsky 2006, Tuch 2012) rather than direct, and no failed replication was found either.

---

## 2. Aesthetic-usability effect and its limits; processing fluency

### Takeaway
"What is beautiful is usable" is real for **pre-use and early perceptions**, but it is not robust after real use. When usability is genuinely poor, frustration lowers later beauty ratings ("what is usable is beautiful"). Processing-fluency theory (Reber, Schwarz & Winkielman 2004) explains why simple, symmetric, high-contrast, familiar-yet-clear stimuli feel beautiful. Fluency is one input among several, though: the need for novelty and arousal (Berlyne's inverted U) works against pure fluency.

### Cited Findings
- **Tuch, Roth, Hornbæk, Opwis & Bargas-Avila (2012), *Computers in Human Behavior* 28(5):1596-1607**, "Is beautiful really usable?". 80 participants used one of four online-shop versions (aesthetics low/high × usability low/high). **Aesthetics did not affect perceived usability.** Poor usability lowered post-use perceived aesthetics, mediated by frustration. The authors say the "beautiful is usable" notion can be reversed under strong usability manipulations. [V] — [Google Research](https://research.google/pubs/is-beautiful-really-usable-toward-understanding-the-relation-between-usability-aesthetics-and-affect-in-hci/); [Google blog](https://www.research.google/blog/is-beautiful-usable-what-is-the-influence-of-beauty-and-usability-on-reactions-to-a-product/); [InfoQ summary](https://www.infoq.com/news/2012/05/Aesthetics-Usability)
- **Hassenzahl & Monk (2010), *Human-Computer Interaction* 25(3)**, "The inference of perceived usability from beauty". They argue the beauty-to-usability correlation is mostly indirect, mediated by an overall evaluative judgement ("goodness"), rather than direct inference. [R] — [DOI](https://doi.org/10.1080/07370021003623896)
- **Reber, Schwarz & Winkielman (2004), *Personality and Social Psychology Review* 8(4):364-382**, "Processing fluency and aesthetic pleasure". Aesthetic pleasure is said to be a function of the perceiver's processing dynamics: the more fluently a stimulus is processed, the more positive the aesthetic response. Fluency-enhancing variables include figure-ground contrast, clarity, symmetry, repetition or prior exposure, and prototypicality. Fluency is hedonically marked, and its effect is stronger when the fluency is unexpected or misattributed. [R: well-established theoretical review] — [DOI](https://doi.org/10.1207/s15327957pspr0804_3)
- **Contested area:** large replications have challenged "disfluency" benefits, the flip side of the fluency literature. Meyer et al. (2015, *JEP: General*, many-lab sample of several thousand) found that hard-to-read fonts did not improve reasoning performance. That is a cognitive-performance claim, not an aesthetic-pleasure claim, but it is a reminder that fluency-family effects are often smaller than first reported. [R] — [DOI](https://doi.org/10.1037/xge0000049)
- **Familiarity and complexity follow an inverted U, not a straight line.** In music, liking first increases with familiarity, peaks, then declines. A Deezer-based analysis restates this ([Moscati et al., arXiv 2025](https://arxiv.org/abs/2505.03568)) [V]. Reviews of music preference broadly support Berlyne's inverted U for complexity and familiarity (Chmiel & Schubert 2017, *Psychology of Music*) [R] — [DOI](https://doi.org/10.1177/0305735617697507)

### Inferences
- **Inference (strayhum):** The art direction buys goodwill at first sight, but that goodwill is spent quickly if core interactions frustrate: no sound after clicking, a dead stream, unclear controls, or a needle animation that can't be skipped when the user just wants the next station. Tuch, Roth et al. show frustration retroactively lowers perceived beauty. **Stream failures and silent streams are therefore aesthetic problems, not only reliability problems.**
- **Inference:** Fluency favours one strong, symmetric central form (the disc), high figure-ground contrast (light on black) and consistent repetition (the same needle-drop ritual each time). Berlyne and the inverted U argue for controlled novelty inside that frame: a new city and new music each drop, while the ritual stays identical. That "fixed ritual, variable content" split is the fluency-compatible way to stay interesting.

### Gaps
- No HCI study found on the aesthetic-usability effect for **lean-back, low-interaction art apps**, where "usability" means mostly a few actions such as start, skip and keep.
- Effect sizes for fluency-to-liking in interface contexts were not retrieved.

---

## 3. Peak-end rule and endings of digital sessions

### Takeaway
The peak-end rule is one of the more robust findings in judgement research. A 2022 meta-analysis of 174 effect sizes found a large peak-end effect (r ≈ 0.58) and near-zero effect of duration. Direct tests in **interactive HCI tasks are mixed**, however: the effect showed up in only one of three form-filling conditions in Cockburn et al. 2015, and in games it shaped remembered challenge more consistently than remembered fun.

### Cited Findings
- **Kahneman, Fredrickson, Schreiber & Redelmeier (1993), *Psychological Science* 4(6)**, "When more pain is preferred to less: adding a better end" (the cold-hand study). Participants preferred to repeat a longer cold-water trial that ended slightly less painfully over a shorter one. [R: n=32, about 69% chose the longer trial] — [DOI](https://doi.org/10.1111/j.1467-9280.1993.tb00589.x)
- **Redelmeier, Katz & Kahneman (2003), *Pain* 104**. In a randomised trial of colonoscopy patients, adding a short, less uncomfortable end period improved retrospective evaluations and later willingness to return. [R: n≈682] — [DOI](https://doi.org/10.1016/S0304-3959(03)00003-4)
- **Alaybek, Dalal, Fyffe, Aitken, Zhou, Qu, Roman & Baines (2022), *OBHDP* 170:104149**, meta-analysis of the peak-end rule and duration neglect. [V] — [IDEAS/RePEc](https://ideas.repec.org/a/eee/jobhdp/v170y2022ics0749597822000334.html); [OUCI record](https://ouci.dntb.gov.ua/works/4NG6JZvl)
  - 174 effect sizes; overall peak-end effect **r = .581 (95% CI .487-.661)**; robust across moderators. [V]
  - The peak-end effect was stronger than trend, variability, first episode, trough and duration, but **comparable to the overall average** of the experience. The peak-end summary is therefore not uniquely superior to "how good was it on average". [V]
  - The effect of duration on retrospective evaluation was essentially nil, supporting duration neglect. [V]
- **Cockburn, Quinn & Gutwin (2015), CHI**, "Examining the Peak-End Effects of Subjective Experience", DOI 10.1145/2702123.2702139. A later paper by the same group says the predicted peak-end preference appeared in **only one of three** form-filling interface conditions. [V via secondary description] — [researchr](https://researchr.org/publication/CockburnQG15); [Canterbury accepted manuscript of follow-up](https://ir.canterbury.ac.nz/bitstream/10092/14654/2/accepted-version.pdf)
- **Gutwin et al. (2016), CHI**, "Peak-End Effects on Player Experience in Casual Games". Recollection of challenge was strongly affected by peaks and ends; results for fun and enjoyment were variable. [V] — [researchr](https://researchr.org/publication/GutwinRCML16/related)

### Inferences
- **Inference (strayhum):** In each "drop", the city-name reveal plus the first seconds of music is the designed **peak**. A failed or silent stream is a negative peak, and negative peaks are disproportionately remembered. Minimising time-to-recovery (auto-advance quickly, with a graceful, in-world message such as "this station is sleeping") matters more for memory than average uptime does.
- **Inference:** Sessions currently have no designed **end**; users just close the tab. Since ends weigh heavily, and the evidence is from lab and medical settings so this is speculative for web, possible levers include a soft "goodnight" or summary of places visited, a fade-out when pausing, or showing kept stations. Keep this modest and never block leaving. HCI evidence is mixed (Cockburn 2015), so test it rather than assume it.
- **Inference:** Duration neglect suggests a long session won't by itself be remembered as better. Memorable moments (a striking city at night, a perfect song) drive recall, which argues for occasional curated "high points", e.g. auto-drift favouring stations that are strong at that local time.

### Gaps
- No study found applying peak-end to **ambient or long-duration listening sessions** or to web-session endings specifically.
- Cockburn 2015's full effect sizes were not retrieved.

---

## 4. Anticipation and reward: dopamine, prediction error, surprise in music, and slot-machine risks

### Takeaway
Music pleasure engages the dopaminergic reward system, with **anticipation and peak pleasure anatomically separable** (caudate vs nucleus accumbens). Pharmacological manipulation shows dopamine causally modulates musical pleasure. Pleasure relates to prediction and uncertainty in an inverted-U way. These findings support a short ritual of anticipation followed by reveal. The same mechanisms underlie variable-ratio reward schedules, so random-reveal designs can tip into compulsion; the protective factors are no stakes, no streaks and easy exit.

### Cited Findings
- **Salimpoor, Benovoy, Larcher, Dagher & Zatorre (2011), *Nature Neuroscience* 14(2):257-262.** [11C]raclopride PET plus psychophysiology showed endogenous striatal dopamine release at peak emotional moments ("chills") while listening to self-selected pleasurable music. fMRI in the same listeners showed the **caudate more involved during anticipation** and the **nucleus accumbens during the experience of peak pleasure**. Dopamine release was greater for pleasurable than neutral music and correlated with arousal and pleasure ratings. [V] — [DOI](https://www.doi.org/10.1038/NN.2726); [McGill PDF](https://www.zlab.mcgill.ca/publications/docs/salimpoor_2011_nn.pdf)
  - Sample size was small. [R: 8 participants in PET, selected for strong chills, from a larger screened pool.] Treat it as a mechanistic demonstration, not a population estimate.
- **Ferreri et al. (2019), *PNAS* 116(9)**, "Dopamine modulates the reward experiences elicited by music". A within-subject pharmacological design: levodopa (a dopamine precursor) increased, and risperidone (an antagonist) decreased, musical pleasure and willingness to pay for music. This is the causal follow-up to Salimpoor. [R: n=27] — [DOI](https://doi.org/10.1073/pnas.1811878116)
- **Cheung et al. (2019), *Current Biology* 29(23)**, "Uncertainty and surprise jointly predict musical pleasure". Using about 80,000 chords from 745 US Billboard pop songs with a statistical-learning model, pleasure was highest when **low uncertainty was paired with high surprise**, or **high uncertainty with low surprise**. The amygdala, hippocampus and auditory cortex tracked the interaction. [R] — [DOI](https://doi.org/10.1016/j.cub.2019.09.067)
- **Gold et al. (2019), *Journal of Neuroscience* 39(47)**, "Predictability and uncertainty in the pleasure of music: a reward for learning?". Inverted-U preference for intermediate predictability. [R] — [DOI](https://doi.org/10.1523/JNEUROSCI.0428-19.2019)
- **Schultz, Dayan & Montague (1997), *Science* 275.** Dopamine neurons encode reward-prediction error: they respond to unexpected rewards, and the response shifts to predictive cues once the reward is learned. [R] — [DOI](https://doi.org/10.1126/science.275.5306.1593)
- Theory: Huron's ITPRA model (*Sweet Anticipation*, MIT Press 2006) frames anticipation, tension and resolution as a source of pleasure, including "contrastive valence", where a tense build-up amplifies the pleasure of resolution. [R; theoretical, not an effect-size source]
- Variable-reward risk: Schüll's ethnography of machine gambling (*Addiction by Design*, Princeton UP 2012) documents how fast, continuous, random-outcome loops produce a dissociative "machine zone". [R; qualitative] No peer-reviewed study was found measuring compulsion from **non-monetary random content reveals** in music or ambient apps.

### Inferences
- **Inference (strayhum):** The ~3 s "record turns under the needle, then the city is revealed, then the thump and crackle, then the music fades in" sequence maps well onto anticipation (caudate) followed by reward (accumbens). The tension is not information-free, because the user watches where on Earth the needle will land. Cheung et al. imply that a **predictable ritual (low uncertainty) followed by a surprising outcome (high surprise)** is the high-pleasure quadrant, which is exactly "same ritual, random city".
- **Inference:** The reward is music, and music pleasure often peaks after build-up within a song, not in the first seconds. A ~3 s fade-in after an ~3 s spin puts about 6 s between click and full audio. That is fine for the first drop, but likely too long on the 10th rapid skip. A shorter repeat-drop path (for example, a quicker spin on rapid consecutive drops, or skip-on-second-click) is evidence-consistent; see section 7.
- **Inference (ethics):** strayhum avoids the main slot-machine amplifiers: no losses or stakes, no streaks or loss-aversion, no notifications, no infinite rapid loop with near-miss framing. Keep it that way. Don't add "rare station" lotteries, streak counters or loot-like scarcity. Auto-drift every 4-7 min is a calm, non-compulsive cadence.

### Gaps
- No direct study found of **needle-drop or "spin-to-reveal" anticipation animations** in music UIs, or of the optimal anticipation duration for a non-monetary reveal.
- Salimpoor's and Ferreri's exact sample sizes were not re-verified this session (marked [R]).

---

## 5. Serendipity, novelty vs familiarity, mere exposure in music discovery

### Takeaway
Serendipity (relevant, novel and unexpected) raises satisfaction and broadens taste, but **one kind of unexpectedness lowers satisfaction**, and curiosity moderates the benefit. Spotify-scale data link diverse ("generalist") listening with markedly lower churn, while algorithmic recommendation tends to narrow diversity. Familiarity drives liking up to a point, then declines. Pure random discovery is high-novelty, low-relevance, so relevance safeguards matter.

### Cited Findings
- **Kotkov et al. (2018), ACM SAC (MovieLens).** Eight operationalisations of serendipity were tested with real users. Most kinds of serendipity broadened user preferences, but **one variation of unexpectedness hurt user satisfaction**. Serendipity was defined as relevance plus novelty plus unexpectedness. [V] — [PDF](https://will-qianzhao.github.io/pubs/kotkov2018sac.pdf); [Kotkov thesis 2018](https://jyx.jyu.fi/bitstream/handle/123456789/58207/978-951-39-7438-1_vaitos07062018.pdf?sequence=1)
- **Chen et al. (survey study, commercial platform).** Novelty, unexpectedness, relevance and timeliness predicted perceived serendipity, which predicted satisfaction and purchase intention. **User curiosity moderated** the novelty-to-serendipity and serendipity-to-satisfaction links. The authors note the serendipity-to-satisfaction link is not conclusive overall. [V] — [PDF](https://www.comp.hkbu.edu.hk/~lichen/download/p240-chen.pdf); related: [Wang, Chen & Yang, UMAP 2020, >10,000 users](https://www.comp.hkbu.edu.hk/~lichen/download/Wang_UMAP20.pdf)
- **Anderson, Maystre, Anderson, Mehrotra & Lalmas (2020), WWW**, "Algorithmic effects on the diversity of consumption on Spotify". Diversity was measured with a generalist-specialist score over song embeddings. Controlling for activity, **generalists churn up to ~25 percentage points less** than specialists and are more likely to convert to premium. Algorithmically driven listening was associated with lower diversity, and users who became more generalist did so by shifting toward organic (self-directed) listening. [V via search snippets and slides] — [PDF](https://www.cs.utoronto.ca/~ashton/pubs/alg-effects-spotify-www2020.pdf); [slides](https://www.cs.toronto.edu/~ashton/slides/anderson-algo-diversity-www2020-slides.pdf)
  - Caveat: this is observational. Diverse listeners may simply be more engaged people (selection), so it is not causal evidence that pushing diversity reduces churn.
- **Spotify longitudinal discovery study (ICWSM 2022).** About 100,000 US listeners over 2016-2019 (about 8 billion events). Listeners **explore in phases** rather than at a constant rate, and listeners over 45 were the least diverse. [V via snippet] — [AAAI PDF](https://ojs.aaai.org/index.php/ICWSM/article/download/19324/19096)
- **Moscati et al. (2025, arXiv, Deezer survey plus logs).** Different discovery needs lead to different discovery patterns. The paper restates that liking rises with familiarity then falls (inverted U). [V] — [arXiv](https://arxiv.org/abs/2505.03568)
- **Mere exposure: Zajonc (1968), *JPSP* 9(2).** Repeated exposure increases liking. [R] — [DOI](https://doi.org/10.1037/h0025848). **Montoya et al. (2017), *Psychological Bulletin* 143(5)** meta-analysis: exposure-liking follows an inverted U, with liking eventually declining after many exposures. [R] — [DOI](https://doi.org/10.1037/bul0000085)
- **Stanford study (tracking-app data, not Spotify logs).** After switching to streaming, the number of songs played rose 132% in the first week and was still 49% higher six months later, i.e. streaming broadened variety. [V] — [Stanford GSB](https://gsb.stanford.edu/insights/how-spotify-broadens-your-musical-tastes)

### Inferences
- **Inference (strayhum):** A random live station delivers almost pure novelty and unexpectedness with uncertain relevance. That is the risky corner where Kotkov found a satisfaction hit, and it suits high-curiosity users best (Chen et al.). Low-cost ways to add relevance without killing serendipity:
  - Bias drops away from talk-heavy or ad-heavy streams (already music-only).
  - Optionally weight toward local-time-appropriate stations (the night filter is a good example).
  - Let "Keep" create a familiar home base, giving the familiarity half of the inverted U.
- **Inference:** "Follow the groove" (travel west on the same latitude) is a nice **structured serendipity** device: novelty with a legible, geographic logic. That makes the unexpected feel meaningful rather than arbitrary, which is closer to the high-satisfaction serendipity variants.
- **Inference:** strayhum is entirely "organic", non-personalised discovery. Spotify data associate that kind of listening with diverse and loyal users, though the association is not causal. The product's natural audience is curious generalists, and messaging and the intro framing ("Somewhere, a song is playing.") already target curiosity.

### Gaps
- No study found specifically on **random live-radio discovery** (as opposed to recommended tracks), or on how long a random stream must be "given a chance" before a skip.
- Spotify churn numbers come from abstract and slide snippets; full-text verification is advisable.

---

## 6. Sense of place, presence and liveness

### Takeaway
Evidence here is thinner and more qualitative. The best Radio Garden-specific source (Lewis & Mitchell 2021, written by project insiders) describes cross-border listening as escape from algorithmic bubbles and as an encounter with distance and difference, with older listeners comparing it to dial-searching. Experimental work on livestreamed concerts during COVID shows **live performances produce more social connection than pre-recorded ones**, and presence predicts connectedness. No controlled study isolates "live radio from a far place" vs recorded audio.

### Cited Findings
- **Lewis & Mitchell (2021), *Interactions*, "The Radio Garden: private pleasures and public benefits"** (Transnational Radio Encounters project). Radio Garden launched in December 2016 to a social-media storm and hundreds of millions of page views, and visits had not significantly decreased since. Use stayed popular through the 2020-21 pandemic. Users described an **escape from the bubble of "likes"** into new musical and linguistic encounters, geographical difference and distance. **Older listeners likened browsing to dial-searching** on early radio. Caveat: the authors are co-investigators of the project that created Radio Garden. [V] — [London Met repository](https://repository.londonmet.ac.uk/7089); [Sunderland repository](https://sure.sunderland.ac.uk/14878)
- **Onderdijk, Swarbrick et al. (2021), *Frontiers in Psychology* 12:647929**, "Livestream experiments". Three livestreamed concerts at Gentse Feesten 2020, 83 complete responses. **VR viewers reported more physical presence and artist connectedness** than YouTube viewers. **Physical presence predicted connectedness** to artist and audience, and social presence predicted audience connectedness. Reduced loneliness was associated with shared agency, presence and audience connectedness. Greater COVID impact (e.g. loneliness) predicted stronger parasocial connectedness. [V] — [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.647929/text); [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC8260031)
- **Swarbrick et al. (2021), *Frontiers in Psychology*, "Corona Concerts".** Concerts performed **live produced more social connection than pre-recorded concerts**, but not more "kama muta" (being moved). [V via snippet] — [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC8180877); [RITMO project page](https://uio.no/ritmo/english/projects/entrainment-social-bonding-pleasure/quarantine-concerts)
- **Talkback radio (Sinton, AUT thesis, New Zealand, grounded theory).** Listeners cite **liveness / instantaneity** as a motivator: it assures them what they hear is current and tells them what their community is thinking now. [V] — [AUT repository](https://openrepository.aut.ac.nz/bitstream/handle/10292/14272/SintonM.pdf)
- **Radio as company.** Krause (2020, *Frontiers in Psychology*, older adults) reports radio listening gives feelings of comfort and community. [V via snippet] — [Melbourne repository / PMC7775306](https://minerva-access.unimelb.edu.au/bitstream/11343/272632/1/PMC7775306.pdf)
- **Lockdown soundscapes.** A London survey (n=464) found positive home-soundscape impacts including relaxation and **feeling connected to surroundings**. This concerns home soundscapes, not remote listening. [V] — [Frontiers 2022](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.1038303/full). "Armchair travel" audio tools during COVID got press coverage but no outcome data ([Smithsonian](https://www.smithsonianmag.com/smart-news/free-tool-offers-virtual-audio-vacation-50-destinations-180976255/)). [V]

### Inferences
- **Inference (strayhum):** The strongest evidence-backed "liveness" lever is **making simultaneity felt**. Show the station's local time (strayhum already has a night-only filter), day/night on the disc, perhaps the weather or "it's 3:12 am in Valparaíso". The talkback and livestream studies suggest the value of "live" lies in co-presence and now-ness, so the UI should signal it, not just stream it.
- **Inference:** Onderdijk et al. found physical presence predicts connectedness. Spatial cues (the needle on a specific point of the Earth, a subtle hint of that location's light at night, possibly gentle stereo placement) plausibly raise felt presence. This is untested for audio-only radio.
- **Inference:** The Radio Garden ethnography's "escape from likes" and "dial-searching nostalgia" match strayhum's vinyl and needle metaphor. Older users may find the record metaphor intrinsically meaningful, and younger users may read it as aesthetic.

### Gaps
- **No controlled study found** comparing live radio vs the same audio recorded, for felt connection, presence or enjoyment.
- No peer-reviewed study of Radio Garden users with quantitative measures (session length, return rate, wellbeing) was found.
- No study of "window-swap" style (other people's windows) COVID experiences with outcome measures was found. Coverage is journalistic.

---

## 7. Motion design: durations, easing, long transitions, and perceived waiting

### Takeaway
UI-transition guidance converges on **~100-500 ms** (NN/g; Material ~150-400 ms for most transitions). Long transitions are acceptable only when they carry meaning or mask real latency, and they must be skippable and honour reduced-motion settings. Perceived waiting is shorter when it is filled, explained and visibly progressing (Maister; Harrison et al.). The **0.1 s / 1 s / 10 s** response-time limits remain the standard frame.

### Cited Findings
- **NN/g, "Executing UX Animations: Duration and Motion Characteristics".** Most UI animations should be **100-500 ms**, depending on complexity and distance. About 100 ms suits simple feedback (checkbox, toggle) and 200-300 ms larger changes such as a modal opening. Up to ~400 ms is for large movements on big screens. Use the shortest duration that isn't jarring; animations tend to run too long rather than too short. [V] — [NN/g](https://nngroup.com/articles/animation-duration)
- **NN/g response-time limits** (from Miller 1968 and Card et al. 1991): 0.1 s feels instantaneous; 1 s keeps the user's flow of thought; 10 s is the limit for keeping attention on the task. Beyond ~1 s, show feedback. [R] — [NN/g "Response Times: The 3 Important Limits"](https://www.nngroup.com/articles/response-times-3-important-limits/)
- **Material Design (M2) "Speed".** Typical mobile transitions are ~300 ms; elements entering ~225 ms and exiting ~195 ms; large, complex full-screen transitions take longer (~375 ms); desktop should be faster (~150-200 ms). M3 duration tokens range from 50 ms ("short") to 1000 ms ("extra-long"). [R] — [M2 Speed](https://m2.material.io/design/motion/speed.html); [M3 easing and duration](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs)
- **Apple HIG, Motion.** Use motion purposefully, prefer brevity and realism, don't make people wait on animations to interact, and respect the system **Reduce Motion** setting. [R] — [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion). The web equivalent is the `prefers-reduced-motion` media query and WCAG 2.3.3 "Animation from Interactions" (AAA). [R] — [WCAG 2.3.3](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html)
- **Harrison, Amento, Kuznetsov & Bell (2007), UIST**, "Rethinking the progress bar". Progress-bar **behaviour (pace and acceleration over time) changes perceived duration**. Bars that accelerate toward the end were perceived as faster than linear or decelerating ones, even for identical actual durations. [V that the study classifies behaviours that perceptually speed up or slow down; R for "accelerating at the end is best"] — [CMU KiltHub](https://kilthub.cmu.edu/articles/journal_contribution/Rethinking_the_Progress_Bar/6470396/1); [project page](https://chrisharrison.net/index.php/Research/ProgressBars)
- **Harrison, Yeo & Hudson (2010), CHI**, "Faster progress bars: manipulating perceived duration with visual augmentations". Backward-moving ribbing and pulsation made bars feel faster. [R: about 11% perceived speed-up] — [DOI](https://doi.org/10.1145/1753326.1753556)
- **Maister (1985), "The Psychology of Waiting Lines"** (in Czepiel et al., *The Service Encounter*). Occupied time feels shorter than unoccupied time; pre-process waits feel longer than in-process waits; anxiety, uncertainty and unexplained waits make waits feel longer. This is a conceptual and practitioner essay, not an experiment. [R] — [PDF (Columbia course copy)](http://www.columbia.edu/~ww2040/4615S13/Psychology_of_Waiting_Lines.pdf)

### Inferences
- **Inference (strayhum):** The ~3 s needle spin is **6-30× longer than UI-transition guidance**, but it isn't a UI transition. It is a content ritual and, crucially, it **masks stream connection latency**, which on live Icecast/Shoutcast streams commonly runs about 1-3 s. In Maister's terms it turns a pre-process unexplained wait into an "occupied, in-process" wait. That is the strongest justification for its length. Recommendations consistent with the evidence:
  1. **Tie the spin's end to real buffering**, e.g. spin until the stream's `canplay` fires, with a minimum of about 1.5-2 s and a maximum before showing a fallback, rather than a fixed 3 s. Otherwise users sometimes wait on the animation after audio is ready, and sometimes on silence after it ends.
  2. **Use Harrison-style deceleration-into-landing as a felt "nearly there" cue.** Easing out as the needle settles reads as approaching completion. The progress-bar studies suggest acceleration toward the end makes waits feel shorter, so a spin that slows only in the final ~500 ms, rather than over the whole 3 s, is the analogous choice. This is an analogy, not tested.
  3. **Make repeat drops faster or skippable** (NN/g: animations tend to be too long; Apple: don't make users wait on animation).
  4. **Honour `prefers-reduced-motion`** with a crossfade or instant reveal.
- **Inference:** The ~3 s audio fade-in after the reveal adds to time-to-music. Hearing something (crackle) within about 100 ms of the needle landing keeps the 0.1 s "instant feedback" contract even if the music fades in slowly; the current synthesized thump does exactly this.
- **Inference:** Auto-drift every 4-7 min is ambient motion. Large, slow camera moves on a 3D globe can trigger vestibular discomfort for some users, which is the rationale for WCAG 2.3.3. Keep drift slow and provide a reduced-motion path.

### Gaps
- No empirical study found on **long "cinematic" or ritual transitions** in entertainment or art apps vs short UI transitions (e.g., enjoyment vs annoyance over repeated exposure). Guidance for ritual animations is practitioner opinion.
- Material and Apple specifics were not re-fetched this session (marked [R]); exact values should be verified against current docs before quoting.

---

## 8. Sound in UI: earcons, auditory icons, skeuomorphic sound, annoyance, autoplay

### Takeaway
Two classic approaches exist. **Auditory icons** (Gaver) are everyday sounds with a semantic link to the event and are easier to learn. **Earcons** (Brewster) are abstract musical motifs, often preferred aesthetically but needing learning. A needle-drop thump and crackle is a textbook auditory icon. Annoyance research is thin. Browser autoplay rules **require a user gesture before audio**, which the single intro button satisfies.

### Cited Findings
- **Gaver (1986), *Human-Computer Interaction* 2(2), "Auditory icons"** and **Gaver (1989), "The SonicFinder", *HCI* 4(1).** Auditory icons use environmental sounds with a semantic link to what they represent, aiming for "natural, non-annoying" audio feedback. [V for concept; DOIs R] — [IOA PDF](https://www.ioa.org.uk/system/files/publications/WW%20GAVER%20AUDITORY%20ICONS.pdf); [DOI 1986](https://doi.org/10.1207/s15327051hci0202_3); [DOI 1989](https://doi.org/10.1207/s15327051hci0401_3)
- **Brewster, Wright & Edwards (1993), CHI**, "An evaluation of earcons for use in auditory human-computer interfaces". Structured earcons (motives varying in rhythm, pitch, timbre and register) communicated information effectively. Musical timbres were better recognised than simple tones. [V for study; R for timbre detail] — [PDF](https://www.dcs.gla.ac.uk/~stephen/papers/CHI93.PDF)
- **Comparative findings, as reviewed by Brewster.** Jones & Furner found subjects **preferred earcons** but **associated auditory icons with commands more accurately**. Lucas found no response-time difference between earcons and auditory icons, with speech faster. A later review notes Jones & Furner did not describe their stimuli well. [V via review] — [Brewster thesis](https://www.dcs.gla.ac.uk/~stephen/papers/theses/Brewster_thesis_tagged.pdf)
- **Chrome autoplay policy.** Since Chrome 71, an `AudioContext` created before a user gesture starts "suspended" and must be `resume()`d in a gesture handler. Media with sound is blocked without prior interaction. Chrome offers no site exemptions. [V] — [Chrome: Autoplay policy](https://developer.chrome.com/blog/autoplay); [Web Audio and autoplay](https://developer.chrome.com/blog/web-audio-autoplay?hl=en); [Chromium design rationale](https://www.chromium.org/audio-video/autoplay/autoplay-policy-design-rationale)

### Inferences
- **Inference (strayhum):** Needle thump plus crackle is a well-motivated **auditory icon**: the sound maps semantically to "playback is starting from a record". Gaver's work predicts it is learnable with zero instruction. Keep it **short (<~500 ms thump), quieter than the music, and not repeated on every auto-drift** if drift is frequent. Repetitive UI sounds are a known annoyance source in practice, though rigorous thresholds weren't found.
- **Inference:** The crackle can double as a **"connecting" bed** that fills the latency gap (Maister: occupied time feels shorter), crossfading into the stream. If a stream fails, the crackle continuing, then the needle "lifting" with a soft sound, is a graceful, in-metaphor failure signal.
- **Inference:** Because the intro button is the required user gesture, create and resume the AudioContext **in that click handler** and play a soft first sound immediately. This confirms audio works and avoids "silent first drop" bugs on Safari and Chrome.

### Gaps
- **No good empirical data found on annoyance thresholds** (frequency, loudness, repetition) for UI sounds in consumer web apps.
- No study found on skeuomorphic audio (vinyl crackle) specifically and its effect on perceived warmth or quality.

---

## 9. Lean-back / ambient listening and what keeps such apps open for hours

### Takeaway
Most everyday music listening is **background to another activity** (ESM studies: music present in roughly 40% of sampled moments, usually not the main focus). Diverse, self-directed listeners are the most retained on Spotify. Radio's long-standing role as "company" suggests long sessions are sustained by low-demand continuity, a sense of presence or community, and **no interruptions**, rather than by repeated active engagement.

### Cited Findings
- **Sloboda, O'Neill & Ivaldi (2001), *Musicae Scientiae* 5(1):9-32.** An experience-sampling (pager) study of everyday music. A later paper (Nusbaum et al. 2014) summarises it as finding music present about **44% of the time, usually in the background of another activity**. [V for study; 44% via secondary citation] — [Aberystwyth record](https://research.aber.ac.uk/en/publications/functions-of-music-in-everyday-life-an-exploratory-study-using-th/); [Nusbaum et al. 2014](https://beatylab.la.psu.edu/files/2020/08/2014a_Nusbaum_PACA.pdf)
- **Krause, North & Hewitt (2015), *Psychology of Music*, ESM study of listening devices and choice.** Listening often accompanies other tasks, and perceived control over the music relates to how people value it. [R; details not re-verified] — [JCU repository](https://researchonline.jcu.edu.au/64286/7/64286_Krause_et_al_2015.pdf)
- **Radio as company.** Sinton's talkback study and Krause's older-adult work report radio provides company, comfort and a sense of community. [V] — [AUT](https://openrepository.aut.ac.nz/bitstream/handle/10292/14272/SintonM.pdf); [PMC7775306](https://minerva-access.unimelb.edu.au/bitstream/11343/272632/1/PMC7775306.pdf)
- **Spotify (Anderson et al. 2020).** Organic, diverse listening is associated with lower churn. [V] — [PDF](https://www.cs.utoronto.ca/~ashton/pubs/alg-effects-spotify-www2020.pdf)
- **Radio Garden.** Use was sustained since 2016 and through the pandemic. [V] — [Lewis & Mitchell 2021](https://repository.londonmet.ac.uk/7089)

### Inferences
- **Inference (strayhum):** For hours-long use the product must work as a **background tab**:
  - Audio must keep playing when the tab is hidden. Pause or throttle the WebGL render loop when hidden to save CPU and battery, while keeping audio alive.
  - Auto-advance on failure must be silent-safe (no modal that blocks).
  - Auto-drift must not produce jarring loudness jumps; consider loudness-normalising via a WebAudio compressor or gain smoothing.
  - Use the Media Session API so OS media keys and lock-screen show "City, Country — station", which keeps the app present when backgrounded.
- **Inference:** Auto-drift every 4-7 min serves the background listener (continuity with gentle novelty). It may annoy someone who just found a song they love mid-track. Making drift easily pausable, or not drifting while a "Keep"ed station plays, fits the evidence that perceived control raises listening value (Krause et al.).
- **Inference:** Loudness or volume shifts, silent streams and talk segments are the main "interruptions" that end background sessions. Detecting near-silence (an RMS threshold over N seconds) and auto-advancing, as strayhum already does, is the right pattern. Tuning N is a product decision; no published threshold was found.

### Gaps
- **No published research found on what keeps ambient or lean-back web apps open for hours** (session-length drivers for browser tabs, Lofi Girl-style streams, Radio Garden session metrics).
- No peer-reviewed data found on listener tolerance for silence or dead air before abandoning a stream.
- The 44% ESM figure comes via secondary citation; Krause et al. 2015 details were not verified.

---

### Cross-cutting evidence-strength summary (for the report writer)
- **Strong / replicated:** fast aesthetic first impressions (Lindgaard; Tractinsky 2006; Tuch 2012); low complexity is preferred (Tuch; Reinecke); the peak-end rule in general (meta-analysis r ≈ .58); dopamine involvement in music pleasure (Salimpoor; Ferreri causal); response-time limits; browser autoplay rules (policy fact).
- **Moderate / conditional:** aesthetic-usability effect (true pre-use, reversed by poor usability); inverted-U for familiarity and complexity; serendipity-to-satisfaction (moderated by curiosity, sometimes negative); live performance producing more connection than recorded (one COVID-era study set).
- **Weak / mostly practitioner or qualitative:** motion-duration numbers (guidelines, not experiments); peak-end in interactive HCI (mixed); Radio Garden user experience (insider qualitative); ambient-session retention drivers (no research found); UI-sound annoyance thresholds (no research found).
