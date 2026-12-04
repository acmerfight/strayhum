"""Build the web catalog of geolocated, browser-playable music stations.

Usage: python build_catalog.py STATIONS_JSON SELECT_SAMPLE_PY OUT_JSON ADMIN1_TXT [HEADERS_JSONL]

Output is compact: {"fields": [...], "rows": [[...], ...]}.
A city is named only when a populated place lies within CITY_KM of the
station's coordinates; otherwise only the country is shown.
"""

import importlib.util
import json
import math
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta

import geonamescache

sys.path.insert(0, os.path.dirname(__file__))
from places import Placer, fold as fold_text  # noqa: E402

CITY_KM = 60
PLAYABLE = {"MP3", "AAC", "AAC+", "OGG"}
GENRE_ORDER = [
    "jazz", "classical", "ambient", "lounge", "chillout", "blues", "soul", "funk", "reggae",
    "electronic", "house", "techno", "trance", "disco", "hip-hop", "rnb", "rock", "metal",
    "indie", "alternative", "folk", "country", "latin", "salsa", "cumbia", "bossa nova", "mpb",
    "k-pop", "j-pop", "bollywood", "schlager", "chanson", "oldies", "80s", "90s", "70s", "60s",
    "pop", "top 40", "hits", "dance",
]
GENRE_ALIASES = {"hip hop": "hip-hop", "r&b": "rnb", "chill": "chillout", "edm": "electronic",
                 "electro": "electronic", "deep house": "house", "lofi": "ambient",
                 "lo-fi": "ambient", "smooth jazz": "jazz", "classic rock": "rock",
                 "hard rock": "rock", "pop music": "pop", "música latina": "latin",
                 "musica latina": "latin", "easy listening": "lounge"}


def load_classifier(path):
    spec = importlib.util.spec_from_file_location("select_sample", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.classify, mod.MUSIC_TAGS


def haversine_km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(a))


def pick_genre(tags):
    tags = [GENRE_ALIASES.get(t, t) for t in tags]
    for g in GENRE_ORDER:
        if g in tags:
            return g
    return "music"


def clean_name(name):
    name = " ".join(name.split())
    if len(name) > 48:
        name = re.split(r"\s[-|–]\s|: ", name)[0].strip() or name
    return name[:60]


def host_of(url):
    return url.split("/")[2].split(":")[0]


def thin_clusters(rows, per_host=3, centroid_min=8, centroid_hosts=3):
    """Keep a few channels per broadcaster at one spot, and stop naming a city
    where many unrelated stations share one point (a state or country centroid)."""
    by_point = defaultdict(list)
    for r in rows:
        by_point[(r[4], r[5])].append(r)
    kept = []
    for group in by_point.values():
        hosts = {host_of(r[8]) for r in group}
        centroid = len(group) >= centroid_min and len(hosts) >= centroid_hosts and not group[0][11]
        seen = defaultdict(int)
        for r in group:
            h = host_of(r[8])
            seen[h] += 1
            if seen[h] > per_host:
                continue
            if centroid:
                r[2] = None
            kept.append(r[:11])
    return kept


# A station is in when it is a music station, whatever it happens to be playing
# right now: music stations talk too. Only station-level facts count, any one of:
# - a music or genre tag in the directory (also beside news or talk tags),
# - a music word in its name,
# - the genre, name or description its own stream server declares
#   (icy-genre / icy-name / icy-description), e.g. "Classic Rock".
# Nothing about the current song, and no listening test of a single moment.
NAME_MUSIC = re.compile(
    r"\b(music|musik|musica|música|musique|muzik|muzyka|muzika|musiikki|hits?|rock|jazz|blues|soul|funk|"
    r"disco|dance|house|techno|trance|lounge|chill|lofi|lo-fi|ambient|classical|klassik|clasica|clásica|"
    r"oldies|reggae|salsa|cumbia|bachata|reggaeton|metal|punk|indie|country|schlager|chanson|"
    r"sertanejo|forro|forró|samba|pagode|mpb|bossa|tango|flamenco|fado|k-?pop|j-?pop|bollywood|"
    r"afrobeats?|highlife|kizomba|zouk|soca|calypso|dancehall|hip-?hop|rap|r&b|rnb|edm|dubstep|"
    r"drum ?& ?bass|dnb|synthwave|80s|90s|70s|60s|00s|golden|evergreen|melod\w*)\b"
    r"|музык|音乐|音樂|ミュージック|歌曲|金曲|流行|爵士|摇滚|古典",
    re.IGNORECASE,
)
TALK_GENRE = re.compile(r"\b(news|talk|sports?|noticias|nachrichten|religio\w*|christian|gospel|preach\w*|sermon|quran|bible|scanner|police|traffic|podcast|comedy|spoken)\b", re.I)


def declares_music(headers, music_tags):
    """Station-level declaration from the stream server's own headers."""
    genre = headers.get("genre", "")
    if genre and TALK_GENRE.search(genre) and not NAME_MUSIC.search(genre):
        return False
    tokens = {t.strip().lower() for t in re.split(r"[,;/|]", genre) if t.strip()}
    text = " ".join(headers.get(k, "") for k in ("genre", "name", "description"))
    return bool(tokens & music_tags) or bool(NAME_MUSIC.search(text))


def music_evidence(s, bucket, headers, music_tags):
    if bucket in ("music", "mixed"):
        return "tags"
    if NAME_MUSIC.search(s["name"]):
        return "name"
    if bucket == "talk":
        return None
    if headers and declares_music(headers, music_tags):
        return "server"
    return None


# A station that failed this many playback probes (probe_play.py, spread over
# time and with longer budgets) and never passed one is off the record.
DEAD_AFTER = 3


