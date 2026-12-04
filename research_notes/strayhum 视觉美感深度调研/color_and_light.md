# Color and light in night imagery: what the masters do, and what transfers to strayhum

Scope: how night-imagery makers handle color, glow and the dark-to-light balance, applied to strayhum, a three.js "Earth at night as a record of light". Current renderer, from the brief: background #0a0e13 and disc #080b10; night points amber #ffb46b; day points silver rgb(0.74,0.80,0.90); UnrealBloom strength 0.32, radius 0.25, threshold 1.15; land at about rgb(0.06–0.10); 5% CSS grain.

Research ran on 2026-12-04 with about 17 tool calls. Some primary sources could not be fetched: Esri blog pages returned HTTP 403, the hint.fm site has a self-signed certificate, and the Cornell PDF timed out. Those gaps are marked below.

---

## 1. NASA Black Marble / Earth at Night: how the composites were colored and composited

### Takeaway
NASA's public night-lights images take a panchromatic (grey) light measurement, composite it from clean moonless, cloud-free pixels, and lay it over an existing daytime Blue Marble surface that is shaded to look like night. The lights are shown warm and yellow. The surface is a dim, real-colored Earth, not a flat black. None of the pages I could reach state the exact colorization recipe.

### Cited Findings
- 2012 Black Marble: "The data was acquired over nine days in April 2012 and thirteen days in October 2012." The night data "was then mapped over existing Blue Marble imagery to provide a realistic view of the planet." Credit: "NASA Earth Observatory image and animation by Robert Simmon." — [NASA Earth Observatory, Night Lights 2012: The Black Marble](https://science.nasa.gov/earth/earth-observatory/night-lights-2012-the-black-marble-79803/)
- Compositing rule: "Swaths of VIIRS data are processed to find moonless, non-cloudy pixels. These 'good' pixels are averaged at each location." — NASA SVS / Earth Observatory text quoted in search results for [Night Lights 2012](https://science.nasa.gov/earth/earth-observatory/night-lights-2012-the-black-marble-79803/) and [SVS "The Night Electric"](https://svs.gsfc.nasa.gov/11146/)
- The sensor is the VIIRS "day-night band", which "detects light in a range of wavelengths from green to near-infrared". It sees city lights "down to the scale of an isolated highway lamp", plus wildfires, gas flares, auroras and reflected moonlight. The data is therefore one broadband channel, and any display color is a choice by the maker. — [NASA EO Night Lights 2012](https://science.nasa.gov/earth/earth-observatory/night-lights-2012-the-black-marble-79803/); [NASA Black Marble intro deck (2020)](https://disasters.nasa.gov/sites/default/files/2020-12/BlackMarble_2020.pdf), which gives the band as panchromatic over about 500–900 nm.
- In the regional Europe/Africa/Middle East view, "auroras, fires, and other stray light have been removed to emphasize the city lights." The makers edited out non-city light to keep one subject. — [NASA SVS Earth at Night gallery](https://svs.gsfc.nasa.gov/gallery/earthat-night-imagery/)
- Older 1990s/2000 "Earth's City Lights" method: "The city light data does not contain any surface features, so they must be combined with a daytime surface image (shaded to simulate a nighttime view)." A computer-generated terminator separated day from night. — [Smithsonian, "Black Marble, Interrupted"](https://www.smithsonianmag.com/smart-news/black-marble-interrupted-our-mark-on-the-night-sky-from-space-153152640/), relaying NASA's description
- NOAA Science On a Sphere's "Blue Marble and Nighttime Lights" shows true daytime color on one side of the Earth and night lights on the other, using 2001 MODIS Blue Marble data and 1994–95 DMSP lights. — [NOAA SOS dataset page](https://sos.noaa.gov/datasets/blue-marble-and-nighttime-lights/)
- The operational "Black Marble Nighttime Blue/Yellow Composite" shows "nighttime city lights in shades of yellow with clouds presented in shades of blue", combining the Day/Night Band with the M15 infrared band. The scheme was "originally designed by the Naval Research Lab". This is a sourced instance of the warm-lights-on-cool-surround pairing. — [NASA Earthdata, Blue/Yellow Composite](https://www.earthdata.nasa.gov/es/news/feature-articles/new-black-marble-nighttime-blue-yellow-composite-product-makes-detecting)
- NASA's Black Marble deck lists the spectral response of common street lights. It notes that high-pressure sodium (HPS) was "popular until 2014 on street lighting", alongside LED and metal halide. The real color of city light is shifting from sodium amber toward whiter LED. — [NASA Black Marble intro (2020) PDF](https://disasters.nasa.gov/sites/default/files/2020-12/BlackMarble_2020.pdf)

### Inferences
- (Inference) The NASA formula has three parts. (a) Lights are a single warm, desaturated-yellow ramp whose brightness carries all the data. (b) The surround is a real surface darkened and cooled, so continents can be read, rather than black. (c) Non-subject light is removed. strayhum's amber stations on a moonlit grey-blue land already follow this. NASA's version suggests letting the land carry a little real texture or tone, such as a very faint hint of terrain or coastline, instead of a uniform tint.
- (Inference) Because the true signal is panchromatic, amber means "sodium-lit city at night" to the viewer. A slightly whiter core with an amber falloff would read as modern LED-era light and still look warm.

### Gaps
- I could not find Robert Simmon's own account of the exact color ramp for the 2012 or 2016 Black Marble: the hex values, the gamma, or how the Blue Marble was darkened and tinted. The Elegant Figures posts I reached are general color essays (see section 3). Searches for "Simmon sodium Black Marble" returned nothing primary.

---

## 2. John Nelson's "Firefly cartography" (Esri)

### Takeaway
Firefly is a hierarchy device. A dark, desaturated, vignetted basemap steps back. The subject is drawn as light: a white-hot center, a saturated theme color, and a transparent falloff. Lines are drawn as white cores over stacked, widening, increasingly transparent colored copies. Nelson's rationale is that glow expresses influence fading with distance, and that we are wired to notice glowing things.

### Cited Findings (all from [John Nelson, "Firefly Cartography", Adventures in Mapping, 17 Oct 2016](https://adventuresinmapping.com/2016/10/17/firefly-cartography/))
- Basemap: "Dark, de-saturated basemap (usually imagery)". Desaturating keeps the color channel free for the thematic data.
- Focus mask: an "inverted semitransparent fill of the area of interest" quiets the area outside the subject. Offset border copies at reduced opacity act as a soft drop shadow.
- A vignette is added, either as a gradient-filled layout rectangle or in a design tool.
- Context lines such as borders are pushed "down to about 20%" opacity, with a darker, thicker stroke underneath.
- Point glow: a radial gradient with an "abrupt white center", then opaque theme color, then a "fully transparent theme color at the perimeter."
- Line glow: "Lines stay white, copies in the thematic color, increasingly thick and increasingly transparent, stacked beneath."
- Color rule: "If the basemap is dark, the thematic data should increase towards brightness." Ramps stay on the warm side or the cool side, never a rainbow.
- Rationale: "I think we are wired to notice and note things that glow" (fire, sun, moon). Glow also expresses Tobler's first law: "the effect a thing has on its surroundings dissipates with distance … Things rarely just end abruptly." The basemap should "recede in visual priority." Nelson calls firefly cinematic, with "Clarity of Theme".
- Later Esri material: Firefly became a symbol set in ArcGIS Pro and Online, and Nelson published a Firefly imagery basemap. [Firefly basemap starter pack](https://www.esri.com/arcgis-blog/products/arcgis-pro/mapping/firefly-basemap-starter-pack-for-arcgis-pro/) is a 355 MB package with NASA imagery, per the search snippet. [Lightsaber/firefly lines](https://www.esri.com/arcgis-blog/products/data-management/data-management/lightsaber-lines-i-mean-firefly-lines). [Steal this Firefly style](https://www.esri.com/arcgis-blog/products/arcgis-pro/mapping/steal-this-firefly-style-please/). Those pages returned 403, so only search-snippet content is used here.
- A related Nelson technique blends the Firefly imagery with land cover at 65% transparency for a physical-map look, per the search snippet. — [Esri: physical map of Wyoming](https://www.esri.com/arcgis-blog/products/data-management/mapping/how-to-make-this-physical-map-of-wyoming-for-some-reason)

### Inferences
- (Inference) strayhum's point model, an HDR core plus threshold bloom, is the shader version of Nelson's "white center, then theme color, then transparent". The order matters: the core should pass through white, or a near-white warm tone, before the amber takes over. That reads as hot light, whereas a uniform amber disc reads as paint. The planned "roll off toward warm white" is consistent with this.
- (Inference) The star-trail arcs are "lines". Nelson's line recipe is a thin bright core over 2–4 progressively wider, fainter colored copies. That would make the arcs look like light rather than strokes. The number of copies is not sourced.
- (Inference) The focus mask and vignette suggest darkening the area outside the record disc, or the disc edge, more than the disc's interior.

### Gaps
- Nelson gives no numeric glow sizes, halo counts, or opacity steps for points in the reachable post. The "Firefly Recipes" story map and the "Steal this firefly style" post that may contain them were blocked with 403.

---

## 3. Data artists and cartographers on dark maps: Simmon, Viégas/Wattenberg, Koblin, nullschool, Sandvik, Taylor, Pfeiffer; perceptual color (OKLab/OKLCH), banding

### Takeaway
The sourced principles are these. Build ramps in a perceptual space: Simmon names CIE L*C*h or Munsell, and Ottosson's OKLab is the modern choice. Saturation is limited by lightness ("there's no such thing as a dark yellow"). Viégas and Wattenberg treat visualization as "an expressive medium that invites emotion." I found little sourced, artist-specific numeric guidance for the other names.

### Cited Findings
- Robert Simmon / NASA Earth Observatory, "Subtleties of Color" (Elegant Figures, 2013): "The purpose of data visualization—any data visualization—is to illuminate data." "Computer colors are linear and symmetrical, human color perception is non-linear and uneven." He recommends palettes defined in "a perceptual color space, like CIE L*C*h or Munsell", because interpolating there "helps ensure consistent change across the entire palette." On saturation versus lightness: "there's no such thing as a dark yellow", and very light or very dark colors look dull. Light colors on dark fields behave differently from dark colors on light fields. Series parts: 2 "The 'Perfect' Palette", 3 "Different Data, Different Colors", 4 "Connecting Color to Meaning", 5 "Tools & Techniques", 6 "References". — [NASA Earth Matters / Elegant Figures, Subtleties of Color part 1](https://science.nasa.gov/blogs/earth-matters/2013/08/05/subtleties-of-color-part-1-of-6)
- Björn Ottosson, OKLab: it is built for tasks like "saturation boosts that keep hue and lightness" and smooth transitions, and "Blending two colors should result in even transitions", without "passing through a warmer color than either original color". In his tests, CIELAB, CIELUV and HSV "all show hue shifts towards purple" when blending white with blue. OKLab "scales with exposure", so it works over a large dynamic range. Photoshop adopted it as "the default interpolation method for gradients", and Unity and Godot use it too. — [Ottosson, "A perceptual color space for image processing"](https://bottosson.github.io/posts/oklab/)
- Viégas & Wattenberg, Wind Map: MoMA holds it as interactive software (gift of the designers, 1751.2012). It assembles hourly-revised forecast data into a "living portrait" of US wind. — [MoMA collection record](https://www.moma.org/collection/works/163892); [MoMA Inside/Out](https://www.moma.org/explore/inside_out/2013/02/28/watching-the-wind-viegas-and-wattenbergs-wind-map/). The artists say they "believe visualization to be an expressive medium that invites emotion." — [Rhizome interview, 2012](https://old.rhizome.org/editorial/2012/nov/26/wind-project-fernanda-viegas-and-martin-wattenberg)

### Inferences
- (Inference, from the OKLab properties) Interpolate the night-to-day color of stations in OKLCH. The amber-to-silver ramp crosses the terminator and dusk band. An sRGB lerp from rgb(1.0,0.80,0.56) to rgb(0.74,0.80,0.90) passes through a greyed, desaturated middle. An OKLCH lerp keeps chroma and lightness steady while hue rotates. Alternatively, interpolate L and C separately and let hue snap near the terminator.
- (Inference, from Simmon's "no dark yellow") Faint stations dimmed by the 1/sqrt(crowding) factor will lose saturation and look muddy olive or brown if dimmed by scaling RGB. To keep faint stations reading as amber light, reduce intensity and add a slight hue shift toward orange-red as luminance drops. This mirrors how a cooling filament looks. Brighter points should drift toward yellow-white.
- (Inference) Banding: the background (#0a0e13, disc #080b10) sits at 8-bit code values around 8–19, where one code step is a large relative change. Dithering at ±0.5/255 is the minimum. It is safer to dither in the final output pass after tonemapping, with triangular-PDF or blue-noise dither of about ±1 LSB. That last part is general practice and not sourced here.

### Gaps
- Aaron Koblin (Flight Patterns), earth.nullschool (Cameron Beccario), Felix Pfeiffer, Bjørn Sandvik and Craig Taylor: no primary statements about their color choices were retrieved in this pass. Nothing about them is asserted here.
- The hint.fm wind page could not be fetched (self-signed certificate), so the exact rendering parameters (trail fade, white-on-grey palette) are unverified.

---

## 4. Star-trail and astrophotography processing

### Takeaway
Star-trail images are a lighten-blend (maximum) stack of many exposures. Two tools produce the beauty: gap-filling, so trails are continuous lines, and "comet mode", which fades each trail over time so it has a bright head and a dissolving tail. The foreground is kept at full brightness. The trails are not uniform.

### Cited Findings
- StarStaX blending modes: "Lighten" for classic trails, plus Darken, Average, Add, Multiply and Subtract. — [StarStaX official site](https://starstax.net/)
- Gap filling should "Close the dark gaps between exposures, so dotted star trails become smooth lines without being widened or merged". It follows the trail direction, with an Auto option. — [StarStaX](https://starstax.net/)
- Comet mode applies "temporal decay while stacking so stars fade along their trail with a natural comet-like look." The fade can sit at the end, at the start, or at both ends. "Keep Foreground" keeps the landscape at full brightness while the sky fades. — [StarStaX](https://starstax.net/)

### Inferences
- (Inference) Comet-style fade maps directly onto strayhum's latitude arcs. Each station's arc should be brightest at the station (the "head") and fade along its trailing direction (the tail), not be uniform. A fade at both ends gives a softer, ring-like look. A one-sided fade adds a direction of rotation and reads as motion, which suits a record turning. Linear intensity falloff along the arc, perceptually smoothed (for example falloff^2 in linear light), tends to look natural. This is unsourced craft knowledge.
- (Inference) A real star-trail stack has trails of different brightness and color, because stars have different temperatures. Slight per-station variation in trail warmth and brightness, keyed to data such as signal power or station age, would avoid a mechanical look.
- (Inference) "Keep Foreground" corresponds to keeping the land, groove and disc layers steady while only the light layer carries the decay or animation.

### Gaps
- Numeric comet-decay defaults in StarStaX were not on the landing page. The manual was not fetched.
- I did not retrieve sourced guidance on sky-background levels (not pure black), vignetting, or star color in published star-trail tutorials (Sky & Telescope, PetaPixel). Those remain unverified.

---

## 5. Cinematography of night and moonlight

### Takeaway
The sourced convention has four parts. Underexpose about 2 stops. Push the ambient "moonlight" cool, which is a perceptual convention tied to rod vision rather than physics. Keep practical sources warm and roughly white so they stand out against the blue. Moonlight works best as a side or back light, not a front light. Deakins prefers a soft, broad moonlight that washes a whole area.

### Cited Findings
- Day-for-night: "Stopping down the lens to underexpose the film by about two stops". Moonlight is made by gelling 5600K HMIs with CTB, or setting LEDs between 4000K and 6500K. LEDs dim to 1% without color shift. — [Filmmakers Academy, Cinematographer's Guide to Cinematic Moonlight](https://www.filmmakersacademy.com/blog-cinematic-moonlight-guide/)
- A common technique is a 5600K HMI through a window with the camera balanced to 3200K, so the window light goes blue while a tungsten practical stays warm. Practicals such as lit windows and headlights render roughly white while everything else goes blue. The blue "moonlight" look is a convention based on rod (scotopic) vision, not physics. — summarized across [PremiumBeat](https://www.premiumbeat.com/blog/lighting-day-for-night-interiors/), [Wikipedia: Day for night](https://en.wikipedia.org/wiki/Day_for_night), and [CineD](https://www.cined.com/sunlight-in-disguise-ways-to-approach-day-for-night-scenes/) via search synthesis. These are secondary sources.
- Physiology supporting the blue-night convention: in darkness, vision shifts from cones (photopic) to rods (scotopic), and "human vision is compromised", including color perception. — LACMA Turrell catalogue quoted in [Popular Science](https://www.popsci.com/science/article/2013-07/james-turrell-psychology/)
- Roger Deakins on No Country for Old Men: he wanted a soft "moonlight" effect over a large night basin, as he later attempted on True Grit. He placed it so it washed the area as "a sidelight or a backlight but rarely as a front light." — [British Cinematographer masterclass](https://britishcinematographer.co.uk/?p=33310), via search snippet
- Deakins on Blade Runner 2049 / The Goldfinch: he used large soft overhead rigs (Arri SkyPanels) to "completely control both the color and the light level." — [ASC, "Lives Under Siege"](https://theasc.com/articles/lives-under-siege-the-goldfinch-and-1917), via search snippet

### Inferences
- (Inference) strayhum already uses the complementary pairing of warm amber practicals (stations) against cool moonlit land. Two cinematographic refinements follow. (1) The cool fill should be very low in chroma, a slightly blue grey rather than saturated blue, because rods see little color. Saturated navy reads as "graded" rather than night. (2) Light the land as a side or back light, with the sheen grazing the terrain or grooves from one direction, not as a flat front fill. This matches Deakins' preference.
- (Inference) "Practicals render roughly white" supports keeping station cores near white, with amber appearing only in the falloff or halo.
- (Inference) Do not crush blacks. The disc (#080b10) and background (#0a0e13) differ by only about 2 code values. A deliberate step in lightness between the outer space, the disc, and the land would give the layers depth.

### Gaps
- No sourced contrast ratios, such as key-to-fill ratios or IRE levels for night exteriors, were found. No sourced Kelvin value for real moonlight was found; it is often quoted at about 4100K, but that is unverified here.

---

## 6. Light artists: Turrell, Eliasson, Ikeda, teamLab

### Takeaway
Turrell's dark works depend on time and adaptation. Light at the threshold of visibility becomes the experience: the work appears as the eye adapts, and the mind fills in. That supports restraint: very few, very faint lights in true darkness, revealed over time.

### Cited Findings
- Turrell Dark Spaces need about 10–15 minutes for visitors' eyes to acclimate. "In a Dark Space, light occupies a space between visible and invisible. It becomes both over time." — [MASS MoCA Turrell gallery guide (PDF)](https://massmoca.org/wp-content/uploads/2019/05/James_Turrell_gallery_guide.pdf), via search snippet
- In The Gloaming (2001), "After the eyes adjust to the darkness, a small batch of white light with a dark center appears off in the distance. It's only our own eyes thinking they are seeing that produces such results." — [Popular Science, "The Mind-Bending Science of James Turrell's Art"](https://www.popsci.com/science/article/2013-07/james-turrell-psychology/)
- Turrell calls the material of light "nonvicarious": it cannot be experienced without being present. — [The Art Story](https://theartstory.org/amp/artist/turrell-james/). This is a secondary source; the primary quote is not verified.

### Inferences
- (Inference) A staged reveal on load would echo the adaptation idea. The first frame is almost all dark; then over 2–4 s the land and grooves "adapt in" and fainter stations appear after the brightest ones. Light appearing in order of brightness resembles dark adaptation. This turns "love at first sight" into a moment that unfolds, without adding visual elements.

### Gaps
- No primary statements were retrieved for Olafur Eliasson, Ryoji Ikeda or teamLab within the call budget. Nothing about them is asserted here.

---

## 7. Glow rendering: physical vs kitsch; falloff shape; spikes, chromatic aberration, grain

### Takeaway
Physically based glare (Spencer et al., SIGGRAPH 95) treats bloom as the eye's point-spread function, scattered in the cornea, lens and retina. It has a narrow core and long, faint power-law tails, very different from the Gaussian blur used in game engines. Its purpose is to make a light source look brighter than the display can show. The tails should be wide and very faint, not a mid-radius haze.

### Cited Findings
- Spencer, Shirley, Zimmerman & Greenberg, "Physically-Based Glare Effects for Digital Images", SIGGRAPH 95, pp. 325–334. Glare is expressed via the human eye's point-spread function (PSF), with separate PSFs for photopic, mesopic and scotopic conditions. Bloom comes from scattering in the cornea, lens and retina. Flare (lenticular halo and ciliary corona) comes mainly from the lens. The digital PSF "can substantially increase the perceived dynamic range of computer simulations containing light sources." — [Cornell PDF](https://w1.graphics.cornell.edu/pubs/1995/SSZG95.pdf) / [Cornell page](https://en-cg-web.coecis.cornell.edu/pubs/1995/SSZG95.html), via search summary; the full text timed out
- Yoshida et al. (2008) contrast the physically based PSF with "a Gaussian kernel, which is commonly used in game engines", noting the resulting convolution kernel is "very different from the actual visual models." — [Yoshida et al. 2008, Cambridge PDF](https://www.cl.cam.ac.uk/~rkm38/pdfs/yoshida08bgi.pdf), via search summary
- Unreal's convolution bloom uses a kernel image representing the "response of the camera lens to a single point of light", applied by FFT. — via search summary (Unreal docs not fetched)

### Inferences
- (Inference) Use a two-part kernel per point: a tight Gaussian core plus a power-law halo of roughly 1/(r+ε)^2 to 1/(r+ε)^3 at low amplitude. This is cheap in the point shader and avoids relying on UnrealBloom's mip chain for everything. Keep UnrealBloom only for the brightest HDR cores, which the current threshold of 1.15 does. The exponents echo the Spencer PSF form, but I could not verify the paper's exact coefficients in this pass, so they are not stated as numbers here.
- (Inference) The current low radius of 0.25 and strength of 0.32 favor restraint. The kitsch risk is a mid-radius haze that lifts the whole night hemisphere into an orange fog. The point-spread approach puts energy into the very near core and a very faint wide skirt, with little in between.
- (Inference) Diffraction spikes are a camera or telescope artifact; Spencer's eye model is about the eye's scatter. Skip spikes, or reserve them for a single hero source such as the currently playing station. Also skip chromatic aberration: both read as "lens effect" kitsch next to NASA and Nelson references, which use neither.
- (Inference) Grain: 5% CSS opacity is in a reasonable range. Grain should be finer than the point size, so a station is never confused with a grain speck, and should ideally be luminance-only so it does not tint the inky blacks.

### Gaps
- The exact Spencer PSF coefficients and the photopic/mesopic/scotopic weights could not be confirmed (PDF timeout).
- No sourced guidance on film grain size or opacity was retrieved.
- No three.js or pmndrs bloom docs were fetched in this pass.

---

## 8. Warm vs cool pairing: color temperatures and an elegant day/night split

### Takeaway
The strongest sourced precedent is NASA/NRL's yellow-lights-on-blue-surround composite, alongside the cinematic warm-practical / cool-moonlight convention. Physically, city light is moving from sodium amber to whiter LED. OKLab/OKLCH is the right space to interpolate across the split.

### Cited Findings
- NASA's Black Marble Blue/Yellow Composite shows city lights in shades of yellow and clouds in shades of blue; the scheme was originally designed by the Naval Research Lab. — [NASA Earthdata](https://www.earthdata.nasa.gov/es/news/feature-articles/new-black-marble-nighttime-blue-yellow-composite-product-makes-detecting)
- High-pressure sodium was "popular until 2014 on street lighting"; LED and metal halide have different spectral responses. — [NASA Black Marble intro (2020)](https://disasters.nasa.gov/sites/default/files/2020-12/BlackMarble_2020.pdf)
- Night city lighting spans many color temperatures (sodium, mercury vapor, fluorescent, tungsten), which appear as yellow, green, blue and orange casts. — [O'Reilly, Creative Night Digital Photography, ch. 2 "Colors of the night"](https://www.oreilly.com/library/view/creative-night-digital/9780470527092/ch02.html), via search snippet
- In cinematic convention, moonlight is made with 5600K HMI plus CTB or with LEDs at 4000–6500K, against 3200K tungsten practicals. — [Filmmakers Academy](https://www.filmmakersacademy.com/blog-cinematic-moonlight-guide/); [PremiumBeat](https://www.premiumbeat.com/blog/lighting-day-for-night-interiors/)
- Nelson: keep thematic ramps on one temperature side, either warm or cool, never a rainbow. — [Nelson, Firefly Cartography](https://adventuresinmapping.com/2016/10/17/firefly-cartography/)

### Inferences
- (Inference) strayhum's amber (#ffb46b) versus silver (rgb 0.74, 0.80, 0.90) is a classic complementary split. To make it elegant rather than two-tone, give the pair a shared lightness and chroma logic in OKLCH. Daylight stations should have lower chroma than night stations: in daylight, a light source looks dim and colorless, while at night it is the most saturated thing in view. Light the dusk band with a short, hue-only transition across the terminator so no grey midpoint appears.
- (Inference) An alternative more faithful to 2026 reality: a whiter, about 3000–4000K LED-like core with an amber halo. The core reads as present-day city light and the halo as "sodium-memory" warmth.
- (Inference) Keep one warm hue family for all night stations, with brightness rather than hue encoding variation, per Nelson and Simmon. Avoid a multi-hue genre palette, or keep genre to a subtle hue offset within the amber band.

### Gaps
- No sourced Kelvin values for the colors used in NASA's public Black Marble renderings. The 2000K sodium and 4000K LED figures in the brief are commonly cited but were not verified here.
