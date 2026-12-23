import numpy as np


def predict_birdnet_segments(
    birdnet_model,
    audio,
    sample_rate=32000,
    top_k=10,
    confidence_threshold=0.01
):
    """
    Generate BirdNET 3.0 segment-level predictions.

    Confidence values are BirdNET sigmoid confidence scores.
    """
    if top_k < 1:
        raise ValueError("top_k must be at least 1.")

    if not 0.0 <= confidence_threshold <= 1.0:
        raise ValueError("confidence_threshold must be between 0 and 1.")

    audio = np.asarray(audio, dtype=np.float32)

    if audio.ndim != 1 or audio.size == 0:
        raise ValueError("Audio must be a non-empty mono waveform.")

    result = birdnet_model.predict_arrays(
        (audio, sample_rate),
        top_k=top_k,
        default_confidence_threshold=0.0,
        device="CPU"
    )

    predictions_df = result.to_dataframe()

    predictions_df = predictions_df[
        predictions_df["confidence"] >= confidence_threshold
    ].copy()

    predictions_df["scientific_name"] = (
        predictions_df["species_name"]
        .str.split("_")
        .str[0]
        .str.strip()
    )

    predictions_df["common_name"] = (
        predictions_df["species_name"]
        .str.split("_", n=1)
        .str[-1]
        .str.strip()
    )

    columns = [
        "start_time",
        "end_time",
        "scientific_name",
        "common_name",
        "confidence"
    ]

    return predictions_df[columns].to_dict(orient="records")
