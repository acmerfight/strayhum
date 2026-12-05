# Verified music streams for uncovered and low-coverage regions, December 5, 2026

This pass added 10 stations across 10 countries and territories. Of these, 5 territories gained their first entry. The live catalog initially contained 15,332 stations; the new catalog contains 15,342.

| Country or territory | Before | After | Added stations |
| --- | ---: | ---: | --- |
| Cook Islands | 0 | 1 | Life FM Cook Islands |
| Saint Martin (French part) | 0 | 1 | Youth Radio 92.5 FM |
| Solomon Islands | 0 | 1 | Laef FM Solomon Islands |
| Syria | 0 | 1 | Version FM 94.4 |
| Turkmenistan | 0 | 1 | Owaz |
| Guernsey | 1 | 2 | Island FM Guernsey |
| Guinea | 1 | 2 | LGF Pop |
| Palestine | 1 | 2 | Sawt El Ghad – Tarab |
| Sint Maarten (Dutch part) | 1 | 2 | Island 92 |
| Armenia | 2 | 3 | Radio Marshall 103.5 |

## Admission checks

Broadcaster descriptions, schedules and playlists were used to identify music-led stations. Each stream had to deliver decodable audio over HTTPS, including all redirects, with at least three 0.975-second windows at or above −45 dBFS RMS.

Before publishing, a private Chromium session loaded the production site with the candidate catalog substituted in that session. Searching the Index and selecting a station had to request the listed stream and advance the selected audio element by 60 seconds. A stopped player, station change, media error, or more than 3.5 seconds without progress failed the check. After deployment the same check is repeated against the public catalog. [Format and location sources](../scripts/station_facts.json)

| Station | UTC audio sample | Decoded audio (s) | Loudest window (dBFS RMS) | Pre-publication playback (s) |
| --- | --- | ---: | ---: | ---: |
| Island 92 | 2026-12-05 14:01:22 | 12.0 | -14.2 | 60.2 |
| Island FM Guernsey | 2026-12-05 13:57:02 | 10.5 | -5.3 | 60.3 |
| LGF Pop | 2026-12-05 13:57:52 | 12.0 | -6.4 | 60.1 |
| Laef FM Solomon Islands | 2026-12-05 13:51:11 | 12.0 | -9.7 | 60.5 |
| Life FM Cook Islands | 2026-12-05 13:51:11 | 12.0 | -6.6 | 60.1 |
| Owaz | 2026-12-05 13:59:09 | 12.0 | -14.7 | 60.2 |
| Radio Marshall 103.5 | 2026-12-05 13:51:25 | 12.0 | -4.7 | 60.1 |
| Sawt El Ghad – Tarab | 2026-12-05 13:51:28 | 12.0 | -15.5 | 60.4 |
| Version FM 94.4 | 2026-12-05 13:57:52 | 12.0 | -22.7 | 60.5 |
| Youth Radio 92.5 FM | 2026-12-05 13:57:01 | 12.0 | -5.9 | 60.3 |
