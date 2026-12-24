import json
from datetime import datetime
from pathlib import Path

import librosa
import numpy as np
import pandas as pd

from .birdnet_inference import predict_birdnet_segments
from .perch_inference import predict_perch_recording


def run_unified_audio_inference_v2(
    audio_path,
    birdnet_model,
    perch_model,
    output_root,
    top_k=10,
    birdnet_threshold=0.01
):
    """
    Run BirdNET 3.0 and Perch 2.0 on one audio recording.

    BirdNET:
        Segment-level predictions with sigmoid confidence.

    Perch:
        Recording-level predictions with raw logits aggregated
        across frames using maximum scores.

    Output:
        Unique directory containing JSON and CSV results.
    """
    audio_path = Path(audio_path)
    output_root = Path(output_root)

    if not audio_path.is_file():
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    if top_k < 1:
        raise ValueError("top_k must be at least 1.")

    # Load audio at the common sample rate.
    audio, sample_rate = librosa.load(
        str(audio_path),
        sr=32000,
        mono=True
    )

    audio = audio.astype(np.float32)
    duration = len(audio) / sample_rate

    # BirdNET segment-level inference.
    birdnet_predictions = predict_birdnet_segments(
        birdnet_model=birdnet_model,
        audio=audio,
        sample_rate=sample_rate,
        top_k=top_k,
        confidence_threshold=birdnet_threshold
    )

    # Perch recording-level inference.
    perch_predictions = predict_perch_recording(
        perch_model=perch_model,
        audio=audio,
        top_k=top_k
    )

    # Exact scientific-name overlap at recording level.
    birdnet_species = {
        str(item["scientific_name"]).lower().strip()
        for item in birdnet_predictions
        if item.get("scientific_name")
    }

    recording_level_overlap = []

    for prediction in perch_predictions:
        species_name = prediction["species_name"].lower().strip()

        prediction["present_in_birdnet_recording"] = (
            species_name in birdnet_species
        )

        if prediction["present_in_birdnet_recording"]:
            recording_level_overlap.append(
                prediction["species_name"]
            )

    # Result structure.
    result = {
        "schema_version": "2.0",
        "audio_file": audio_path.name,
        "duration_seconds": round(duration, 3),
        "sample_rate": sample_rate,
        "models": ["BirdNET 3.0", "Perch 2.0"],
        "birdnet_segment_predictions": birdnet_predictions,
        "perch_recording_predictions": perch_predictions,
        "recording_level_label_overlap": recording_level_overlap,
        "agreement": recording_level_overlap,
        "score_information": {
            "BirdNET": "Sigmoid confidence; segment-level score",
            "Perch": "Raw logit; recording-level maximum across frames",
            "scores_are_directly_comparable": False
        },
        "interpretation_note": (
            "Predictions are model-generated candidates, not confirmed "
            "species detections. Recording-level label overlap indicates "
            "shared species labels only; it is not synchronized temporal "
            "agreement or independent confirmation."
        )
    }

    # Create a unique output directory.
    output_root.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    run_dir = output_root / f"v2_run_{timestamp}"

    suffix = 1
    while run_dir.exists():
        run_dir = output_root / f"v2_run_{timestamp}_{suffix}"
        suffix += 1

    run_dir.mkdir(parents=True, exist_ok=False)

    # Save JSON.
    json_path = run_dir / "unified_predictions.json"

    with json_path.open("w", encoding="utf-8") as file:
        json.dump(
            result,
            file,
            indent=4,
            ensure_ascii=False
        )

    # Save CSV with distinct score types.
    birdnet_csv = pd.DataFrame([
        {
            "model": "BirdNET 3.0",
            "species_name": item["scientific_name"],
            "score_type": "sigmoid_confidence",
            "score": item["confidence"]
        }
        for item in birdnet_predictions
    ])

    perch_csv = pd.DataFrame([
        {
            "model": "Perch 2.0",
            "species_name": item["species_name"],
            "score_type": "raw_logit",
            "score": item["raw_logit"]
        }
        for item in perch_predictions
    ])

    csv_path = run_dir / "unified_predictions.csv"

    final_csv = pd.concat(
        [birdnet_csv, perch_csv],
        ignore_index=True
    )

    final_csv.to_csv(csv_path, index=False)

    print("UNIFIED AUDIO INFERENCE COMPLETED")
    print("=" * 50)
    print("Audio:", audio_path.name)
    print("Duration:", round(duration, 2), "seconds")
    print("BirdNET predictions:", len(birdnet_predictions))
    print("Perch predictions:", len(perch_predictions))
    print("Recording-level label overlap:", recording_level_overlap)
    print("\\nSaved files:")
    print(json_path)
    print(csv_path)

    return result
