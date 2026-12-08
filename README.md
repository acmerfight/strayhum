# strayhum

Live music radio from everywhere, pressed onto one record.

The Earth is drawn as a record seen from above the North Pole, in light rather
than as an object. Every point of light is a live music station, and each one
leaves a faint trail along its own groove, like star trails around the pole.
Land is a moonlit tone; stations where it is night now glow warm, those in
daylight stay cool. Drop the needle and the record turns, like a platter on its
motor and never faster than 33⅓ rpm, until a station sits under a thread of
light; the groove you are in lights up all the way round. Follow the groove to
travel west along the same latitude. Once the needle is down, the record turns
at the speed of the Earth: one revolution per sidereal day.

## How playback behaves

The record sits in the middle of the room. Its label (where the music is,
the station) is in the lower left corner beside it. While it plays, the upper
right holds only what a listener reaches for, in one row clear of the needle:
pause, back, Westward (follow the groove), Anywhere (a place at random), volume. Everything else (finding a place,
what you kept, how you like to listen) is in the Index, one word in the
corner that opens a drawer and takes no room when closed. Touch the record
to play the nearest light. Touch the resting needle to use the same opening
list as the “Drop the needle” button.

Design choices here follow `reports/strayhum 大师级体验优化调研.md`.

- The page does not wait for the catalog: the opening stations are bundled
  with it (`virtual:opening`, built from `scripts/picks.json`), so the needle
  can drop as soon as the catalog's headers say which region you are in, and a
  tap before that is kept and played, not lost. The catalog is set up after
  the turn under way has landed, so it never stalls the ritual.
- The stream connects while the record turns. When the needle lands, surface
  noise runs until music actually plays, and only then is the place named. A
  station that gives no music is never named: the needle lifts (or slides on
  along the groove) and the record moves to the next place. After six misses
  in a row it stops and says so.
- While playing, a watchdog treats a frozen playback clock (10 s) or, for
  streams that allow analysis, measured silence below about -60 dBFS (18 s) as
  lost. It reconnects to the same station once. If that fails or the stream
  drops again, it draws uniformly from the first available group: openers,
  other editorial picks, then other stations. The record stops after six
  consecutive replacement starts fail. With Drift west on, it continues
  west after the reconnect instead.
- Streams that allow cross-origin reads are levelled (a slow gain within
  ±6 dB toward a common loudness, then a gentle compressor). The needle sound
  is quieter than the music, skipped when sliding along a groove, and can be
  turned off.
- On iOS, streams play straight from the media element (no Web Audio graph),
  so the lock screen keeps playing; volume is the hardware's. WebKit lets a
  media element play only after a tap has played it, so every station uses
  the one element the first tap unlocked; otherwise each station the record
  moves on to by itself (after a miss, a lost stream or a drift) is refused.
- In either region, when the record chooses for you, it leans on the hand-picked stations
  (`scripts/picks.json`: a sound of their place, a steady stream, someone
  choosing the music). The intro’s “Drop the needle” button draws uniformly
  from the stations listed in `openers`. Night only narrows that list to
  stations where it is night. If the stream fails to start, the next attempt
  draws from the remaining eligible openers. Touching the resting needle
  uses the same opening list. Anywhere draws from three disjoint groups in the
  current region: 50% openers, 40% other editorial picks, 10% other stations.
  Each eligible station in the selected group has an equal chance. Empty
  groups give up their share in proportion to the remaining weights.
  Opening, Anywhere and default recovery draws exclude the last 50 station selections in this
  tab, including the first drop, failed starts and individual retries. The
  window survives a refresh. Resuming or reconnecting adds no new selection.
  Westward and automatic drift look for an unheard regional pick up to 150° west.
  They choose the nearest one in the narrowest available ring, then fall back
  to the full directory’s usual westward search when no such pick is in range.
  Among equally good search matches, picks come first. A touch on the record
  or a hand turning it is never steered, and nothing on screen marks a pick.
- A few picks broadcast only HLS; iOS plays them itself, other browsers
  through hls.js, loaded only when one is chosen.
