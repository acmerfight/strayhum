# Typography for strayhum (nocturnal, music-themed, light-on-dark three.js site)

Scope note: about 15 tool calls. Several primary pages (Google Fonts Knowledge glossary, Material "Adjusting Grade for Mode" blog, Thalmann's Behance write-up) returned only titles or a 403 to the fetcher. Where a claim comes from a search-result snippet and not a full-page read, it is marked "(snippet)". Contrast ratios in this file are my own WCAG 2.x calculations and are labelled as such.

Current spec being evaluated: Cormorant Garamond 300 italic for city names at clamp(56px, 6.2vw, 104px) with -0.02em tracking; 300 for the hero at clamp(44px, 4.2vw, 76px) with line-height 0.94; 400 at 21-23px for body and station names. IBM Plex Mono 300/400, uppercase, 9.5-11px, tracking 0.12-0.22em. Ink #ece6d9 at 100/64/53% alpha on #0a0e13.

## 1. Light-on-dark: irradiation, weight compensation, hairlines, minimum sizes

### Takeaway
Type designers agree that light-on-dark type looks heavier ("irradiation" plus screen "light bleed"). On emissive screens the usual fix is to make it slightly *lighter* (a negative grade), not heavier. The fix that matters for thin high-contrast faces is different: reversed type needs "open counters, somewhat looser spacing, and thin lines that won't dissolve into noise". Cormorant's light weights have extremely thin hairlines, and its designer says he will "probably never make anything optimized for small sizes". So Cormorant 300 is safe at display sizes, but at 21-23px body/station size and in 53%-alpha ink it is the weakest part of the system.

### Cited Findings
- TypeDrawers "White on black" thread (2021, working type designers):
  - Thomas Phinney says the difference is "primarily a difference in apparent weight". Reversed *print* needs to be heavier, but light-emitting *screens* call for lighter ("light bleed", probably amplified by the irradiation illusion, which Galileo already described).
  - Chris Lozos: "reversed type needs to be a tad bolder" (print context).
  - Scott-Martin Kosofsky lists what makes reverses work: "sufficiently open counters, somewhat looser spacing, and thin lines that won't dissolve into noise".
  - Peter Constable says Dalton Maag's "Darkmode" axis differs from weight because "weight affects advance widths; 'Darkmode' does not", which makes it like a grade axis.
  - Matthijs Herzberg suggests slightly more tracking for reversed type. Alex Visi objects that tracking alone cannot fix the weight difference.
  - Precedent: FF Transit (1993) shipped separate positive and negative signage styles.
  - [TypeDrawers – White on black](https://typedrawers.com/discussion/comment/54288)
- Adam Argyle (Chrome DevRel) says light text "appears thicker than the dark text counterpart, even though the font weight is the same". He uses the GRAD axis to compensate without reflow. His values: light mode `GRAD 0`; dark mode `GRAD -50` ("fine-tune for your eyes"); dark plus `prefers-contrast: more` `150`; dark plus `prefers-contrast: less` `-150`. — [nerdy.dev](https://nerdy.dev/adjust-perceived-typepace-weight-for-dark-mode-without-layout-shift)
- Material Design has published research titled "Adjusting Grade for Mode", which asks what grade is equally readable in light and dark mode. Its body could not be retrieved, so no numbers are reported here. — [Material blog](https://material.io/blog/readability-research)
- Firefox has a bug report noting light-on-dark text can look "blown out" or blurred. It suggests a faint dark text-shadow as a workaround. — [Mozilla bug 756393](https://bugzilla.mozilla.org/show_bug.cgi?id=756393) (snippet)
- Thalmann on Cormorant's thins: "The thins in the Bold cut look vanishingly thin compared to the stems". He also says he will "probably never make anything optimized for small sizes and bad resolution". — [TypeDrawers, Thalmann](https://typedrawers.com/discussion/comment/25152)
- **My own WCAG 2.x calculation**, #ece6d9 over #0a0e13 at each alpha:
  - 100% → 15.6:1
  - 64% (≈#9b9892) → 6.7:1
  - 53% (≈#82807c) → 4.9:1
  - 45% → 3.9:1
  - 38% → 3.1:1
  - The WCAG AA threshold for normal text is 4.5:1 ([W3C Understanding 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), cited from known URL, not fetched this session). So 53% passes only narrowly, and any lower alpha used for 9.5-11px mono metadata would fail.

### Inferences
- Cormorant Garamond 300 italic at 56-104px is in the design's intended range (see section 2). The hairlines will read as "light drawn on ink", which fits the vinyl-in-light concept.
- At 21-23px with weight 300 or 400, the hairlines of a display-optimized Garamond on an emissive dark background risk breaking up, especially on 1x screens. Kosofsky's "thin lines that won't dissolve into noise" is the failure mode.
- Recommendation: for anything under about 28-32px, either use Cormorant Garamond at 500 (Medium), or switch the small text to a face with an optical-size axis or a text cut (see section 2). This is an inference; no source gives a numeric threshold for Cormorant.
- Do not compensate by going heavier on the large display text. On screens, sources point to the opposite (slightly lighter or negative grade). Cormorant has no GRAD axis, so this cannot be tuned without reflow.
- 9.5px IBM Plex Mono 300 in 53-64% ink is the most fragile text on the page. Three reasons: a light weight, a small size, and reduced alpha that also adds anti-aliasing fringing. Prefer Plex Mono 400 at 10.5-11px minimum, with at least 64% alpha for anything a user must read. Keep 53% for purely decorative labels only.

### Gaps
- Could not retrieve the numeric results of Material's grade-for-mode study, or the Google Fonts Knowledge GRAD and opsz articles (pages rendered empty to the fetcher).
- Found no source giving a sourced minimum px size for Cormorant on dark backgrounds. Found no Apple HIG text on weight compensation in dark mode.

## 2. Cormorant Garamond: intent, variants, weaknesses, and alternatives with licensing

### Takeaway
Cormorant is explicitly a free *display* family (OFL). Thalmann intended it as "a display companion to traditional Garamonds (like EB Garamond)". The "Garamond" variant has larger counters and is the most text-friendly member, but it is still not a text face. The craft move typographers would suggest is to keep Cormorant for the large italic city names, which is its best use, and give text-size serif duties to a face with real optical sizes or a dedicated text cut. Alternatively, upgrade the display face to a commercial high-contrast serif with a display/fine optical cut.

### Cited Findings
- The README calls it "a free display type family developed by Christian Thalmann". It was "heavily inspired by Claude Garamont's immortal legacy". There are 9 styles: Roman, Italic, Infant, Infant Italic, Garamond, Garamond Italic, Upright Cursive, Small Caps, Unicase. The license is SIL Open Font License. — [CatharsisFonts/Cormorant on GitHub](https://github.com/CatharsisFonts/Cormorant)
- Thalmann: "Cormorant was intended as a display companion to traditional Garamonds (like EB Garamond)". On a text version: "Perhaps if enough people were interested in a Cormorant Text typeface…" He made no commitment. — [TypeDrawers](https://typedrawers.com/discussion/comment/25152)
- Thalmann's Behance write-up (snippet; the page returned 403 to the fetcher) makes two points:
  - Traditional Garamond cuts "make for exquisite reading at book sizes" but "appear clumpy and inelegant at larger sizes". Cormorant's quality is "most evident in titling and poster usage at the largest sizes".
  - Cormorant Garamond offers "larger counters and subtly more features".
  - [Behance – Cormorant](https://behance.net/gallery/28579883/Cormorant-an-open-source-display-font-family) (snippet); Typewolf likewise calls the Garamond variant more suitable for text — [Typewolf](https://www.typewolf.com/cormorant) (snippet)
- Alternatives (limited data retrieved):
  - Canela (Commercial Type): about $72 per style for web on one retailer. — [type.today](https://type.today/en/canela) (snippet)
  - Ogg (Sharp Type) is "emphatically a display typeface", calligraphic and luxurious. — [fontalternatives](https://fontalternatives.com/compare/canela-vs-ogg/) (snippet, aggregator)
  - GT Sectra (Grilli Type) combines broad-nib calligraphy with "the sharpness of the scalpel knife". GT Sectra Fine has higher contrast, closer to the classical model. It is licensed only via Grilli Type. — [fontalternatives](https://fontalternatives.com/compare/canela-vs-gt-sectra/), [Behance GT Sectra](https://www.behance.net:443/gallery/19162385/GT-Sectra-Typeface) (snippets)
  - Signifier is a Klim Type Foundry design. No price was found. — [fontalternatives](https://fontalternatives.com/compare/gt-alpina-vs-signifier/) (snippet)

### Inferences
- Labelled as inference, from general knowledge of the Google Fonts catalogue; not verified this session. Free OFL options with a real `opsz` axis are Fraunces (also has "SOFT" and "WONK" axes), Newsreader (opsz 6-72), and Literata. With `font-optical-sizing: auto`, these thicken hairlines and open spacing automatically at small sizes, which is exactly the light-on-dark fix from section 1.
- Concrete pairing idea (inference): keep Cormorant Garamond Light Italic for city names. Set the 21-23px station names and body in Cormorant Garamond 500, or in EB Garamond, the text Garamond Thalmann designed Cormorant to accompany. Alternatively use Newsreader at text opsz.
- For "love at first sight" beyond the free tier, commercial display serifs with fine or display optical cuts would give more distinctive italics than Cormorant: GT Sectra Fine, Canela, Ogg, and Signifier, which has very light weights. Expect per-style web licenses in the tens of dollars to low hundreds of dollars (one data point: Canela at about $72 per style).

### Gaps
- No verified web-license prices for Ogg, GT Sectra, Signifier, Editorial New/PP Editorial, Tiempos or Instrument Serif. No verified opsz ranges for Fraunces/Newsreader (from memory only).
- No expert review that critiques Cormorant's text-size weaknesses in detail, beyond the designer's own statements.

## 3. Pairing a display serif with monospace; caps tracking, small caps, figures

### Takeaway
Butterick's sourced rule is to add 5-12% letterspacing to all caps and small caps, and not to letterspace lowercase except below about 9pt. The current mono tracking of 0.12-0.22em is at or above the top of that range. 0.22em is well beyond it and reads as a fashion or "luxury" gesture, not a typographic norm.

### Cited Findings
- "You always add 5–12% extra letterspacing to text in all caps or small caps." "Lowercase letters don't ordinarily need letterspacing." Typographers add some to lowercase below 9pt and often remove it at headline sizes. — [Butterick, Practical Typography – Letterspacing](https://practicaltypography.com/letterspacing.html)
- Herzberg (TypeDrawers) suggests slightly looser spacing helps reversed (light-on-dark) type. — [TypeDrawers](https://typedrawers.com/discussion/comment/54288)
- Cormorant ships dedicated "Small Caps" and "Unicase" styles. — [GitHub README](https://github.com/CatharsisFonts/Cormorant)

### Inferences
- Trim the mono eyebrows from 0.12-0.22em to about 0.08-0.14em. Monospace caps already carry generous built-in sidebearings, so Butterick's 5-12% applies roughly as-is or less. Light-on-dark justifies the upper end (inference).
- Use a single tracking value system-wide, not a 0.12/0.22 spread, so it reads as one voice.
- IBM Plex Mono is monospaced, so every figure is inherently tabular. Times, frequencies, listener counts and coordinates will align without `tnum`, which is a functional reason to keep a mono for metadata.
- Alternative for more "editorial" elegance: replace some mono eyebrows with Cormorant SC, or with `font-variant-caps: all-small-caps` where the font supports `smcp`/`c2sc`, tracked about 5-8%. Keep mono only for data such as times, coordinates and kHz/BPM. This gives a three-voice system (italic display / roman text / data mono) with a clear rationale.
- Old-style numerals suit running text in the serif. Lining or tabular figures suit data. Since data is in mono, the serif can use `onum` where it supports it (not verified for Cormorant).

### Gaps
- No source found with a type designer's explicit opinion on IBM Plex Mono paired with Cormorant. Did not verify which OpenType features (`smcp`, `c2sc`, `onum`, `lnum`, `tnum`) the Google Fonts build of Cormorant Garamond exposes.

## 4. Display craft: tracking, line-height, wrapping, optical sizing

### Takeaway
Butterick supports removing letterspacing from large lowercase, which fits the -0.02em on the 56-104px italic. `text-wrap: balance` is the sourced modern tool for 2-line heroes and city names. The hero line-height of 0.94 is in the usual "tight display" territory, but no source fixes an exact number.

### Cited Findings
- Typographers "often remove" letterspacing from lowercase at larger sizes such as headlines. — [Butterick](https://practicaltypography.com/letterspacing.html)
- On `text-wrap: balance`, MDN says:
  - It "best balances the number of characters on each line". It is meant for headings, captions and blockquotes.
  - It only applies to blocks of "six or less [lines] for Chromium and ten or less for Firefox".
  - `pretty` uses "a slower algorithm that favors better layout over speed", meant for body copy with fewer orphans.
  - `text-wrap` is Baseline "widely available" since March 2024.
  - [MDN text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap)

### Inferences
- The hero "Somewhere, / a song is playing." has a deliberate manual break, so use an explicit `<br>` or two spans. `balance` is for responsive fallbacks. Apply `text-wrap: balance` to city names, which can wrap at narrow widths (for example "Rio de Janeiro"), and `text-wrap: pretty` to descriptive body.
- With line-height 0.94 on an italic Garamond, ascenders of line 2 (l, y, g descender of "song", "playing") may collide with descenders of line 1. Check "g" in "song" against "l" in "playing". 0.94-1.0 is fine if no collision occurs.
- -0.02em on a *light italic* at 104px is reasonable. Italics are already narrow, so going tighter than -0.02 to -0.03em risks touching on swashy forms (inference).
- Optical kerning: `font-kerning: normal` is the default. Hanging punctuation (`hanging-punctuation: first`) is Safari-only as far as I know (unverified), so align the comma in "Somewhere," optically by hand if needed.

### Gaps
- Did not retrieve published CSS values from exemplary editorial sites (NYT, Bloomberg Businessweek, The Pudding, Pentagram, Klim/Grilli/Commercial Type specimens, Apple editorial). Any claims about their specific values would be unsourced.

## 5. Type in motion

### Takeaway
Sourced guidance is to make text readable by default and layer animation on top, and to honor `prefers-reduced-motion`. One editorial review rates "blur-in" reveals as high legibility risk and prefers fade plus small translate. Hard research on stagger timing or blur radius was not found.

### Cited Findings
- web.dev split-text guide: text should be readable by default with animation on top. Under `prefers-reduced-motion: reduce` the HTML is left unsplit and no animation runs. — [web.dev – Building split text animations](https://web.dev/articles/building/split-text-animations)
- Motion-legibility review (non-primary blog):
  - It rates blur-in reveals as high legibility risk and suggests fade with slight translate instead.
  - It concludes containers should move more than words, and entry animation is safer than continuous motion.
  - "If a component only feels clear after the animation finishes, the component itself is weak."
  - [fonts-compare blog](https://fonts-compare.vercel.app/blog/accessibility-motion-type-legibility) (secondary, treat as opinion)
- Accessibility practice in kinetic-text components: the full phrase is read to screen readers and per-letter spans are `aria-hidden`. — [Framer Kinetic Text](https://www.framer.com/marketplace/components/kinetic-text/?via=framax) (vendor)

### Inferences
- For strayhum, city-name changes as the user moves between stations could use a short opacity plus 4-8px rise with a slight letter or word stagger, settling to a fully static state. A blur-to-sharp reveal is atmospheric but should be brief, and the resting state must be crisp. Light-on-dark hairlines in blur may also look smeary (inference, linked to the "blown out" rendering issue).
- Split letters into `aria-hidden` spans and keep an accessible full label. Under reduced motion, crossfade only.

### Gaps
- No primary source from title designers (for example Kyle Cooper or Pentagram motion) on reveal timing. No controlled studies on stagger durations.

## 6. Hierarchy and restraint

### Takeaway
No source retrieved this session gives a numeric rule for how many sizes or weights to use. Material's type system expresses hierarchy through weight, size, letter spacing and case, and uses Light weights for its largest display styles (Headline1 Light 96sp, Headline2 Light 60sp). That supports the current choice of Light for huge display text.

### Cited Findings
- Material type scale defaults: Headline1 = Light 96sp, Headline2 = Light 60sp, regardless of theme. Hierarchy is conveyed by weight, size, letter spacing and case. — [Material typography theming](https://m2.material.io/develop/android/theming/typography) (snippet)

### Inferences
- The current system has 3 serif sizes (city, hero, body) plus 1 mono size band (9.5-11). Collapsing the mono band to one or two exact sizes, such as 10.5 and 12px, and one tracking value would increase perceived rigor.
- A modular ratio between body (22px) and hero max (76px) is about 3.45, roughly a 1.5 ratio cubed. City max 104px / 76px ≈ 1.37. These numbers are my calculations, not sourced recommendations.

### Gaps
- No sourced modular-scale guidance (for example Tim Brown's "More Meaningful Typography") was retrieved this session.
