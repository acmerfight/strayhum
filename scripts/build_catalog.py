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
from urllib.parse import urlsplit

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
                 "musica latina": "latin", "easy listening": "lounge", "indian classical": "classical",
                 "carnatic": "classical", "hindustani": "classical"}


class Selector:
    """Directory tags read as music or talk. The vocabulary comes from the
    validation study (select_sample.py); a tag also counts as music when it
    names a genre in words ("greek pop", "pop-rock", "hot adult contemporary")."""

    def __init__(self, mod):
        self.tags_of, self.music_tags = mod.tags_of, mod.MUSIC_TAGS
        self.talk, self.strict_talk = mod.TALK_RE, mod.STRICT_TALK

    def is_music(self, tag):
        plain = re.sub(r"[-_/]+", " ", tag)
        return tag in self.music_tags or plain in self.music_tags or bool(TAG_MUSIC.search(plain))

    def bucket(self, tags):
        if not tags:
            return "untagged"
        talk = any(self.talk.search(t) for t in tags)
        music = any(self.is_music(t) for t in tags)
        if music:
            return "mixed" if talk else "music"
        if talk and any(self.strict_talk.search(t) for t in tags):
            return "talk"
        return "other"


def load_selector(path):
    spec = importlib.util.spec_from_file_location("select_sample", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return Selector(mod)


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
    # An address is not a name; a station named only by one has no name.
    name = " ".join(w for w in name.split() if not re.search(r"://|^www\.|\.(pls|m3u8?)$", w, re.I))
    if len(name) > 48:
        name = re.split(r"\s[-|–]\s|: ", name)[0].strip() or name
    return name[:60]


def host_of(url):
    return url.split("/")[2].split(":")[0]


# Words that say nothing about who the broadcaster is.
NOT_BRAND = {"radio", "rádio", "radyo", "radijo", "rádió", "fm", "am", "the", "la", "el", "los", "las", "le", "les",
             "de", "del", "di", "da", "do", "du", "der", "die", "das", "and", "y", "et", "und", "web", "webradio",
             "online", "net", "live", "hd", "stereo", "estereo", "estéreo", "station", "radiostation", "my", "your"}


def brand_of(name):
    """The broadcaster a channel name belongs to: its first telling word
    ("SomaFM Groove Salad" -> somafm, "92.9 La KeBuena" -> kebuena)."""
    words = re.findall(r"[^\W\d_]+", name.casefold())
    return next((w for w in words if len(w) > 1 and w not in NOT_BRAND), re.sub(r"\W+", "", name.casefold()))


def thin_clusters(rows, per_host=3, centroid_min=8, centroid_hosts=3):
    """Keep a few channels per broadcaster at one spot, and stop naming a city
    where many unrelated stations share one point (a state or country centroid).
    A broadcaster is a stream host and a brand together: hosting platforms
    (StreamTheWorld, Zeno, radio.co) carry many unrelated stations."""
    by_point = defaultdict(list)
    for r in rows:
        by_point[(r[4], r[5])].append(r)
    kept = []
    for group in by_point.values():
        hosts = {host_of(r[8]) for r in group}
        centroid = len(group) >= centroid_min and len(hosts) >= centroid_hosts and not group[0][11]
        seen = defaultdict(int)
        for r in group:
            h = (host_of(r[8]), brand_of(r[1]))
            seen[h] += 1
            if seen[h] > per_host:
                continue
            # A shared point can discredit a raw pin, but a gazetteer city
            # or region deliberately shares its representative coordinates.
            if centroid and r[10] == "p":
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
# Genre words a tag may carry beyond the name vocabulary above.
TAG_MUSIC = re.compile(
    NAME_MUSIC.pattern + r"|\b(pop|folk|chr|contemporary hit|adult contemporary|hot ac|top ?40|grupera|banda|"
    r"ranchera|norteñ[oa]|nortena|mariachi|vallenato|merengue|bolero|tropical|opera|orchestra\w*|symphon\w*|"
    r"soundtrack|instrumental|piano|choral|cantopop|mandopop|c ?pop|t ?pop|opm|dangdut|qawwali|ghazal|bhangra|"
    r"rebetiko|laiko|laïko|manele|turbo ?folk|enka|trot|nasheed)\b",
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


def music_evidence(names, bucket, headers, music_tags):
    if bucket in ("music", "mixed"):
        return "tags"
    if any(NAME_MUSIC.search(n) for n in names):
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


# Query parameters that track or bust caches, never name a stream.
TRACKING = {"ref", "nocache", "type", "_art", "upd-scheme"}


def stream_key(url):
    """The stream an address points at, whatever the scheme, default port or
    tracking parameters. A query only counts where it names the stream
    (a script or a bare host)."""
    try:
        parts = urlsplit(url.strip())
        host = (parts.hostname or "").lower()
        port = parts.port
    except ValueError:
        return None
    if not host:
        return None
    netloc = host if port in (None, 80, 443) else f"{host}:{port}"
    # SHOUTcast spellings of one stream: "/;", "/stream;", "/;stream.mp3".
    path = re.sub(r"/*;.*$", "", parts.path).rstrip("/")
    query = ""
    if host == "tingfm.net" and path == "/wp-json/query/wndt_streams":
        # This path is shared by all stations. Only the post selects a channel.
        query = next((pair for pair in parts.query.split("&") if pair.startswith("post_id=")), "")
    elif host == "www.radio.cn" and path == "/pc-portal/erji/radioStation.html" and re.fullmatch(r"channel=\d+", parts.fragment):
        # Catalog identity for first-party dynamic playlists. Never persist the signed URL.
        query = parts.fragment
    elif not path or re.search(r"\.(php|aspx?|cgi|pl)$", path, re.I):
        pairs = parts.query.replace("&amp;", "&").split("&")
        query = "&".join(sorted(q for q in pairs if "=" in q and q.split("=")[0].lower() not in TRACKING))
    return f"{netloc}{path}?{query}"


# Path parts that name an encoding of a stream, not the stream. A bare number
# is a bitrate only beside one of these ("mp3-128", "aac/96"); alone it is
# often the station's id ("/live/332/64k.mp3").
# Decades ("hotmix-80") and genres ("lofi") are not encodings.
ENCODING = re.compile(r"^(aacp?|mp3|ogg|opus|flac|hifi|midfi|hq|lq|high|medium|low|sc|prem|\d{2,3}k(bps)?)$", re.I)
FORMAT = re.compile(r"^(aacp?|mp3|ogg|opus|flac)$", re.I)
BITRATE = re.compile(r"^(24|32|48|56|64|96|112|128|160|192|256|320)$")


def variant_key(url):
    """The station behind an address, whatever its bitrate or format:
    ".../live/mp3-192" and ".../live/aac-64", "wqxr" and "wqxr.aac", and a
    StreamTheWorld callsign on any node or redirect, with or without "AAC"."""
    key = stream_key(url)
    if not key:
        return None
    netloc, _, rest = key.partition("/")
    path, _, query = rest.partition("?")
    if re.match(r"(\d+\.live|playerservices)\.streamtheworld\.com", netloc):
        segs = [p for p in path.split("/") if p and not re.match(r"(?i)playlist|hls$", p)]
        call, prev = (segs[-1] if segs else path).upper(), None
        while call != prev:
            prev, call = call, re.sub(r"(\.AAC|\.MP3|AAC|_SC|_PREM)$", "", call)
        return "streamtheworld/" + call
    parts, after_format = [], False
    for seg in path.lower().split("/"):
        seg = re.sub(r"\.(mp3|aacp?|ogg|opus|flac)$", "", seg)
        words = [w for w in re.split(r"[-_]", seg) if w]
        bare_rate = after_format and len(words) == 1 and BITRATE.match(words[0])
        formatted = any(FORMAT.match(w) for w in words)
        kept = [w for w in words if not ENCODING.match(w) and not (formatted and BITRATE.match(w))]
        if kept and not bare_rate:
            parts.append("-".join(kept))
        after_format = formatted and not kept
    return f"{netloc}/{'/'.join(parts)}?{query}"


def stw_redirect(url):
    """StreamTheWorld serves FLV from its numbered nodes; its player redirect
    gives the same callsign as plain AAC or MP3."""
    m = re.match(r"https?://\d+\.live\.streamtheworld\.com(?::\d+)?/([A-Z0-9_]+?)(?:_SC)?(?:\.(?:aac|mp3))?/?(?:\?.*)?$", url)
    if not m:
        return None
    call = m.group(1)
    return f"https://playerservices.streamtheworld.com/api/livestream-redirect/{call}.{'aac' if call.endswith('AAC') else 'mp3'}"


def alternates(s):
    """Addresses to try when the listed one cannot play in a browser page
    (plain HTTP is blocked on an HTTPS site; FLV has no decoder)."""
    seen = set()
    for url in (s["url_resolved"], s["url"]):
        for alt in (stw_redirect(url or ""), "https://" + url.split("://", 1)[1] if (url or "").startswith("http://") else None):
            if alt and alt not in seen:
                seen.add(alt)
                yield alt


def name_key(s):
    folded = re.sub(r"\W+", "", clean_name(s["name"]).casefold())
    return (s["countrycode"], folded) if folded else ("", s["stationuuid"])


class UnionFind:
    def __init__(self, n):
        self.up = list(range(n))

    def find(self, i):
        while self.up[i] != i:
            self.up[i] = self.up[self.up[i]]
            i = self.up[i]
        return i

    def join(self, a, b):
        self.up[self.find(a)] = self.find(b)


def coords_of(s):
    lat, lon = s["geo_lat"], s["geo_long"]
    if lat is None or lon is None or (lat, lon) == (0, 0) or abs(lat) > 85:
        return None
    return lat, lon


def agreeing(points, km=50):
    """One place, if every point given lies within km of the first."""
    if points and all(haversine_km(*points[0], *p) <= km for p in points[1:]):
        return points[0]
    return None


def read_jsonl(path):
    return [json.loads(line) for line in open(path)] if path and os.path.exists(path) else []


FACTS_PATH = os.path.join(os.path.dirname(__file__), "station_facts.json")
PICKS_PATH = os.path.join(os.path.dirname(__file__), "picks.json")


def apply_facts(stations, path=FACTS_PATH):
    """Facts supplied by hand where the directory lacks them
    (station_facts.json): tags, a city (or coordinates and the place's name,
    for a town too small for the city list), a working address, a name, and
    whether its HLS stream may go on the record. Return the exact addresses
    excluded from publication, including when another ID offers the same URL."""
    facts = json.load(open(path)) if os.path.exists(path) else {}
    listed = {s["stationuuid"] for s in stations}
    for sid, f in facts.items():
        if sid.startswith("_"):
            continue
        check = f.get("direct_check")
        if check and sid not in listed:
            # Broadcaster feeds absent from the directory use our dated audio
            # check. The same freshness and playback filters apply below.
            stations.append({
                "stationuuid": sid, "codec": check["codec"], "bitrate": 0,
                "lastcheckoktime_iso8601": check["at"], "lastcheckok": True,
                "ssl_error": False, "hls": False, "country": "", "tags": "",
            })
    # Apply reviewed removals to both directory entries and hand-added feeds.
    stations[:] = [s for s in stations if not facts.get(s["stationuuid"], {}).get("excluded")]
    # Gazetteer IDs disambiguate namesakes and preserve city-level precision,
    # including small towns outside the placer's default population cutoff.
    place_ids = {str(f["geonames_id"]) for f in facts.values()
                 if isinstance(f, dict) and "geonames_id" in f}
    places = {}
    if place_ids:
        gazetteer = geonamescache.GeonamesCache(min_city_population=500).get_cities()
        places = {key: gazetteer[key] for key in place_ids}
        del gazetteer
    for s in stations:
        f = facts.get(s["stationuuid"])
        if not f:
            continue
        if f.get("countrycode"):
            s["countrycode"] = f["countrycode"]
        if "geonames_id" in f:
            city = places[str(f["geonames_id"])]
            if city["countrycode"] != s["countrycode"]:
                raise ValueError(f"GeoNames country mismatch for {s['stationuuid']}")
            place = Placer.city_place(city)
            if f.get("region_label"):
                place.update(kind="region", label=f["region_label"])
            s["_verified_place"] = place
        if f.get("tags"):
            s["tags"] = ",".join([t for t in s["tags"].split(",") if t] + f["tags"])
        if f.get("genre"):
            s["_genre"] = f["genre"]
        if f.get("city"):
            s["state"], s["geo_lat"], s["geo_long"] = f["city"], None, None
        if f.get("coords"):
            s["geo_lat"], s["geo_long"] = f["coords"]
        if f.get("label"):
            s["_label"] = f["label"]
        if f.get("url"):
            s["url"] = s["url_resolved"] = f["url"]
        if f.get("name"):
            s["name"] = f["name"]
        if f.get("hls"):
            s["_hls"] = True
    return {f["excluded_url"] for f in facts.values()
            if isinstance(f, dict) and f.get("excluded") and f.get("excluded_url")}


def decide(stations_path, select_py, admin1_path, headers_jsonl=None, playable_jsonl=None, alternates_jsonl=None):
    """For each station in the directory, what keeps it off the record, if
    anything. Yields (station, url, evidence, coords, placed, issue).

    A broadcaster often has several directory entries for one stream (an HTTP
    and an HTTPS address, a tagged copy and an untagged one, one with a city
    and one without). They describe one station, so tags, places, names and
    server declarations are pooled over entries of the same stream, and tags
    over entries with the same name in the same country."""
    sel = load_selector(select_py)
    placer = Placer(admin1_path)
    gc = geonamescache.GeonamesCache()
    by_cc = defaultdict(list)
    for c in gc.get_cities().values():
        by_cc[c["countrycode"]].append(c)

    declared = {}
    for r in read_jsonl(headers_jsonl) + [a for a in read_jsonl(alternates_jsonl) if a.get("ok")]:
        if r.get("ok"):
            got = {k: r[k] for k in ("genre", "name", "description") if r.get(k)}
            if got:
                declared[r["id"]] = got
    dead, fixed = probe_results(playable_jsonl) if playable_jsonl else (set(), {})
    alt_ok = {a["id"]: a["fix"] for a in read_jsonl(alternates_jsonl) if a.get("ok")}

    stations = json.load(open(stations_path))
    newest = max(s["lastchecktime_iso8601"] for s in stations if s["lastchecktime_iso8601"])
    excluded_urls = apply_facts(stations)
    uf = UnionFind(len(stations))
    first = {}
    for i, s in enumerate(stations):
        for u in {variant_key(s["url_resolved"] or ""), variant_key(s["url"] or "")} - {None}:
            if u in first:
                uf.join(i, first[u])
            else:
                first[u] = i
    group = defaultdict(list)
    for i in range(len(stations)):
        group[uf.find(i)].append(i)
    by_name = defaultdict(set)
    for i, s in enumerate(stations):
        by_name[name_key(s)].add(uf.find(i))

    def pooled_tags(i):
        roots = {uf.find(i)} | by_name[name_key(stations[i])]
        tags = []
        for root in roots:
            for j in group[root]:
                tags += [t for t in sel.tags_of(stations[j]) if t not in tags]
        return tags

    def pooled_place(i):
        """Coordinates or a stated place from the other entries of the same
        stream, else from same-name entries when they all agree."""
        mates = [j for j in group[uf.find(i)] if j != i]
        pts = [p for p in (coords_of(stations[j]) for j in mates) if p]
        if pts:
            return agreeing(pts), None
        for j in mates:
            if placer.place(stations[j]):
                return None, placer.place(stations[j])
        namesakes = [j for root in by_name[name_key(stations[i])] for j in group[root] if j not in mates and j != i]
        pt = agreeing([p for p in (coords_of(stations[j]) for j in namesakes) if p])
        return pt, None

    # Radio Browser checks every stream; skip ones that failed TLS or have not
    # answered a check for a week, relative to the newest check in the dump.
    fresh_after = (datetime.fromisoformat(newest.replace("Z", "+00:00")) - timedelta(days=7)).isoformat()
    for i, s in enumerate(stations):
        if s["ssl_error"] or not s["lastcheckok"] or (s["lastcheckoktime_iso8601"] or "") < fresh_after[:19]:
            continue
        sid = s["stationuuid"]
        url = fixed.get(sid) or s["url_resolved"] or ""
        # HLS plays through hls.js outside Safari; only stations picked by
        # hand go on the record that way.
        hls = bool(s["hls"]) or ".m3u8" in url.lower()
        if hls and not s.get("_hls"):
            continue
        issue = None
        if not url.startswith("https://") or (s["codec"] not in PLAYABLE and not hls):
            if sid in alt_ok:
                url = alt_ok[sid]
            elif s["codec"] in PLAYABLE or stw_redirect(url):
                issue = "address"
            else:
                continue
        if sid in dead or url in excluded_urls:
            yield s, url, None, None, None, "silent"
            continue
        roots = group[uf.find(i)]
        headers = next((declared[stations[j]["stationuuid"]] for j in [i] + roots
                        if stations[j]["stationuuid"] in declared), None)
        tags = pooled_tags(i)
        names = [stations[j]["name"] for j in [i] + roots]
        evidence = music_evidence(names, sel.bucket(tags), headers, sel.music_tags)
        if not evidence and not (issue and sel.bucket(tags) != "talk"):
            continue
        placed = s.get("_verified_place")
        coords = None if placed else coords_of(s)
        if not placed and not coords:
            placed = placer.place(s)
        if not coords and not placed:
            coords, placed = pooled_place(i)
        if coords:
            # Directory coordinates are crowd-sourced. When they are not on a
            # real city (often a country or state centre) and the station's own
            # name places it far elsewhere ("Hebei Music" pinned in Lanzhou),
            # trust the name. A region named in the name only counts when the
            # station gave no state of its own.
            claimed = placer.named(s)
            if claimed and haversine_km(*coords, claimed["lat"], claimed["lon"]) > 300:
                on_city = any(haversine_km(*coords, c["latitude"], c["longitude"]) <= 8 and c["population"] >= 50000
                              for c in by_cc.get(s["countrycode"]) or [])
                vague_state = fold_text(s["state"]) in ("", fold_text(s["country"]))
                if not on_city and (claimed["kind"] == "city" or vague_state):
                    placed, coords = claimed, None
        if not coords and not placed:
            continue
        if placed and abs(placed["lat"]) > 85:
            continue
        s["_tags"] = tags
        yield s, url, evidence, coords, placed, issue


def main(stations_path, select_py, out_path, admin1_path, headers_jsonl=None, playable_jsonl=None,
         alternates_jsonl=None):
    gc = geonamescache.GeonamesCache()
    by_cc = defaultdict(list)
    for c in gc.get_cities().values():
        by_cc[c["countrycode"]].append(c)
    rows, seen_url, seen_name = [], set(), set()
    why = Counter()
    for s, url, evidence, coords, placed, issue in decide(stations_path, select_py, admin1_path, headers_jsonl,
                                                         playable_jsonl, alternates_jsonl):
        if issue == "silent":
            why["silent stream"] += 1
            continue
        if issue:
            why["no playable address yet"] += 1
            continue
        name = clean_name(s["name"])
        key_name = name_key(s)
        key_url = variant_key(url)
        if not name or key_url in seen_url or key_name in seen_name:
            continue
        seen_url.add(key_url)
        seen_name.add(key_name)
        genre = s.get("_genre") or pick_genre(s.get("_tags") or [])
        why[evidence] += 1
        if placed:
            # Placed from the station's stated city or region: show only that.
            prec = "c" if placed["kind"] == "city" else "r"
            rows.append([s["stationuuid"], name, placed["label"], s["countrycode"], round(placed["lat"], 3),
                         round(placed["lon"], 3), placed["tz"], genre, url, s["bitrate"] or 0, prec, True])
            continue
        lat, lon = coords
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
        city = s.get("_label") or city
        rows.append([s["stationuuid"], name, city, s["countrycode"], round(lat, 3), round(lon, 3),
                     tz, genre, url, s["bitrate"] or 0, "p", anchored])

    rows = thin_clusters(rows)
    fields = ["id", "name", "city", "cc", "lat", "lon", "tz", "genre", "url", "kbps", "prec"]
    # The stations the page offers when it chooses for the listener (picks.json).
    on_record = {r[0] for r in rows}
    listed = json.load(open(PICKS_PATH))["picks"] if os.path.exists(PICKS_PATH) else []
    for p in listed:
        if p["id"] not in on_record:
            print(f"pick not on the record: {p['station']} ({p['id']})", file=sys.stderr)
    picks = [p["id"] for p in listed if p["id"] in on_record]
    with open(out_path, "w") as f:
        json.dump({"fields": fields, "rows": rows, "picks": picks}, f, ensure_ascii=False, separators=(",", ":"))
    places = len({(r[4], r[5]) for r in rows})
    prec = Counter(r[10] for r in rows)
    print(f"{len(rows)} stations ({len(picks)} picks) at {places} places; evidence {dict(why)}; placed by "
          f"coords {prec['p']}, city {prec['c']}, region {prec['r']} -> {out_path}", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:])
