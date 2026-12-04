"""Read what each stream says about itself.

Opens each stream just long enough to read its response headers, and records
the station-level fields broadcasters set on their servers: icy-genre,
icy-name, icy-description. These describe the station, not the moment: a
music station that is talking right now still says "genre: Pop".

Usage: python probe_icy.py STATIONS_JSON OUT_JSONL [WORKERS]
Stations already in OUT_JSONL are skipped, so the probe can be resumed.
"""

import json
import os
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, os.path.dirname(__file__))
from places import Placer  # noqa: E402

PLAYABLE = {"MP3", "AAC", "AAC+", "OGG"}
UA = "strayhum/0.1"
TIMEOUT = 8


def candidates(stations, placer, classify):
    for s in stations:
        url = s["url_resolved"] or ""
        if (not s["lastcheckok"] or s["ssl_error"] or not url.startswith("https://") or s["hls"]
                or s["codec"] not in PLAYABLE or classify(s) == "talk"):
            continue
        has_coords = s["geo_lat"] is not None and (s["geo_lat"], s["geo_long"]) != (0, 0)
        if has_coords or placer.place(s):
            yield s


def probe(s):
    started = time.time()
    out = {"id": s["stationuuid"], "ok": False}
    try:
        req = urllib.request.Request(s["url_resolved"], headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            out["status"] = r.status
            out["type"] = r.headers.get("Content-Type", "")
            for field in ("icy-genre", "icy-name", "icy-description"):
                value = r.headers.get(field)
                if value:
                    out[field[4:]] = value.encode("latin-1", "replace").decode("utf-8", "replace").strip()
            out["ok"] = True
    except Exception as e:  # network errors are data here
        out["error"] = type(e).__name__
    out["ms"] = int((time.time() - started) * 1000)
    return out


def main(stations_path, out_path, workers=64):
    import importlib.util
    spec = importlib.util.spec_from_file_location("sel", os.path.join(os.path.dirname(__file__), "select_sample.py"))
    sel = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(sel)
    placer = Placer(os.path.join(os.path.dirname(__file__), "..", "data", "geonames", "admin1CodesASCII.txt"))
    done = set()
    if os.path.exists(out_path):
        done = {json.loads(line)["id"] for line in open(out_path)}
    todo = [s for s in candidates(json.load(open(stations_path)), placer, sel.classify) if s["stationuuid"] not in done]
    print(f"{len(todo)} to probe ({len(done)} done)", file=sys.stderr, flush=True)
    with open(out_path, "a") as f, ThreadPoolExecutor(int(workers)) as pool:
        for i, fut in enumerate(as_completed(pool.submit(probe, s) for s in todo), 1):
            f.write(json.dumps(fut.result(), ensure_ascii=False) + "\n")
            if i % 500 == 0:
                f.flush()
                print(f"{i}/{len(todo)}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
