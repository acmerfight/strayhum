# Verified direct streams, 2026-12-05

Ten HTTPS streams passed two separately opened audio samples and a Chromium playback check. They add the first catalog entries for Curaçao, French Guiana, Georgia and Kosovo. The catalog grew from 15,177 to 15,187 stations.

| Station | Place | Music windows, sample 1 | Music windows, sample 2 | Browser start (s) |
| --- | --- | ---: | ---: | ---: |
| Slam 101.1 FM | Haggatt Hall, BB | 10/10 | 9/10 | 2.0 |
| Y103.3 FM | Haggatt Hall, BB | 10/10 | 8/10 | 1.3 |
| 915 Curaçao | Willemstad, CW | 8/12 | 11/12 | 2.8 |
| Paradise FM Curaçao | Willemstad, CW | 12/12 | 10/12 | 2.5 |
| Radio Navtarang | Suva, FJ | 12/12 | 8/12 | 2.0 |
| Mutant Radio | Tbilisi, GE | 11/12 | 9/12 | 2.0 |
| Chérie FM Guyane | Cayenne, GF | 12/12 | 11/12 | 3.5 |
| Nostalgie Guyane | Cayenne, GF | 12/12 | 12/12 | 5.3 |
| Tiare FM | Papeete, PF | 12/12 | 12/12 | 5.5 |
| Radio Helix 104.4 FM | Prizren, XK | 10/10 | 10/10 | 3.0 |

## Selection and playback evidence

The Radio Browser download contained 67,064 distinct station IDs. The catalog builder supplied its existing music and placement rules. Excluding catalog IDs, station-name matches within a country, and matching stream variants left 2,080 HTTP listings with music evidence. These are directory candidates: duplicates under different names, stale URLs and stations with an HTTPS alternative can still be present. This count and the earlier 3,774 estimate (which included untagged stations) use different criteria.

The trial prioritized countries and territories with at most three existing entries. It examined 18 initial listings there, plus 12 address or station leads found in broadcaster players and the directory, including stations whose studio location could be confirmed independently. Reviewed location and stream corrections are in [station_facts.json](../scripts/station_facts.json).

Each admitted URL was opened twice over HTTPS on December 5, from 11:13 to 11:16 UTC. Each sample yielded 10.5–12 seconds of decoded mono PCM at 16 kHz. In each sample at least 60% of complete 15,600-sample windows had both an RMS level of at least −45 dBFS and a YAMNet Music score of at least 0.60. The table gives passing windows over all complete windows. Chromium also had to advance the playback clock beyond five seconds from an HTTPS page. All ten were also selected by name through the built application’s Index and remained the named playing station five seconds later. These measurements describe the sampled moments; live schedules include announcements and breaks. [Google YAMNet model](https://www.tensorflow.org/hub/tutorials/yamnet)

## Candidates held back

- Kigali’s 90.7 Magic FM delivered audible music in both HTTP samples. TLS on its listed port failed. It is a candidate for a separate relay trial.
- Radio 94 Korsou, 98.1 The One and the two Georgian IP-address streams yielded music over HTTP. Their listed IP addresses are unsuitable for direct Worker fetch. The sample found other direct HTTPS stations for Curaçao and Georgia.
- Métis FM and Bula FM played in Chromium. Their second sample fell below the music threshold. JUKEBOX 94.3 passed both audio checks; its city was left unconfirmed for this batch.
- Radio 1 Tahiti and FM96 already have entries under alternate names. The old Y103.3 URL identified itself as Slam 101.1 FM; the admitted Y103.3 address comes from its own [player](https://www.y103fm.com/).
