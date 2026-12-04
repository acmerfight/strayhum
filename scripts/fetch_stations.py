"""Download the Radio Browser station directory page by page.

Usage: python fetch_stations.py OUT_JSON
"""

import json
import sys
import time
import urllib.request

SERVERS = ["de2.api.radio-browser.info", "de1.api.radio-browser.info"]
PAGE = 5000
UA = "strayhum/0.1"


def get(path: str):
    last = None
    for attempt in range(4):
        for host in SERVERS:
            req = urllib.request.Request(f"https://{host}{path}", headers={"User-Agent": UA})
            try:
                with urllib.request.urlopen(req, timeout=120) as resp:
                    return json.load(resp)
            except Exception as exc:  # retry on any network/HTTP failure
                last = exc
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"failed {path}: {last}")


def main(out_path: str) -> None:
    stations = []
    offset = 0
    while True:
        page = get(f"/json/stations/search?hidebroken=true&order=stationuuid&limit={PAGE}&offset={offset}")
        stations.extend(page)
        print(f"offset {offset}: {len(page)}", file=sys.stderr)
        if len(page) < PAGE:
            break
        offset += PAGE
    with open(out_path, "w") as f:
        json.dump(stations, f)
    print(f"{len(stations)} stations -> {out_path}", file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1])
