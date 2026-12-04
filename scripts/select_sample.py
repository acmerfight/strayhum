"""Split stations into a tag-based music candidate pool and a talk control pool,
then draw a random sample from each.

Usage: python select_sample.py STATIONS_JSON OUT_JSON [N_MUSIC] [N_TALK] [SEED]
"""

import json
import random
import re
import sys
from collections import Counter

# A tag in this set marks a station as music-oriented.
MUSIC_TAGS = {
    "music", "música", "musica", "musique", "musik", "pop", "rock", "jazz", "classical",
    "electronic", "dance", "hits", "oldies", "80s", "90s", "70s", "60s", "00s", "top 40",
    "country", "classic rock", "pop music", "house", "techno", "trance", "chillout",
    "lounge", "ambient", "blues", "soul", "funk", "rnb", "r&b", "hip-hop", "hip hop", "rap",
    "reggae", "metal", "alternative", "indie", "folk", "latin", "salsa", "cumbia",
    "bachata", "reggaeton", "edm", "disco", "electro", "deep house", "chill", "lofi",
    "lo-fi", "world music", "instrumental", "piano", "soundtrack", "k-pop", "j-pop",
    "schlager", "chanson", "mpb", "sertanejo", "bollywood", "afrobeats", "punk",
    "hard rock", "smooth jazz", "easy listening", "adult contemporary", "classic hits",
    "variety", "musica latina", "música latina", "pop rock", "rock & roll",
}

# A tag matching any of these marks a station as (at least partly) non-music.
TALK_PATTERNS = [
    r"\bnews\b", r"\btalk\b", r"\bsports?\b", r"\bnoticias\b", r"\bnotícias\b",
    r"\bnachrichten\b", r"\bactualit", r"\binformation\b", r"\binformación\b",
    r"\binformação\b", r"\bpolitic", r"\bdeportes\b", r"\besportes?\b", r"\bfootball\b",
    r"\bsoccer\b", r"\bpublic radio\b", r"\bnpr\b", r"\bbbc\b", r"\bcomedy\b",
    r"\bpodcast", r"\bentretenimiento\b", r"\breligio", r"\bchristian\b", r"\bcatholic",
    r"\bchurch\b", r"\bbible\b", r"\bsermon", r"\bpreach", r"\bislam", r"\bquran\b",
    r"\bkoran\b", r"\bevangel", r"\bgospel\b", r"\bculture\b", r"\bcultura\b",
    r"\beducation", r"\bweather\b", r"\btraffic\b", r"\bscanner\b", r"\bpolice\b",
    r"\bair traffic\b", r"\bcommunity radio\b", r"\buniversity\b", r"\bcollege\b",
    r"\bfm\s*talk\b", r"\bspoken\b", r"\baudiobook", r"\bkids\b", r"\bchildren\b",
]
TALK_RE = re.compile("|".join(TALK_PATTERNS))
STRICT_TALK = re.compile(r"\bnews\b|\btalk\b|\bnoticias\b|\bnachrichten\b|\bsports?\b")
PLAYABLE_CODECS = {"MP3", "AAC", "AAC+", "OGG"}


def tags_of(s):
    return [t.strip().lower() for t in s["tags"].split(",") if t.strip()]


def classify(s):
    tags = tags_of(s)
    if not tags:
        return "untagged"
    talk = any(TALK_RE.search(t) for t in tags)
    music = any(t in MUSIC_TAGS for t in tags)
    if music and not talk:
        return "music"
    if talk and not music and any(STRICT_TALK.search(t) for t in tags):
        return "talk"
    if music and talk:
        return "mixed"
    return "other"


def main(src, out, n_music=120, n_talk=30, seed=7):
    stations = json.load(open(src))
    groups = {}
    for s in stations:
        groups.setdefault(classify(s), []).append(s)
    print("tag buckets:", {k: len(v) for k, v in sorted(groups.items())}, file=sys.stderr)

    def playable(s):
        return s["codec"] in PLAYABLE_CODECS and s["url_resolved"].startswith("http")

    rng = random.Random(seed)
    music_pool = [s for s in groups["music"] if playable(s)]
    talk_pool = [s for s in groups["talk"] if playable(s)]
    sample = [dict(s, group="music") for s in rng.sample(music_pool, n_music)]
    sample += [dict(s, group="talk") for s in rng.sample(talk_pool, n_talk)]
    print(f"playable pools: music {len(music_pool)}, talk {len(talk_pool)}", file=sys.stderr)
    print("sample countries:", Counter(s["countrycode"] for s in sample).most_common(12), file=sys.stderr)
    keep = ["stationuuid", "name", "url_resolved", "tags", "countrycode", "codec",
            "bitrate", "hls", "clickcount", "group"]
    json.dump([{k: s[k] for k in keep} for s in sample], open(out, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0], a[1], *(int(x) for x in a[2:]))