- Media Session: lock screen and headphone controls show the station and place;
  next and previous move along the groove and back.
- Back (← or the button) returns to the last place that played. Keeping a place
  stops "Drift west" from carrying you away from it.
- While music plays the needle stays at one hour of the day and the Earth
  turns places under it from the west. "Drift west" moves on when the next
  place along the groove has been carried to the needle (after four minutes
  at least, half an hour at most), so drifting from a place at dusk follows
  the dusk.
- A hand on the playing record lifts the needle and turns the record; letting
  go lowers the needle on whatever is under it.
- The Index (`/` opens it at the search field) has two parts. Find searches
  city, country and station and is the keyboard route onto the record; while
  you type, the drawer is all results. A broadcaster's channels at one place
  are one row. Below it are the
  places you kept (copy as a link, export, import; the Index shows a faint
  count), then Listening: Night only, Drift west, Needle sound and Hold still.
- Hold still stops the turning and twinkling (on by default with reduced
  motion). With it or reduced motion, dropping the needle never spins the
  record: it dims, is set to the station, and comes back.
- Each station's ember fills a fraction `1 − exp(−seconds / 360)` of its
  groove arc. Five minutes reveals 57% and half an hour reveals 99%.
  The player counts advancing media time after the needle lands. Pauses,
  stalls, seeks and muting earn no time. Web Audio also checks signal level.
  On iOS and streams that disallow audio analysis, an unmuted, advancing
  media element is the closest signal the browser exposes.
  The ember stays warm at the station. Leaving freezes its length and the
  glow cools toward a faint trace with a four-minute time constant. Returning
  resumes the same arc. A fresh page starts with a clean record.
- Lights are rendered in HDR: only lone night lights and the one under the needle
  burn above 1.0, a bloom picks those out, and a final pass rolls highlights off
  toward white and dithers the dark. When frames run slow the pixel ratio drops,
  then the bloom. Drawing stops in hidden tabs and halves while just playing.
  Add `?hq` to pin full quality.
- After 12 s without input while music plays, desktop pages go quiet: the words
  fade and one faint line under the record names the place and its hour,
  until the pointer really moves.
- Streams that cannot be analysed give the needle a steady light, never a
  pretend pulse.

## Station postcards

<p>
  <a href="docs/shots/postcard-fip.png"><img src="docs/shots/postcard-fip.png" width="49%" alt="Fip, Paris. The needle rests on a northern, inner groove."></a>
  <a href="docs/shots/postcard-la-2x4.png"><img src="docs/shots/postcard-la-2x4.png" width="49%" alt="La 2x4, Buenos Aires. The southern latitude lights an outer groove."></a>
</p>

After a station starts, the address bar carries its shareable path, `/s/<id>`.
The Worker returns the station’s title, editorial note and Open Graph image in
the initial HTML. Visitors press the needle to listen. Existing `#s=<id>` links
still play, and a regional replacement is named when it actually starts.

The homepage and station prints are both 1600 × 840 RGB PNGs. The build renders
the static homepage print, prepares the polar map and typesets station captions into
256 sheets. At `/og/<id>.png` the Worker rotates the map to the station’s longitude,
lights its latitude and needle tip, and adds its caption. Content-versioned station
images are cached for a year.

## Mainland listening

新增电台、调整精选或首播、配置大陆音源及验收步骤，统一见[电台收录、推荐与大陆播放策略](docs/station-policy.md)。

Cloudflare includes the listening region in the homepage and station share HTML, so
the opening stations and lights can start before the catalog responds. Static previews
and older pages fall back to the catalog's `X-Strayhum-Region` header. A mainland exit gets the regional
selection. Use `/?region=cn` or `/?region=global` to override it, including
when a proxy routes the website and the streams differently.

### Directory and editorial membership

中国大陆的每一份名单，都是对应全球名单中通过北京直连测试的电台子集。这条规则覆盖完整目录、精选和首播，按大陆用户实际播放的完整 URL 核验，包括电台直连和获准的本站转发。

