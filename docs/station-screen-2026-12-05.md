# Direct HTTPS music station review, December 5, 2026

This review added 99 stations in 35 countries and territories, bringing the catalog from 15,187 to 15,286. All additions link directly to HTTPS audio.

## Candidate outcomes

The input was the 2,080 directory IDs identified in the [earlier audit](station-audit-2026-12-05.md). Candidates were ordered by the number of existing stations in their country or territory. The review tried directory alternatives and same-host HTTPS mounts, then used broadcaster player links for follow-up in low-coverage areas. A failed check describes these addresses from the test location on this date.

| Outcome | Candidates |
| --- | ---: |
| No verified audible HTTPS stream | 1,555 |
| Catalog limit, duplicate or unresolved placement | 194 |
| Format or identity held for review | 135 |
| Published | 97 |
| Already listed | 85 |
| Unstable address | 12 |
| Player verification incomplete | 2 |
| **Total** | **2,080** |

Two additional leads from the earlier audit, Métis FM and Bula FM, were reviewed separately. [Métis FM publishes its track history](https://www.metis.fm/). [FBC describes Bula FM’s music-based format in its annual report](https://www.parliament.gov.fj/wp-content/uploads/2025/08/FBC-ANNUAL-REPORT-2023.pdf).

## Playback and format

Each published address supplied at least six seconds of decoded audio with at least three 0.975-second windows at or above −45 dBFS. Chromium opened the station from an HTTPS page at the site origin, and the project’s own player advanced by at least five seconds on a separate connection. Each retained station was also selected by name in the built application or on the production site and remained the playing station five seconds later. Papoz56 was withdrawn after the live site repeatedly switched to another channel during startup. HLS channels were tested through to their audio segments. These are point-in-time playback checks.

Format was assessed at the station level from a broadcaster’s description or schedule, a genre-specific channel and its metadata, or the station identity, streaming headers and directory genre together. Individual songs were not classified for admission. For example, the SRF 4 News stream decoded successfully and was excluded. Reviewed addresses and sources are in [station_facts.json](../scripts/station_facts.json).

## Coverage gains

| Country or territory (ISO) | Before | Added | After |
| --- | ---: | ---: | ---: |
| GF | 2 | 1 | 3 |
| FJ | 3 | 1 | 4 |
| RW | 3 | 1 | 4 |
| LC | 4 | 1 | 5 |
| TW | 7 | 1 | 8 |
| IS | 8 | 2 | 10 |
| SV | 9 | 6 | 15 |
| SI | 16 | 2 | 18 |
| CZ | 39 | 2 | 41 |
| RS | 41 | 2 | 43 |
| IN | 47 | 1 | 48 |
| LV | 59 | 1 | 60 |
| IE | 60 | 1 | 61 |
| PH | 62 | 1 | 63 |
| UA | 74 | 2 | 76 |
| BG | 76 | 2 | 78 |
| PT | 87 | 4 | 91 |
| CL | 118 | 1 | 119 |
| BE | 153 | 4 | 157 |
| PL | 162 | 4 | 166 |
| CH | 181 | 1 | 182 |
| AR | 184 | 1 | 185 |
| RU | 252 | 2 | 254 |
| AU | 282 | 2 | 284 |
| ES | 301 | 4 | 305 |
| NL | 313 | 2 | 315 |
| IT | 362 | 5 | 367 |
| GB | 387 | 1 | 388 |
| FR | 492 | 2 | 494 |
| GR | 523 | 1 | 524 |
| CA | 550 | 24 | 574 |
| BR | 725 | 1 | 726 |
| MX | 1,038 | 1 | 1,039 |
| DE | 2,095 | 5 | 2,100 |
| US | 3,181 | 7 | 3,188 |
