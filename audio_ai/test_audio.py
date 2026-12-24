import argparse
import csv
import json
import os
from pathlib import Path

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")


def main():
    import numpy as np
    import librosa
    import tensorflow as tf
    import birdnet

    parser = argparse.ArgumentParser(
        description="Test BirdNET 3.0 and Perch 2.0 on an audio file and optionally check accuracy."
    )
    parser.add_argument("audio_path", help="Path to audio file (.mp3, .wav, .ogg, etc.)")
    parser.add_argument(
        "--expected",
        default=None,
        help='Optional ground-truth scientific name (e.g., "Nyctibius maculosus")',
    )
    parser.add_argument(
        "--min_bn_conf",
        type=float,
        default=0.5,
        help="Minimum BirdNET 3.0 confidence to accept a species (default: 0.5)",
    )
    parser.add_argument(
        "--min_perch_logit",
        type=float,
        default=8.0,
        help="Minimum Perch 2.0 raw logit to accept a species (default: 8.0)",
    )
    parser.add_argument(
        "--json-out",
        default=None,
        help="Optional path to save structured JSON output for multimodal fusion.",
    )
    args = parser.parse_args()

    audio_path = args.audio_path
    expected = args.expected.strip().lower() if args.expected else None
    repo_root = Path(__file__).resolve().parent.parent

    print(f"=== Testing: {audio_path} ===")
    audio, sr = librosa.load(audio_path, sr=32000, mono=True)
    audio = audio.astype(np.float32)
    if audio.size == 0:
        print("Audio is empty.")
        print("\n=== Final Result ===")
        print("unknown species")
        if args.json_out:
            out_path = Path(args.json_out)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(
                json.dumps(
                    {
                        "audio_file": str(audio_path),
                        "duration_seconds": 0.0,
                        "sample_rate": sr,
                        "birdnet_top": [],
                        "perch_top": [],
                        "birdnet_accepted": [],
                        "perch_accepted": [],
                        "shared_labels": [],
                        "final_label": "unknown species",
                        "final_source": "none",
                    },
                    indent=2,
                ),
                encoding="utf-8",
            )
        return
    duration = len(audio) / sr
    print(f"Duration: {duration:.2f}s | Sample rate: {sr} Hz")
    if expected:
        print(f"Expected species: {args.expected}")
    print()

    # --- 1. BirdNET 3.0 (segment-level sigmoid confidence) ---
    print("=== BirdNET 3.0 (top 10 segment detections) ===")
    bn_model = birdnet.load("acoustic", "3.0", "onnx")
    bn_res = bn_model.predict_arrays(
        (audio, sr),
        top_k=10,
        default_confidence_threshold=0.05,
        device="CPU",
    )
    bn_all = bn_res.to_dataframe().sort_values("confidence", ascending=False)
    bn_top = bn_all.head(10)
    if bn_top.empty:
        print("No BirdNET detections above threshold 0.05.")
    else:
        for _, row in bn_top.iterrows():
            print(
                f"  {row['start_time']:5.1f}s - {row['end_time']:5.1f}s | "
                f"{row['species_name']} | conf={row['confidence']:.3f}"
            )

    # --- 2. Perch 2.0 (recording-level max raw logit across 5-second windows) ---
    print("\n=== Perch 2.0 (top 5 recording-level raw logits) ===")
    perch_dir = repo_root / "audio_ai" / "models" / "perch_v2"
    perch_model = tf.saved_model.load(str(perch_dir))
    serve = perch_model.signatures["serving_default"]

    with (perch_dir / "assets" / "labels.csv").open(encoding="utf-8") as f:
        labels = [next(iter(r.values())).strip() for r in csv.DictReader(f)]

    win = 5 * sr
    chunks = []
    for start in range(0, len(audio), win):
        seg = audio[start:start + win]
        if len(seg) < win:
            seg = np.pad(seg, (0, win - len(seg)))
        chunks.append(seg)

    logits_list = []
    for seg in chunks:
        out = serve(inputs=tf.constant(seg[np.newaxis, :]))
        logits_list.append(out["label"].numpy()[0])
    max_logits = np.max(np.stack(logits_list, axis=0), axis=0)

    ranking = np.argsort(max_logits)[::-1]
    for rank, idx in enumerate(ranking[:5], 1):
        print(f"  {rank}. {labels[idx]} | raw_logit={max_logits[idx]:.3f}")

    # --- 3. Final decision with "unknown species" fallback ---
    bn_best = {}
    for _, row in bn_all.iterrows():
        sci = str(row["species_name"]).split("_")[0].strip().lower()
        conf = float(row["confidence"])
        if sci not in bn_best or conf > bn_best[sci]:
            bn_best[sci] = conf
    bn_ranked = sorted(bn_best.items(), key=lambda x: x[1], reverse=True)

    bn_accepted = [
        (sci, conf)
        for sci, conf in bn_ranked
        if conf >= args.min_bn_conf and "unknown" not in sci and "blank" not in sci
    ]
    perch_accepted = [
        (labels[idx].strip(), float(max_logits[idx]))
        for idx in ranking[:5]
        if float(max_logits[idx]) >= args.min_perch_logit
        and "unknown" not in labels[idx].lower()
        and "blank" not in labels[idx].lower()
    ]

    bn_set = {sci for sci, _ in bn_accepted}
    shared = [(lbl, logit) for lbl, logit in perch_accepted if lbl.lower() in bn_set]

    print("\n=== Final Result ===")
    if shared:
        best_lbl, best_logit = shared[0]
        final_label = best_lbl.lower()
        final_source = "birdnet+perch"
        print(
            f"{best_lbl} (matched by both BirdNET 3.0 "
            f"[conf={bn_best[best_lbl.lower()]:.3f}] and Perch 2.0 "
            f"[raw_logit={best_logit:.3f}])"
        )
    elif bn_accepted:
        best_sci, best_conf = bn_accepted[0]
        final_label = best_sci
        final_source = "birdnet_v3"
        print(f"{best_sci} (BirdNET 3.0, conf={best_conf:.3f})")
    elif perch_accepted:
        best_lbl, best_logit = perch_accepted[0]
        final_label = best_lbl.lower()
        final_source = "perch_v2"
        print(f"{best_lbl} (Perch 2.0, raw_logit={best_logit:.3f})")
    else:
        final_label = "unknown species"
        final_source = "none"
        print("unknown species")

    if args.json_out:
        out_path = Path(args.json_out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "audio_file": str(audio_path),
            "duration_seconds": round(duration, 3),
            "sample_rate": sr,
            "birdnet_top": [
                {"scientific_name": sci, "confidence": round(conf, 4)}
                for sci, conf in bn_ranked[:5]
            ],
            "perch_top": [
                {"scientific_name": labels[idx].strip().lower(), "raw_logit": round(float(max_logits[idx]), 4)}
                for idx in ranking[:5]
            ],
            "birdnet_accepted": [
                {"scientific_name": sci, "confidence": round(conf, 4)}
                for sci, conf in bn_accepted
            ],
            "perch_accepted": [
                {"scientific_name": lbl.lower(), "raw_logit": round(logit, 4)}
                for lbl, logit in perch_accepted
            ],
            "shared_labels": [lbl.lower() for lbl, _ in shared],
            "final_label": final_label,
            "final_source": final_source,
        }
        out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    # --- 4. Optional accuracy check against --expected ---
    if expected:
        print(f"\n=== Accuracy Check (Ground Truth: {args.expected}) ===")

        bn_rank = next((i for i, (s, _) in enumerate(bn_ranked, 1) if s == expected), None)
        bn_conf = bn_best.get(expected)
        bn_top1_label = bn_ranked[0][0] if bn_ranked else "unknown species"

        print("BirdNET 3.0:")
        print(f"  Top-1 predicted : {bn_top1_label}")
        print(f"  Target rank     : {bn_rank if bn_rank is not None else 'Not detected (>= 0.05)'}")
        print(f"  Target conf     : {f'{bn_conf:.3f} ({bn_conf:.1%})' if bn_conf is not None else 'N/A'}")
        print(f"  Top-1 match     : {'YES (100%)' if bn_rank == 1 else 'NO (0%)'}")
        print(f"  Top-5 match     : {'YES (100%)' if bn_rank is not None and bn_rank <= 5 else 'NO (0%)'}")

        # Perch recording-level rank across all 14,795 classes
        perch_lower = [lbl.lower() for lbl in labels]
        p_match_idx = next((i for i, lbl in enumerate(perch_lower) if lbl == expected), None)
        if p_match_idx is None:
            print("Perch 2.0:")
            print("  Target in model labels: NO")
        else:
            p_rank = int(np.where(ranking == p_match_idx)[0][0]) + 1
            p_logit = float(max_logits[p_match_idx])
            print("Perch 2.0:")
            print(f"  Top-1 predicted : {labels[ranking[0]]}")
            print(f"  Target rank     : #{p_rank} / {len(labels)}")
            print(f"  Target raw_logit: {p_logit:.3f}")
            print(f"  Top-1 match     : {'YES (100%)' if p_rank == 1 else 'NO (0%)'}")
            print(f"  Top-5 match     : {'YES (100%)' if p_rank <= 5 else 'NO (0%)'}")


if __name__ == "__main__":
    main()
