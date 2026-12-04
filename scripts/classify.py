"""Score captured clips for music vs speech with an AudioSet classifier (AST).

Usage: python classify.py CAPTURE_JSONL CAPTURE_DIR OUT_JSONL [SEGMENT_SECONDS]

Each clip is cut into segments; every segment gets AudioSet probabilities for
music and speech. A segment counts as music when music clearly dominates.
"""

import json
import sys
from pathlib import Path

import numpy as np
import torch
from transformers import ASTFeatureExtractor, ASTForAudioClassification

MODEL = "MIT/ast-finetuned-audioset-10-10-0.4593"
RATE = 16000
SPEECH_LABELS = [
    "Speech", "Male speech, man speaking", "Female speech, woman speaking",
    "Child speech, kid speaking", "Conversation", "Narration, monologue",
]
MUSIC_LABELS = ["Music"]
SILENCE_RMS = 0.003


def main(capture_jsonl, capture_dir, out_jsonl, segment_seconds=5):
    seg = int(segment_seconds) * RATE
    fe = ASTFeatureExtractor.from_pretrained(MODEL)
    model = ASTForAudioClassification.from_pretrained(MODEL).eval()
    label2id = model.config.label2id
    speech_ids = [label2id[x] for x in SPEECH_LABELS]
    music_ids = [label2id[x] for x in MUSIC_LABELS]
    torch.set_num_threads(8)

    records = [json.loads(l) for l in open(capture_jsonl)]
    with open(out_jsonl, "w") as out:
        for i, rec in enumerate(records):
            if not rec["ok"]:
                continue
            pcm = np.load(Path(capture_dir) / f"{rec['stationuuid']}.npy")
            segments = [pcm[s:s + seg] for s in range(0, pcm.size - seg + 1, seg)]
            results = []
            batch = [s for s in segments if np.sqrt(np.mean(s ** 2)) >= SILENCE_RMS]
            n_silent = len(segments) - len(batch)
            if batch:
                inputs = fe(batch, sampling_rate=RATE, return_tensors="pt")
                with torch.no_grad():
                    probs = torch.sigmoid(model(**inputs).logits).numpy()
                for p in probs:
                    music = float(p[music_ids].max())
                    speech = float(p[speech_ids].max())
                    results.append({"music": round(music, 3), "speech": round(speech, 3)})
            rec_out = {
                "stationuuid": rec["stationuuid"], "group": rec["group"],
                "segments": results, "silent_segments": n_silent,
            }
            out.write(json.dumps(rec_out) + "\n")
            out.flush()
            print(f"[{i + 1}/{len(records)}] {rec['group']} {results}", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:])
