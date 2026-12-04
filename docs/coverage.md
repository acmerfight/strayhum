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

| | Radio Garden channels / places | Before | Now |
|---|---|---|---|
| World | 38,708 / 12,948 | 3,077 / 2,340 | 11,097 / 5,202 |
| United States | 5,938 | 868 | 2,219 |
| Brazil | 3,970 | 149 | 615 |
| Germany | 1,755 | 421 | 1,503 |
| France | 1,873 | 133 | 359 |
| Mexico | 1,268 | 85 | 908 |
| China | 312 | 2 | 200 |
| India | 324 | 10 | 36 |
| Nigeria | 457 | 2 | 18 |

## Still missing

| Music stations | Count | What it would take |
|---|---|---|
| HTTP-only streams | 9,071 (3,905 placeable) | An HTTPS relay: a backend, with bandwidth cost |
| HTTPS but no place in their data | 5,844 | Better place sources than Radio Browser's fields |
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
