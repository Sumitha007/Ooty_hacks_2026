# Wildlife Audio AI – Evaluation Summary

## 1. BirdNET 3.0: Amphibian and Insect Pilot

Dataset: 59 recordings.

| Category | Recordings | Top-1 Correct | Top-1 Rate | Top-5 Correct | Top-5 Rate |
|---|---:|---:|---:|---:|---:|
| Amphibia | 22 | 20 | 90.91% | 21 | 95.45% |
| Insecta | 37 | 30 | 81.08% | 35 | 94.59% |
| **Overall** | **59** | **50** | **84.75%** | **56** | **94.92%** |

These are exact-label results from this pilot dataset.

## 2. Perch 2.0: Diverse Wildlife Evaluation

Dataset: 12 recordings across five animal groups.

| Animal group | Recordings | Top-1 Correct | Top-5 Correct |
|---|---:|---:|---:|
| Amphibia | 3 | 1 | 2 |
| Aves | 3 | 3 | 3 |
| Insecta | 3 | 1 | 1 |
| Mammalia | 2 | 0 | 0 |
| Reptilia | 1 | 0 | 0 |

The small and uneven sample sizes do not support general performance claims for these groups.

## 3. Perch 2.0: Original Mammal All-Class Evaluation

Dataset: 5 mammal recordings.

- Top-1 exact species matches: 2/5.
- Top-5 exact species matches: 2/5.
- Western Roe Deer and Domestic Cattle were identified at rank 1.
- American Bison, Axis Deer, and Blue Wildebeest were not identified in the top five.

The target species labels were present in the Perch vocabulary, but vocabulary coverage did not guarantee correct recognition.

## 4. Experimental Mammal-Specific Shortlist

Dataset: 5 mammal recordings evaluated against an experimental 11-species shortlist.

- Top-1 matches: 0/5.
- The shortlist did not reliably identify the target species.
- This experiment is exploratory and is not evidence of validated mammal identification.

This result is separate from the original all-class Perch evaluation above.

## 5. BirdNET 3.0: ESC-50 Wildlife Detection

Evaluation used a threshold of 0.20.

| Evaluation group | Recordings | Detection rate |
|---|---:|---:|
| Animal-positive | 480 | 87.92% |
| Environmental-negative | 1,280 | 4.53% |
| Human-sound-negative | 240 | 8.33% |

This is a wildlife detection experiment, not exact species classification accuracy. The negative-group rates represent detections on recordings without the target animal category.

## 6. Interpretation and Limitations

- BirdNET and Perch produce different score types. BirdNET uses sigmoid confidence scores; Perch produces raw logits. These scores are not directly comparable.
- BirdNET predictions are segment-level, while the current Perch output is recording-level.
- Shared labels between the two models indicate recording-level label overlap, not synchronized temporal agreement or independent confirmation.
- Model predictions are candidate identifications, not confirmed wildlife detections.
- Performance varies by animal group and dataset.
- Several evaluations use small pilot samples and require broader validation before generalization.

## 7. Evaluation Artifacts

Detailed prediction and evaluation files are maintained separately in the project outputs. The summary above reports separate experiments and does not combine their denominators.
