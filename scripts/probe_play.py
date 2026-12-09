"""Check that each station on the record actually delivers audio.

Opens each stream the way a browser would and waits for real audio: an audio
(or binary) response that keeps sending bytes. A station passes when one
attempt receives MIN_BYTES within the budget (for an HLS station: its
playlist names a segment that delivers them). A listed address that is a web
page is retried as its stream (SHOUTcast "/;", laut.fm's stream host) and the
working address is recorded. Each run probes only the stations with no passing
attempt yet, so later runs, with longer budgets, re-try the failures;
build_catalog.py drops a station only after DEAD_AFTER failed attempts and
none that passed.

Usage: python probe_play.py CATALOG_JSON OUT_JSONL [WORKERS] [BUDGET_S]
CATALOG_JSON is web/public/stations.json (fields + rows).
"""

import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

MIN_BYTES = 16384
# A desktop browser: the strictest case, since SHOUTcast servers answer any
# "Mozilla" agent at their root with a status page instead of the stream.
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
NOT_AUDIO = ("text/", "application/json", "application/xml", "audio/x-scpls", "audio/x-mpegurl",
             "application/vnd.apple.mpegurl", "audio/mpegurl")


def attempts(path):
    seen = defaultdict(list)
    if os.path.exists(path):
        for line in open(path):
            r = json.loads(line)
            seen[r["id"]].append(r)
    return seen


