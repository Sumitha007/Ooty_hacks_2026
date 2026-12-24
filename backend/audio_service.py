import os
import tempfile
from pathlib import Path
from typing import Any

import librosa
import numpy as np
import onnxruntime as ort

DEFAULT_AUDIO_MODEL_DIR = (
    Path(__file__).resolve().parent.parent
    / "Ooty_hacks_2026"
    / "audio_ai"
    / "models"
    / "birdnet_v3"
    / "onnx"
)


class WildlifeAudioService:
    """Lazy-loads local BirdNET 3.0 ONNX model from disk (zero internet download)."""

    def __init__(self, model_dir: str | Path = DEFAULT_AUDIO_MODEL_DIR) -> None:
        self.model_dir = Path(model_dir)
        self.session: ort.InferenceSession | None = None
        self.labels: list[str] = []

    def load(self) -> None:
        if self.session is not None:
            return
        onnx_path = self.model_dir / "model-fp32-1486452fd754.onnx"
        labels_path = self.model_dir / "labels" / "en_us.txt"
        if not onnx_path.is_file():
            raise FileNotFoundError(f"Local ONNX model not found: {onnx_path}")
        if not labels_path.is_file():
            raise FileNotFoundError(f"Local labels file not found: {labels_path}")

        self.session = ort.InferenceSession(
            str(onnx_path),
            providers=["CPUExecutionProvider"],
        )
        self.labels = [
            line.strip()
            for line in labels_path.read_text(encoding="utf-8").splitlines()
            if line.strip()
        ]

    def analyze_audio(
        self,
        audio_bytes: bytes,
        filename: str,
        confidence_threshold: float = 0.5,
    ) -> dict[str, Any]:
        if self.session is None:
            self.load()
        assert self.session is not None

        suffix = Path(filename).suffix.lower() or ".wav"
        if suffix not in {".wav", ".mp3", ".ogg", ".flac", ".m4a"}:
            suffix = ".wav"

        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        try:
            audio, sr = librosa.load(tmp_path, sr=32000, mono=True)
            audio = audio.astype(np.float32)
            if audio.size == 0:
                raise ValueError("Uploaded audio file is empty or unreadable.")

            duration_sec = round(float(len(audio) / sr), 2)
            chunk_samples = 5 * sr  # 5-second BirdNET 3.0 window
            if len(audio) < chunk_samples:
                audio = np.pad(audio, (0, chunk_samples - len(audio)))

            segments: list[dict[str, Any]] = []
            for start in range(0, len(audio), chunk_samples):
                chunk = audio[start : start + chunk_samples]
                if len(chunk) < chunk_samples:
                    chunk = np.pad(chunk, (0, chunk_samples - len(chunk)))

                outputs = self.session.run(
                    ["predictions"],
                    {"input": chunk[np.newaxis, :]},
                )
                logits = outputs[0][0]
                probs = 1.0 / (1.0 + np.exp(-np.clip(logits, -20.0, 20.0)))
                top_idx = int(np.argmax(probs))
                conf = float(probs[top_idx])
                raw_label = self.labels[top_idx] if top_idx < len(self.labels) else f"Class {top_idx}"
                species = raw_label.split("_")[-1] if "_" in raw_label else raw_label

                segments.append(
                    {
                        "species": species,
                        "confidence": round(conf, 4),
                        "startTime": round(start / sr, 2),
                        "endTime": round((start + chunk_samples) / sr, 2),
                    }
                )

            segments.sort(key=lambda s: s["confidence"], reverse=True)
            top_segments = segments[:5]

            if not top_segments:
                top_prediction = "Unknown / Environmental Noise"
                top_confidence = 0.0
                status = "uncertain_classification"
            else:
                top_prediction = top_segments[0]["species"]
                top_confidence = top_segments[0]["confidence"]
                status = (
                    "recognized_species"
                    if top_confidence >= confidence_threshold
                    else "uncertain_classification"
                )

            return {
                "filename": Path(filename).name,
                "durationSec": duration_sec,
                "sampleRateHz": int(sr),
                "status": status,
                "topPrediction": top_prediction,
                "confidence": top_confidence,
                "confidenceThreshold": confidence_threshold,
                "segments": top_segments,
            }
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
