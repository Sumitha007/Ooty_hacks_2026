import numpy as np


def predict_perch_recording(perch_model, audio, top_k=10):
    """
    Generate recording-level Perch 2.0 predictions.

    Perch returns frame-wise logits. We aggregate them using
    the maximum score across frames for each class.

    Scores are raw logits, not calibrated probabilities.
    """
    if top_k < 1:
        raise ValueError("top_k must be at least 1.")

    audio = np.asarray(audio, dtype=np.float32)

    if audio.ndim != 1 or audio.size == 0:
        raise ValueError("Audio must be a non-empty mono waveform.")

    output = perch_model.embed(audio)

    labels = [
        str(label)
        for label in perch_model.class_list["labels"].classes
    ]

    frame_logits = np.asarray(
        output.logits["label"]
    ).reshape(-1, len(labels))

    recording_scores = np.max(frame_logits, axis=0)

    limit = min(top_k, len(labels))
    top_indices = np.argsort(recording_scores)[::-1][:limit]

    predictions = [
        {
            "species_name": labels[int(index)],
            "raw_logit": float(recording_scores[index])
        }
        for index in top_indices
    ]

    return predictions