def fetch(url, budget):
    """Request the stream as a media element does (Range: bytes=0-) and stop
    once MIN_BYTES have arrived or the budget is spent."""
    with tempfile.TemporaryDirectory() as tmp:
        body, head = os.path.join(tmp, "body"), os.path.join(tmp, "head")
        started = time.time()
        proc = subprocess.Popen(
            ["curl", "-sL", "--proto", "=http,https", "--proto-redir", "=http,https", "--max-redirs", "5", "-r", "0-", "--max-time", str(budget), "-A", UA,
             "-H", "Accept: audio/*,*/*;q=0.8", "-D", head, "-o", body, url],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        first = None
        while proc.poll() is None:
            size = os.path.getsize(body) if os.path.exists(body) else 0
            if size and first is None:
                first = time.time() - started
            if size >= MIN_BYTES:
                proc.kill()
                break
            time.sleep(0.1)
        proc.wait()
        size = os.path.getsize(body) if os.path.exists(body) else 0
        start = open(body, "rb").read(512).lstrip().lower() if size else b""
        blocks = open(head, "rb").read().decode("latin-1").split("\r\n\r\n") if os.path.exists(head) else []
    status, ctype, icy = "000", "", {}
    for block in blocks:
        lines = block.strip().split("\r\n")
        if lines and lines[0][:4] in ("HTTP", "ICY "):
            status = (lines[0].split() + ["000"])[1]
            fields = dict((k.strip().lower(), v.strip()) for k, _, v in (h.partition(":") for h in lines[1:]))
            ctype = fields.get("content-type", "").lower()
            # What the stream says about the station (not the song): kept for
            # build_catalog.py, as probe_icy.py does.
            icy = {k[4:]: fields[k].encode("latin-1", "replace").decode("utf-8", "replace")
                   for k in ("icy-genre", "icy-name", "icy-description") if fields.get(k)}
    if status not in ("200", "206"):
        why = f"http {status}" if status != "000" else f"curl {proc.returncode}"
    elif ctype.startswith(NOT_AUDIO) or start.startswith((b"<!doctype", b"<html", b"<?xml")):
        why = f"not audio ({ctype or 'page'})"
    elif size < MIN_BYTES:
        why = f"only {size} bytes"
    else:
        why = None
    return {"why": why, "status": status, "type": ctype, "bytes": size, "first": round(first or 0, 2), **icy}


def fetch_hls(url, budget):
    """Follow an HLS playlist (a master playlist to its first variant) to its
    newest segment and fetch that as audio."""
    deadline = time.time() + budget
    for _ in range(3):
        left = max(1, int(deadline - time.time()))
        r = subprocess.run(["curl", "-sL", "--proto", "=http,https", "--proto-redir", "=http,https", "--max-redirs", "5",
                            "--max-time", str(left), "-A", UA, url],
                           capture_output=True)
        text = r.stdout.decode("utf-8", "replace")
        if not text.lstrip().startswith("#EXTM3U"):
            return {"why": f"not a playlist (curl {r.returncode})", "status": "000", "type": "", "bytes": 0,
                    "first": 0}
        uris = [line.strip() for line in text.splitlines() if line.strip() and not line.startswith("#")]
        if not uris:
            return {"why": "empty playlist", "status": "200", "type": "", "bytes": 0, "first": 0}
        if "#EXT-X-STREAM-INF" in text:
            url = urljoin(url, uris[0])
            continue
        return fetch(urljoin(url, uris[-1]), max(1, int(deadline - time.time())))
    return {"why": "playlist loop", "status": "200", "type": "", "bytes": 0, "first": 0}


def repairs(url):
    """Stream addresses to try when the listed one is a web page."""
    parts = urlsplit(url)
    if parts.hostname == "laut.fm" and parts.path.strip("/"):
        yield f"https://stream.laut.fm/{parts.path.strip('/').split('/')[0]}"
    elif parts.path in ("", "/") and not parts.query:
        # SHOUTcast: ";" asks for the stream itself instead of the status page.
        yield urlunsplit(parts._replace(path="/;"))


def probe(sid, url, budget):
    if url.startswith(("https://tingfm.net/wp-json/query/wndt_streams?",
                       "https://www.radio.cn/pc-portal/erji/radioStation.html#channel=")):
        # Resolve through the same allowlist as the browser. Never persist
        # the signed address as a correction to the permanent directory URL.
        started = time.monotonic()
        try:
            result = subprocess.run(
                ["node", "--input-type=module", "-e",
                 "import {stationPlaylist} from './web/src/station-playlists.js';"
                 "process.stdout.write(await stationPlaylist(process.argv[1]));", url],
                cwd=Path(__file__).resolve().parents[1], capture_output=True, timeout=budget, check=True)
            resolved = result.stdout.decode().strip()
            remaining = max(1, int(budget - (time.monotonic() - started)))
            r = fetch_hls(resolved, remaining)
        except (OSError, subprocess.SubprocessError):
            r = {"why": "station lookup failed", "status": "000", "type": "", "bytes": 0, "first": 0}
        return {"id": sid, "ok": r["why"] is None, **r, "fix": None, "budget": budget, "at": int(time.time())}
    if ".m3u8" in url.lower():
        r = fetch_hls(url, budget)
        return {"id": sid, "ok": r["why"] is None, **r, "fix": None, "budget": budget, "at": int(time.time())}
    r = fetch(url, budget)
    fix = None
    if r["why"] and r["why"].startswith("not audio"):
        for alt in repairs(url):
            alt_r = fetch(alt, budget)
            if not alt_r["why"]:
                r, fix = alt_r, alt
                break
    return {"id": sid, "ok": r["why"] is None, **r, "fix": fix, "budget": budget, "at": int(time.time())}


def main(catalog_path, out_path, workers="64", budget="12"):
    cat = json.load(open(catalog_path))
    f = cat["fields"]
    rows = [dict(zip(f, r)) for r in cat["rows"]]
    seen = attempts(out_path)
    todo = [r for r in rows if not any(a["ok"] for a in seen.get(r["id"], []))]
    print(f"{len(rows)} stations, probing {len(todo)} with a {budget} s budget", file=sys.stderr)
    done = ok = 0
    with open(out_path, "a") as out, ThreadPoolExecutor(int(workers)) as pool:
        futures = [pool.submit(probe, r["id"], r["url"], int(budget)) for r in todo]
        for fut in as_completed(futures):
            r = fut.result()
            out.write(json.dumps(r) + "\n")
            done += 1
            ok += r["ok"]
            if done % 500 == 0:
                out.flush()
                print(f"  {done}/{len(todo)}, {ok} play", file=sys.stderr)
    print(f"done: {ok} of {len(todo)} play", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:])
