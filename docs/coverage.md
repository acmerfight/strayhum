# Station coverage (2026-12-04)

Why the record looked thin next to Radio Garden, what changed, and what is
still missing.

## Rule

A station is on the record when it is a **music station**, judged by what it
is, never by what it happens to be playing at the moment (music stations talk
too). Evidence, any one of: a music or genre tag in Radio Browser (also beside
news tags), a music word in its name, or a music genre/name/description
declared by its own stream server (`icy-genre`, `icy-name`,
`icy-description`). No song-title check and no listening test of a single
clip decides inclusion.

## Where the stations were lost

Among 44,116 Radio Browser stations that are alive, HTTPS and directly
playable in a browser:

- only 23% carried a tag the old filter recognised as music; most of the rest
  carried only place tags ("usa", "germany") or none;
- only 47% had coordinates (China: 4%).

Together that left 3,077 stations. Stations without coordinates are now placed
from the city or region they state, or the one in their name (`places.py`,
GeoNames; Chinese and Japanese names, Wade-Giles province spellings and local
region names included). A station placed by region shows the region and no
coordinates. Crowd-sourced coordinates that sit on no real city (often a
country or state centre) give way to a city the station's name claims.

## Compared with Radio Garden

Radio Garden counts include news and talk; strayhum is music only, so channel
counts are not meant to match. Places (lights on the record) are the fairer
comparison. Radio Garden's public place list was used for this comparison
only, not as a data source.

| | Radio Garden channels / places | First | Playback-checked | Now |
|---|---|---|---|---|
| World | 38,708 / 12,948 | 3,077 / 2,340 | 10,949 / 5,125 | 15,196 / 6,166 |
| United States | 5,938 | 868 | 2,198 | 3,181 |
| Brazil | 3,970 | 149 | 602 | 723 |
| Germany | 1,755 | 421 | 1,498 | 2,117 |
| France | 1,873 | 133 | 357 | 491 |
| Mexico | 1,268 | 85 | 903 | 1,046 |
| China | 312 | 2 | 197 | 360 |
| India | 324 | 10 | 36 | 45 |
| Nigeria | 457 | 2 | 18 | 20 |

"Now" is after the rules round below.

## Rules round (2026-12-04)

Checking the main branch's 19 hand-picked stations against the record showed
music stations lost to the rules, not to the stations:

- **Genre words in tags.** Tags such as "greek pop", "pop-rock", "chr" or
  "hot adult contemporary" were not read as music; a tag that names a genre
  in words now counts.
- **One station, several directory entries.** NTS's HTTPS entry had no tags
  and no city, while its HTTP entry said London and "dj sets"; FIP's entry with
  coordinates is HLS and its playable one has none. Tags, places, names and
  server declarations are now pooled over entries of one stream (scheme,
  bitrate, format and tracking parameters aside), tags also over same-name
  entries in one country. The same key removes bitrate and format copies of
  one station from the record.
- **Hosting platforms are not broadcasters.** At one place each stream host
  kept three stations, so 1,739 unrelated stations on StreamTheWorld, Zeno,
  radio.co and the like were dropped as "channels". A broadcaster is now host
  and brand together.
- **Addresses a page cannot play.** Of 8,592 placeable stations listed only as
  plain HTTP or FLV, 4,812 deliver audio at another address
  (`probe_alternates.py`): 4,129 over HTTPS on the same server and 683 through
  StreamTheWorld's player redirect. The rest refused TLS or timed out twice
  (12 s, then 20 s).

All stations brought in were then probed like the rest (`probe_play.py`, three
tries); every station on the record has played at least once. In headless
Chromium, 150 random newcomers all played (HTTPS addresses, StreamTheWorld
redirects and rule changes alike). Played interleaved with 60 earlier stations,
50 of 60 HTTPS newcomers and 43 of 60 earlier stations started within 8 s on
this server's network: no slower than before.

Pooling also sends a few stations the other way: 12 stations that were in
only on a server's genre header ("Pop", often a server default) are out
because another entry of the same stream is tagged news or talk. The record
has 165 fewer points, mostly where a copy of a station sat apart from the
station itself.

All 19 picks are on the record. Three needed facts the directory lacks,
supplied by hand in `scripts/station_facts.json` with their sources: Mazaj FM
(no tags or place in any entry), Hot 102.7's main channel (no tags, only the
province) and RNZ Concert (its working HTTPS address is not in Radio Browser).

## Every station plays (checked 2026-12-04)

Radio Browser's own health check is up to a week old, so every station on the
record was also opened the way a desktop browser opens it (`probe_play.py`).
A station stays when one attempt receives real audio. Failures were tried
twice more, minutes apart, with 20 s and then 30 s to answer, so a slow or
briefly down server is not dropped.

- First pass (12 s): 10,692 of 11,097 played.
- 135 listed addresses were web pages, not streams: SHOUTcast servers show a
  status page at their root to anything calling itself a browser, so desktop
  browsers could not play them (iOS could). Their stream address (`/;`, or
  laut.fm's stream host) is used instead.
- 150 never played in three tries and are off the record: 36 gone (404), 36
  refused (401/403), 23 sent no audio in 30 s, 20 server errors, 19
  unreachable, 16 web pages with no stream behind them.

In a real browser (headless Chromium, 10 s to start), 195 of 200 random
stations from the checked record played, and all 135 repaired addresses did.
Of the five: three were slow to start, and two AAC streams were refused by
that Chromium build while other AAC streams played; they were kept, since
other browsers may play them.

## Still missing

| Music stations | Count | What it would take |
|---|---|---|
| HTTP-only streams with no HTTPS on their server | 3,774 placeable (music or untagged) | An HTTPS relay: a backend, with bandwidth cost |
| HTTPS but no place in their data | 5,844 (before pooling entries) | Better place sources than Radio Browser's fields |
| HLS or other formats | 987 | A front-end HLS player, where the stream allows CORS |

Some countries are thin in Radio Browser itself (Nigeria: 104 stations in
total), so they need another directory to catch up.

## Making many lights readable

Each light's brightness falls a little faster than the square root (power
0.6) of how many others overlap it on screen (recomputed when the record's size changes), so a city of
stations reads brighter than a town without burning into one blob. Crowded
lights are also drawn as finer grains, with smaller halos, and only lone night
lights burn hot enough to bloom, so Europe and the US East Coast stay
stardust: the grooves and the land still show through them. Daylight lights
are dimmed a little less by crowding than night lights, so the day side of
the record does not look empty.
