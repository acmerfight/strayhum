"""Find a playable address for music stations whose listed one cannot play.

A page served over HTTPS cannot play a plain-HTTP stream, and browsers have no
FLV decoder. Many such stations answer the same stream over HTTPS, and
StreamTheWorld gives any callsign as AAC or MP3 through its player redirect.
This tries those addresses (build_catalog.alternates) the way probe_play.py
does, for every station that would be on the record if its address worked,
and records the first one that delivers audio, with the station headers the
server sent. A later run re-tries only stations that timed out.

Usage: python probe_alternates.py STATIONS_JSON SELECT_SAMPLE_PY ADMIN1_TXT HEADERS_JSONL
           PLAYABLE_JSONL OUT_JSONL [WORKERS] [BUDGET_S]
"""

import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, os.path.dirname(__file__))
from build_catalog import alternates, decide, read_jsonl  # noqa: E402
from probe_play import fetch  # noqa: E402


def probe(s, budget):
    timed_out = False
    for alt in alternates(s):
        r = fetch(alt, budget)
        if not r["why"]:
            return {"id": s["stationuuid"], "ok": True, "fix": alt, **r, "budget": budget}
        timed_out |= r["why"] == "curl 28" or r["why"].startswith("only ")
    return {"id": s["stationuuid"], "ok": False, "timeout": timed_out, "budget": budget}


def main(stations_path, select_py, admin1_path, headers_jsonl, playable_jsonl, out_path, workers="64", budget="12"):
    done = {}
    for r in read_jsonl(out_path):
        done[r["id"]] = r
    todo = [s for s, _, _, _, _, issue in decide(stations_path, select_py, admin1_path, headers_jsonl,
                                                 playable_jsonl, out_path)
            if issue == "address" and (s["stationuuid"] not in done or done[s["stationuuid"]].get("timeout"))]
    print(f"probing {len(todo)} stations for a playable address, {budget} s budget", file=sys.stderr)
    ok = 0
    with open(out_path, "a") as out, ThreadPoolExecutor(int(workers)) as pool:
        futures = [pool.submit(probe, s, int(budget)) for s in todo]
        for n, fut in enumerate(as_completed(futures), 1):
            r = fut.result()
            out.write(json.dumps(r, ensure_ascii=False) + "\n")
            ok += r["ok"]
            if n % 500 == 0:
                out.flush()
                print(f"  {n}/{len(todo)}, {ok} found", file=sys.stderr)
    print(f"done: {ok} of {len(todo)} have a playable address", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:])