def probe_results(playable_jsonl):
    """Stations that never played, and working stream addresses for stations
    whose listed address is a web page."""
    tries, fixed = defaultdict(list), {}
    for line in open(playable_jsonl):
        r = json.loads(line)
        tries[r["id"]].append(r["ok"])
        if r["ok"] and r.get("fix"):
            fixed[r["id"]] = r["fix"]
    dead = {sid for sid, oks in tries.items() if len(oks) >= DEAD_AFTER and not any(oks)}
    return dead, fixed


def main(stations_path, select_py, out_path, admin1_path, headers_jsonl=None, playable_jsonl=None):
    classify, music_tags = load_classifier(select_py)
    placer = Placer(admin1_path)
    gc = geonamescache.GeonamesCache()
    by_cc = defaultdict(list)
    for c in gc.get_cities().values():
        by_cc[c["countrycode"]].append(c)

    declared = {}
    if headers_jsonl:
        for line in open(headers_jsonl):
            r = json.loads(line)
            if r.get("ok"):
                declared[r["id"]] = {k: r[k] for k in ("genre", "name", "description") if r.get(k)}

    dead, fixed = probe_results(playable_jsonl) if playable_jsonl else (set(), {})

    stations = json.load(open(stations_path))
    # Radio Browser checks every stream; skip ones that failed TLS or have not
    # answered a check for a week, relative to the newest check in the dump.
    newest = max(s["lastchecktime_iso8601"] for s in stations if s["lastchecktime_iso8601"])
    fresh_after = (datetime.fromisoformat(newest.replace("Z", "+00:00")) - timedelta(days=7)).isoformat()
    rows, seen_url, seen_name = [], set(), set()
    why = Counter()
    for s in stations:
        if s["ssl_error"] or not s["lastcheckok"] or (s["lastcheckoktime_iso8601"] or "") < fresh_after[:19]:
            continue
        url = fixed.get(s["stationuuid"]) or s["url_resolved"] or ""
        if not url.startswith("https://") or s["hls"] or s["codec"] not in PLAYABLE:
            continue
        if s["stationuuid"] in dead:
            why["silent stream"] += 1
            continue
        evidence = music_evidence(s, classify(s), declared.get(s["stationuuid"]), music_tags)
        if not evidence:
            continue
        lat, lon = s["geo_lat"], s["geo_long"]
        has_coords = lat is not None and lon is not None and (lat, lon) != (0, 0) and abs(lat) <= 85
        placed = None if has_coords else placer.place(s)
        if has_coords:
            # Directory coordinates are crowd-sourced. When they are not on a
            # real city (often a country or state centre) and the station's own
            # name places it far elsewhere ("Hebei Music" pinned in Lanzhou),
            # trust the name. A region named in the name only counts when the
            # station gave no state of its own.
            claimed = placer.named(s)
            if claimed and haversine_km(lat, lon, claimed["lat"], claimed["lon"]) > 300:
                on_city = any(haversine_km(lat, lon, c["latitude"], c["longitude"]) <= 8 and c["population"] >= 50000
                              for c in by_cc.get(s["countrycode"]) or [])
                vague_state = fold_text(s["state"]) in ("", fold_text(s["country"]))
                if not on_city and (claimed["kind"] == "city" or vague_state):
                    placed, has_coords = claimed, False
                    why["moved by name"] += 1
        if not has_coords and not placed:
            continue
        if placed and abs(placed["lat"]) > 85:
            continue
        name = clean_name(s["name"])
        key_name = (s["countrycode"], re.sub(r"\W+", "", name.casefold()))
        if not name or url in seen_url or key_name in seen_name:
            continue
        seen_url.add(url)
        seen_name.add(key_name)
        tags = [t.strip().lower() for t in s["tags"].split(",") if t.strip()]
        why[evidence] += 1
        if placed:
            # Placed from the station's stated city or region: show only that.
            prec = "c" if placed["kind"] == "city" else "r"
            rows.append([s["stationuuid"], name, placed["label"], s["countrycode"], round(placed["lat"], 3),
                         round(placed["lon"], 3), placed["tz"], pick_genre(tags), url, s["bitrate"] or 0, prec, True])
            continue
        cands = by_cc.get(s["countrycode"]) or []
        city, tz, anchored = None, None, False
        if cands:
            dist = {c["geonameid"]: haversine_km(lat, lon, c["latitude"], c["longitude"]) for c in cands}
            near = min(cands, key=lambda c: dist[c["geonameid"]])
            tz = near["timezone"]
            # Name the city a listener would recognise: the most populous place
            # nearby, not the nearest neighbourhood.
            around = [c for c in cands if dist[c["geonameid"]] <= CITY_KM]
            if around:
                city = max(around, key=lambda c: (c["population"], -dist[c["geonameid"]]))["name"]
            # A real city centre lies under the point (not a state or country centroid).
            anchored = any(dist[c["geonameid"]] <= 8 and c["population"] >= 50000 for c in cands)
        rows.append([s["stationuuid"], name, city, s["countrycode"], round(lat, 3), round(lon, 3),
                     tz, pick_genre(tags), url, s["bitrate"] or 0, "p", anchored])

    rows = thin_clusters(rows)
    fields = ["id", "name", "city", "cc", "lat", "lon", "tz", "genre", "url", "kbps", "prec"]
    with open(out_path, "w") as f:
        json.dump({"fields": fields, "rows": rows}, f, ensure_ascii=False, separators=(",", ":"))
    places = len({(r[4], r[5]) for r in rows})
    prec = Counter(r[10] for r in rows)
    print(f"{len(rows)} stations at {places} places; evidence {dict(why)}; placed by "
          f"coords {prec['p']}, city {prec['c']}, region {prec['r']} -> {out_path}", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:])
