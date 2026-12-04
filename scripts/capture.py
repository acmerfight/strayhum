"""Capture a short clip and ICY metadata from each station in a sample.

Usage: python capture.py SAMPLE_JSON CAPTURE_DIR OUT_JSONL [SECONDS] [WORKERS]

Writes CAPTURE_DIR/<stationuuid>.npy (16 kHz mono float32) and one JSON line
per station with metadata findings.
"""

import io
import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import av
import numpy as np

UA = "strayhum/0.1"
RATE = 16000
CONNECT_TIMEOUT = 10
TITLE_RE = re.compile(rb"StreamTitle='(.*?)';", re.S)


def decode_to_pcm(container, max_seconds):
    resampler = av.AudioResampler(format="flt", layout="mono", rate=RATE)
    chunks, total = [], 0
    stream = container.streams.audio[0]
    for frame in container.decode(stream):
        for out in resampler.resample(frame):
            arr = out.to_ndarray().reshape(-1)
            chunks.append(arr)
            total += arr.size
        if total >= max_seconds * RATE:
            break
    return np.concatenate(chunks)[: max_seconds * RATE] if chunks else np.zeros(0, np.float32)


def read_icy(url, seconds):
    """Read raw audio for `seconds` of wall time, splitting out ICY metadata."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Icy-MetaData": "1"})
    resp = urllib.request.urlopen(req, timeout=CONNECT_TIMEOUT)
    headers = {k.lower(): v for k, v in resp.headers.items()}
    metaint = int(headers.get("icy-metaint", "0") or 0)
    audio, titles = bytearray(), []
    deadline = time.monotonic() + seconds
    # Stop early once we hold far more than the clip needs (servers often burst a buffer).
    byte_cap = 2_000_000
    try:
        while time.monotonic() < deadline and len(audio) < byte_cap:
            if metaint:
                block = resp.read(metaint)
                if not block:
                    break
                audio += block
                n = resp.read(1)
                if not n:
                    break
                meta = resp.read(n[0] * 16)
                titles += [m.decode("utf-8", "replace").strip() for m in TITLE_RE.findall(meta)]
            else:
                block = resp.read(16384)
                if not block:
                    break
                audio += block
    finally:
        resp.close()
    return headers, metaint, bytes(audio), titles


def capture(station, out_dir, seconds):
    rec = {"stationuuid": station["stationuuid"], "group": station["group"], "ok": False}
    url = station["url_resolved"]
    t0 = time.monotonic()
    try:
        if station["hls"] or ".m3u8" in url:
            rec["mode"] = "hls"
            with av.open(url, options={"rw_timeout": str(CONNECT_TIMEOUT * 1_000_000),
                                       "user_agent": UA}, timeout=CONNECT_TIMEOUT) as c:
                pcm = decode_to_pcm(c, seconds)
            rec["has_icy"], rec["titles"] = False, []
        else:
            rec["mode"] = "icy"
            headers, metaint, raw, titles = read_icy(url, seconds)
            rec["content_type"] = headers.get("content-type", "")
            rec["has_icy"] = bool(metaint)
            rec["titles"] = list(dict.fromkeys(titles))
            rec["raw_bytes"] = len(raw)
            with av.open(io.BytesIO(raw)) as c:
                pcm = decode_to_pcm(c, seconds)
        rec["seconds"] = round(pcm.size / RATE, 2)
        rec["rms"] = float(np.sqrt(np.mean(pcm ** 2))) if pcm.size else 0.0
        if pcm.size >= 5 * RATE:
            np.save(Path(out_dir) / f"{station['stationuuid']}.npy", pcm.astype(np.float32))
            rec["ok"] = True
        else:
            rec["error"] = "too little audio"
    except Exception as exc:
        rec["error"] = f"{type(exc).__name__}: {exc}"[:200]
    rec["elapsed"] = round(time.monotonic() - t0, 1)
    return rec


def main(sample_path, out_dir, out_jsonl, seconds=20, workers=16):
    stations = json.load(open(sample_path))
    Path(out_dir).mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(int(workers)) as pool, open(out_jsonl, "w") as out:
        for i, rec in enumerate(pool.map(lambda s: capture(s, out_dir, int(seconds)), stations)):
            out.write(json.dumps(rec, ensure_ascii=False) + "\n")
            out.flush()
            status = "ok" if rec["ok"] else rec.get("error", "")[:60]
            print(f"[{i + 1}/{len(stations)}] {rec['group']:5} {status}", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:])