The global catalog is the source of every station. For each mainland list,
start from the **corresponding global list**, apply reviewed mainland removals,
and keep stations whose selected URL meets the Beijing playback threshold.

| List | Global source | Minimum Beijing evidence | Global / mainland (2026-12-07) |
| --- | --- | --- | --- |
| Entire directory | All rows of `web/public/stations.json` | Rank ≥1 (audible sample or verified browser playback) | 15,200 / 12,708 |
| Editorial picks | Global catalog's pick IDs | Rank ≥3 (a clean minute in at least one trial) | 67 / 60 |
| Opening stations | Global opening IDs in `scripts/picks.json` among the editorial picks | Rank ≥3 | 30 / 28 |

The mainland defaults to the global stream. An approved alternate needs two
clean Beijing trials and a recorded unsuccessful minute on the exact global
URL. If the global URL has already passed twice, switching requires its two
latest trials to fail and two later clean alternate trials. Global mode and
overseas previews keep the global URL. See the [station policy](docs/station-policy.md)
for the selection rules and the steps to add or change a station.

The Worker serves only the fixed relay routes in `worker/relay-sources.js`
to a Cloudflare mainland exit. FIP retains its original relay path.
New paths include an upstream URL fingerprint. A changed upstream needs a
new path and fresh playback measurements. The [December editorial audit](reports/mainland-editorial-relays-2026-12-06.md)
records direct and relayed outcomes, including failed attempts.

Membership follows IDs and the exact tested stream URL. The counts are a dated
snapshot. A new or changed stream needs evidence for its current URL. Removing
a global station drops it from every mainland list. Removing it from global
openers or picks also removes the corresponding mainland membership.

The build combines two independent Beijing evidence sets by exact stream URL.
`scripts/cn-playback.tsv` records positive short checks (1 for decoded sound,
2 for verified browser playback). Keep each positive observation, even if a
later browser or minute check fails. Append repeat minute measurements to
`scripts/cn-minute-trials.jsonl` with their UTC test time and exact URL.
Historical observations remain available. Reviewed mainland removals in
`scripts/cn-exclusions.json` override those observations for a specific station
ID and global URL. See the [December 7 editorial audit](reports/station-playback-2026-12-07.md) and the [8,192-station noneditorial sample](reports/noneditorial-playback-2026-12-07.md).

In a minute trial, `media`, `start` and `gap` are seconds. Two audible samples
qualify the URL for the directory even if playback stops early. Eight seconds
of advancing playback earn rank 2, with an audible signal when measurable.
`loud: null` on advancing native playback means the browser could not read the
waveform. `finished` records that both real and media time reached 60 seconds
on the same uninterrupted connection. Rank 3 requires a finished trial with
a longest observed stall below one second and sound when measurable. Two
distinct clean trials earn rank 4, or rank 5/6 when two starts take at most
10/8 seconds respectively. Only the rank 3 threshold determines membership
in either editorial list.

On 2026-12-06 the old snapshot was rebuilt from the short checks and retained
minute trials. It had omitted audible samples after browser failures and reset
short successes to zero after unsuccessful minute trials. The Beijing Telecom
recheck of CNR MusicRadio recorded 60.12 and 60.10 seconds of playback, with
253/253 and 264/264 audible observations. Its rows use the same URL join and
thresholds as every other station.

`web/src/region.js` filters the rows first, then assigns indices for the map,
Find, saved places, imports, shared links and every playback action. Missing
or malformed evidence produces an empty mainland directory. Stored favorites
outside the active directory remain saved for when they are available again.
Both modes use the same player, uniform opening draw and retry logic. All
fallbacks draw from the active directory.

