# Wildlife Audio AI – Echoes of the Wild

An AI-powered wildlife audio analysis module developed for Ooty Hacks 2026 – Mission 02: Echoes of the Wild.

## 1. Project Overview

This module integrates two pretrained audio AI models:
- BirdNET 3.0: segment-level predictions with sigmoid confidence scores.
- Perch 2.0: recording-level predictions using raw logits aggregated across audio frames.

The unified pipeline combines their outputs and identifies shared scientific-name labels at recording level.
No model is trained from scratch.

## 2. Architecture

Wildlife audio recording → Audio preprocessing (32 kHz, mono) → BirdNET 3.0 and Perch 2.0 → Predictions → Recording-level label overlap → JSON and CSV exports.

## 3. Technology Stack

| Component | Technology |
|---|---|
| Language | Python |
| Audio processing | Librosa, NumPy, SoundFile |
| Bird classification | BirdNET 3.0 |
| Acoustic classification | Perch 2.0 |
| Data processing | Pandas |
| Inference runtime | ONNX Runtime |
| Development | Google Colab |

## 4. Project Structure

- notebooks/: development notebooks
- src/birdnet_inference.py: BirdNET inference
- src/perch_inference.py: Perch inference
- src/unified_audio_pipeline.py: combined inference
- reports/: evaluation summaries and detailed results
- requirements.txt: Python dependencies

## 5. Inference Modules

### BirdNET 3.0
- Processes mono audio at 32 kHz.
- Generates segment-level predictions with start and end times.
- Returns scientific names, common names and sigmoid confidence scores.
- Applies a configurable confidence threshold.

### Perch 2.0
- Extracts frame-wise classification logits.
- Aggregates scores using maximum values across frames.
- Returns top-k species candidates with raw logits.
- Raw logits are not calibrated probabilities.

### Unified Pipeline
- Runs both inference modules.
- Calculates exact scientific-name overlap.
- Preserves the different score types.
- Exports timestamped JSON and CSV files.
- Avoids overwriting previous inference runs.

## 6. Evaluation Results

These are separate experiments and must not be interpreted as one combined benchmark.

### BirdNET 3.0 – Amphibian and Insect Pilot
- Dataset: 59 recordings.
- Top-1 exact-label accuracy: 50/59 (84.75%).
- Top-5 exact-label accuracy: 56/59 (94.92%).

### Perch 2.0 – Diverse Wildlife Evaluation

| Animal group | Recordings | Top-1 correct |
|---|---:|---:|
| Amphibia | 3 | 1 |
| Aves | 3 | 3 |
| Insecta | 3 | 1 |
| Mammalia | 2 | 0 |
| Reptilia | 1 | 0 |

### Perch 2.0 – Original Mammal Evaluation
- Dataset: 5 recordings.
- Top-1 exact matches: 2/5.
- Top-5 exact matches: 2/5.

### Experimental Mammal-Specific Shortlist
- Dataset: 5 recordings.
- Top-1 exact matches: 0/5.
- This shortlist is exploratory and not validated for reliable mammal identification.

### BirdNET 3.0 – ESC-50 Wildlife Detection
At a threshold of 0.20:
- Animal-positive detection rate: 87.92%.
- Environmental-negative detection rate: 4.53%.
- Human-sound-negative detection rate: 8.33%.

This is a detection experiment, not exact species classification accuracy.
See reports/evaluation_summary.md for further details.

## 7. Output Format

The unified pipeline generates unified_predictions.json and unified_predictions.csv.

CSV columns: model, species_name, score_type, score.
BirdNET uses sigmoid confidence; Perch uses raw logits.

## 8. Limitations
- Predictions are candidate identifications, not confirmed wildlife detections.
- BirdNET and Perch scores are not directly comparable.
- BirdNET predictions are segment-level; Perch predictions are recording-level.
- Recording-level label overlap is not synchronized temporal agreement or independent confirmation.
- Performance varies across animal groups and datasets.
- Small pilot datasets do not establish general performance.
- Mammal-specific identification requires further validation.

## 9. Responsible Use

This module is intended as an AI-assisted wildlife acoustic analysis tool. Predictions should support ecological investigation and should not replace expert species verification.

## 10. Development Notebooks

The notebooks directory preserves the development workflow. The latest implementation and experiments are documented in Audio-ai.ipynb.

---

**Project:** Ooty Hacks 2026
**Mission:** Mission 02 – Echoes of the Wild
**Module:** Wildlife Audio AI