The build also emits a hashed `lights.json`: every row's position and the
mainland evidence, about 44 KB on the wire against about 720 KB for the
directory. The HTML announces it with a low-priority preload, so the browser
fetches it alongside the script rather than after it, behind the styles,
script and fonts of the first paint. The record draws these lights once they
and the region are known. `listeningLights` keeps the same rows in the
same order as `listeningCatalog`, so light i is station i. A light touched
before the directory arrives turns the record at once and connects when the
directory lands. The directory then takes over the drawn lights without
rebuilding them; `web/test/lights-smoke.js` checks this path in both regions,
and that lights arriving after the directory are not drawn again. The lights'
buffers are worked out in a worker (`web/src/light-buffers.js`), so building
some 15,000 points and their trails never holds up the page's text or touches;
the record switches to new stations only once their buffers are back.
The Worker serves a precompressed Brotli copy of the directory when the client
accepts it. The record uses a hashed, lossless 2048 × 1024 land mask served
directly as a static asset. To regenerate it after updating the atlas or the
projection, run `node tools/build-land-mask.js` from `web/` with Google
Chrome, ImageMagick and `cwebp` installed. The command also regenerates the
small inline land preview. The homepage and station HTML use
`private, no-cache` so shared caches cannot reuse another visitor’s region.

`web/test/region.test.js` compares every member of all three mainland lists
against the global source and the evidence file, including URL changes and
catalog edits. `web/test/region-smoke.js` exercises both modes in Chromium,
including a global-only station in search and saved places.

On pushes to main, CI builds one release artifact. Four Chromium jobs test
that artifact in parallel: interface and rendering, global playback, mainland
playback, and outage recovery for both regions. A newer push can cancel superseded build and browser jobs. Deployment
waits for all four and holds the production lock through verification or rollback.
The live check compares the homepage and catalog with the artifact and exercises
search, opening retries, decoded test audio, pause/resume and stream loss in both
modes concurrently, each in its own browser context. History migration and the simulated outage scenarios run before publication.
Run `node test/region-smoke.js` from `web/` for both full suites, or pass
`--region cn` or `--region global` for one.

The `CN_AUTOMATIC` Worker variable can be set to `off` to keep only the explicit
regional entry point during a release.

## Layout

- `web/`: the site (Vite + three.js). `pnpm install && pnpm dev`, then open
  http://127.0.0.1:5199. `pnpm build` writes a static site to `web/dist/`.
  `pnpm test` checks the choosing and Find rules in a second, no browser.
  Where to change what, in `web/src/`:
  - `choose.js`: how the record chooses for you (first drop, Anywhere, the
    groove), with its numbers named at the top.
  - `find.js`: how Find matches and orders stations.
  - `player.js`: connecting, HLS, loudness, noticing a lost stream.
  - `record.js`: the record itself (drawing, turning, the needle, touch).
  - `geo.js`: projection, sun, night.
  - `main.js`: the page: wiring, labels, the Index, Kept, keys.
  - `style.css`, `../index.html`: layout and words on screen.
- `scripts/`: the catalog pipeline (Python, run with `uv run python -I ...`),
  hand-supplied station facts (`station_facts.json`) and the picks
  (`picks.json`, each with why it is there).
- `docs/shots/`: reference screenshots.
- `reports/` and `research_notes/`: the design research (comparable products,
  award work and data-art practice, perception and UX studies, WebGL and audio
  craft) that the current design follows.

## Catalog pipeline

```sh
uv run python -I scripts/fetch_stations.py data/stations.json
curl -sSfo data/geonames/admin1CodesASCII.txt https://download.geonames.org/export/dump/admin1CodesASCII.txt
uv run python -I scripts/probe_icy.py data/stations.json data/icy_headers.jsonl 96
# find a playable address for music stations listed as plain HTTP or FLV
# (the second run re-tries only the ones that timed out)
uv run python -I scripts/probe_alternates.py data/stations.json scripts/select_sample.py \
  data/geonames/admin1CodesASCII.txt data/icy_headers.jsonl data/playable.jsonl data/alternates.jsonl 96 12
uv run python -I scripts/probe_alternates.py data/stations.json scripts/select_sample.py \
  data/geonames/admin1CodesASCII.txt data/icy_headers.jsonl data/playable.jsonl data/alternates.jsonl 96 20
B="uv run python -I scripts/build_catalog.py data/stations.json scripts/select_sample.py \
  web/public/stations.json data/geonames/admin1CodesASCII.txt data/icy_headers.jsonl \
  data/playable.jsonl data/alternates.jsonl"
$B
# check playback; re-run failures later with longer budgets, then rebuild
uv run python -I scripts/probe_play.py web/public/stations.json data/playable.jsonl 64 12
uv run python -I scripts/probe_play.py web/public/stations.json data/playable.jsonl 64 20
uv run python -I scripts/probe_play.py web/public/stations.json data/playable.jsonl 64 30
$B
```

1. `fetch_stations.py` pages through the Radio Browser directory.
2. `probe_icy.py` opens each candidate stream just long enough to read the
   station-level headers its server declares (`icy-genre`, `icy-name`,
   `icy-description`).
3. `build_catalog.py` keeps streams that passed Radio Browser's health check
   in the last week, then keeps **music stations**: a music or genre tag (also
   beside news tags; a tag naming a genre in words, like "greek pop", counts),
   a music word in the name, or a music genre declared by the stream server.
   It judges what a station is, never what it happens to be playing: music
   stations talk too. A broadcaster often has several directory entries for
   one stream (HTTP and HTTPS, tagged and untagged, with and without a city);
   tags, places, names and server declarations are pooled over them, and tags
   over same-name entries in one country. Stations without coordinates are
   placed from their stated city or region (`places.py`, GeoNames), shown at
   that level and no finer; the rest stay off the record. Where the directory
   lacks a fact (tags, a city, a working address), `station_facts.json`
   supplies it by hand, with its source. For a reviewed location, record the
   country code, the city's `geonames_id` and its `location_source`. The build
   checks the country and takes the city, coordinates and time zone together.
   Use `region_label` if the city is only a reference point within a verified
   region. For a feed missing from Radio Browser,
   the facts also record its territory and a `direct_check` with the decoded
   codec and UTC verification time. These feeds use the same seven-day
   freshness window; renew the timestamp after checking HTTPS audio and
   playback in the site. HLS streams stay off the record
   unless a station is picked there by hand (`"hls": true`); the page plays
   them natively on iOS and through hls.js elsewhere. At one place, a
   broadcaster (stream host and brand together, since hosting platforms carry
   many unrelated stations) keeps three channels.
4. `probe_alternates.py` covers music stations whose listed address a browser
   page cannot play: plain HTTP (blocked on an HTTPS site) or FLV. It tries the
   same stream over HTTPS, and StreamTheWorld's player redirect for its
   callsigns, and records the first address that delivers audio, with the
   station headers its server sends.
5. `probe_play.py` opens every station on the record as a desktop browser
   would and waits for real audio. Addresses that turn out to be a web page
   are retried as their stream (SHOUTcast `/;`, laut.fm's stream host) and the
   working address is used. Given its results, `build_catalog.py` drops
   stations that failed three tries and never played; stations it brings in
   to fill their places are probed the same way until every station on the
   record has played once (`docs/coverage.md`).
6. `select_sample.py`, `capture.py` and `classify.py` are the first validation
   study below (tag buckets, ICY titles, an AudioSet classifier); they are not
   used to include or exclude stations.

### First validation run (2026-12-04)

| Group | Captured | ICY artist-title | Every segment music | No music at all |
| --- | --- | --- | --- | --- |
| Music tags (120 sampled) | 106 | 79 | 76 | 12 |
| Talk tags (30 sampled) | 24 | 4 | 8 | 14 |

Tags alone give about 72% stations that are music at a given moment. The
no-music music-tagged stations were ads, premium-only notices, lectures and
nature sounds. ICY titles separate the groups well. The classifier sometimes
scores sung vocals as speech, so the catalog only excludes stations where most
segments have a music probability below 0.3.

## Credits

Station directory: Radio Browser. Places and time zones: GeoNames (CC BY 4.0).
Coastlines: Natural Earth via world-atlas. Fonts: Cormorant Garamond and IBM Plex Mono
(SIL OFL). Audio comes from the broadcasters, directly or through approved mainland relays.
