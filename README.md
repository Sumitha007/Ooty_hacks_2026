---
license: apache-2.0
---

# Wildlife Species Classification with SpeciesNet

An automated wildlife detection and species classification project powered by **Google SpeciesNet** and **MegaDetector**. This project runs the pre-trained ensemble model locally on camera-trap images, visualizes detections in an HTML report, and provides a helper script to flag blank, unrecognized, or low-confidence detections as `unknown species`.

---

## Project Structure

```text
speciesnet_model/
├── eccv_18_all_images_sm/                                                          # Full camera-trap dataset (57,864 images, ~6.1 GB)
├── test_sample/                                                                    # Small subset (15 images, ~1.6 MB) for quick CPU testing
├── visualized_output/                                                              # 15 annotated images with bounding boxes and index.html preview (~1.6 MB)
├── check_animals.py                                                                # Helper script to parse JSON results & output "unknown species"
├── test_predictions.json                                                           # Sample prediction output from running on test_sample/ (model v4.0.3a)
├── info.json                                                                       # Local SpeciesNet v4.0.3b (full_image) model metadata
├── full_image_88545560_22x8_v12_epoch_00153.pt                                     # Local SpeciesNet classifier weights (~214 MB)
├── full_image_88545560_22x8_v12_epoch_00153.labels.20260609.txt                    # Classifier label list (2,498 labels)
├── https___github.com_agentmorris_MegaDetector_releases_download_v5.0_md_v5a.0.1.pt # MegaDetector v5a.0.1 weights (~268 MB)
├── taxonomy_release.20260609.txt                                                   # Taxonomy release file (3,538 entries)
├── geofence_release.20260609.json                                                  # Geofencing rules (~6.0 MB)
└── README.md
```

---

## Prerequisites

- **Python** `>=3.9, <3.15` (verified with `Python 3.10.0`)
- **pip** (Python package manager)
- *(Optional)* NVIDIA GPU with CUDA drivers for faster inference on `eccv_18_all_images_sm/`

---

## 1. Setup & Installation

Open your terminal (PowerShell on Windows) inside the `speciesnet_model` folder and run:

```powershell
# Install SpeciesNet (includes MegaDetector automatically)
pip install speciesnet

# Install MegaDetector visualization utilities (for HTML previews)
pip install megadetector-utils
```

Verified installed package versions in this environment:

| Package | Version |
| --- | --- |
| `speciesnet` | `5.0.6` |
| `megadetector-utils` | `10.0.29` |
| `kagglehub` | `1.0.2` |
| `onnx2torch` | `1.5.15` |
| `torch` | `2.14.1` (`2.14.1+cpu`) |
| `torchvision` | `0.29.2` |

Verify the installation:

```powershell
python -m speciesnet.scripts.run_model --help
```

> **Notes:**
> - On Windows, you may see harmless `FutureWarning` (`grpcio < 1.83.0`) and `UserWarning` (`pkg_resources is deprecated`) messages when importing `speciesnet`.
> - By default (`--model kaggle:google/speciesnet/pyTorch/v4.0.3a/1`), the first run downloads the pre-trained **v4.0.3a** crop classifier and MegaDetector weights into your local cache at `C:\Users\<YourUsername>\.cache\kagglehub\`. No manual training is required.
> - This folder also contains local **v4.0.3b** (`full_image`) model files described in `info.json`. You can use them directly by passing `--model "."`.

---

## 2. Running the Model

All commands below should be run from the `speciesnet_model` folder.

### A. Quick Test on `test_sample/` (Recommended)

Running on the 15-image sample folder finishes in under a minute on CPU:

```powershell
python -m speciesnet.scripts.run_model --folders ".\test_sample" --predictions_json "test_predictions.json"
```

To use the local `v4.0.3b` (`full_image`) model files in this folder instead of the default Kaggle `v4.0.3a` model:

```powershell
python -m speciesnet.scripts.run_model --folders ".\test_sample" --predictions_json "test_predictions.json" --model "."
```

Optional country filtering (ISO 3166-1 alpha-3 format): add `--country IND` for India, or `--country USA` for North American camera-trap datasets like `eccv_18_all_images_sm`. Leaving out `--country` allows the model to recognize its global set of species.

### B. Full Run on `eccv_18_all_images_sm/`

To run on the full 57,864-image dataset:

```powershell
python -m speciesnet.scripts.run_model --folders ".\eccv_18_all_images_sm" --predictions_json "predictions.json"
```

> **Note on runtime:** Running on tens of thousands of images on CPU takes many hours. You can press `Ctrl + C` at any time to pause—SpeciesNet saves progress to `predictions.json`, and re-running the same command resumes where it left off (only instances not already in the output JSON are processed unless `--ignore_existing_predictions` is passed).

### Useful `run_model` Flags

| Flag | Description |
| --- | --- |
| `--model` | SpeciesNet model to load (default: `kaggle:google/speciesnet/pyTorch/v4.0.3a/1`, or `"."` for local folder) |
| `--country` | ISO 3166-1 alpha-3 country code for geofencing (e.g., `IND`, `USA`, `AUS`) |
| `--admin1_region` | First-level administrative division (ISO 3166-2, e.g., `CA`) |
| `--batch_size` | Batch size for classifier inference (default: `8`) |
| `--detector_only` | Run only the MegaDetector object detector |
| `--classifier_only` | Run only the species classifier |
| `--ensemble_only` | Run only the ensemble component |
| `--nogeofence` | Disable geofencing during ensemble prediction |
| `--ignore_existing_predictions` | Ignore existing predictions in `--predictions_json` and reprocess all images |
| `--bypass_prompts` | Bypass confirmation prompts for model files |

---

## 3. Clean Output with `unknown species` Fallback

SpeciesNet outputs semicolon-separated taxonomy strings (e.g., `9212982e-8a58-4775-a6ac-e9a43110d8f5;mammalia;carnivora;felidae;felis;catus;domestic cat`).

Run `check_animals.py` to inspect `test_predictions.json` and automatically flag blank, unknown, missing, or low-confidence (`< 0.5`) detections as `unknown species`:

```powershell
python check_animals.py
```

Current `check_animals.py` output on the included `test_predictions.json`:

```text
C:/Users/HARRISH P/Downloads/test_sample/5a2e14a8-23d2-11e8-a6a3-ec086b02610b.jpg -> unknown species
C:/Users/HARRISH P/Downloads/test_sample/5a2e14a9-23d2-11e8-a6a3-ec086b02610b.jpg -> 9212982e-8a58-4775-a6ac-e9a43110d8f5;mammalia;carnivora;felidae;felis;catus;domestic cat
...
C:/Users/HARRISH P/Downloads/test_sample/5a2e14bb-23d2-11e8-a6a3-ec086b02610b.jpg -> unknown species
...
```

*(4 of the 15 sample images are flagged as `unknown species` because they have no detections or no `processed_classification` entry; the remaining 11 print the full lowercase taxonomy label.)*

If you prefer short common names with confidence percentages (e.g., `5a2e14a9-...jpg -> domestic cat (92%)`), you can use this alternative script:

```python
import json
import os

with open("test_predictions.json", "r") as f:
    data = json.load(f)

for item in data["predictions"]:
    filename = os.path.basename(item["filepath"])
    detections = item.get("detections", [])

    if not detections:
        print(f"{filename} -> unknown species")
        continue

    top = detections[0]
    processed = top.get("processed_classification", {})
    full_label = processed.get("class", "unknown")
    score = processed.get("score", 0.0)
    common_name = full_label.split(";")[-1].strip().lower()

    if "unknown" in common_name or "blank" in common_name or score < 0.5:
        print(f"{filename} -> unknown species")
    else:
        print(f"{filename} -> {common_name} ({score:.0%})")
```

---

## 4. Visualizing Results (`visualized_output/`)

To generate (or regenerate) annotated images with bounding boxes and labels along with a browser-ready `index.html` preview:

```powershell
python -m megadetector.visualization.visualize_detector_output "test_predictions.json" "visualized_output" --html_output_file "visualized_output\index.html"
```

Useful optional flags:

- `--confidence 0.15` — minimum detection confidence threshold for drawing bounding boxes (default: `0.15`)
- `--classification_confidence 0.3` — minimum classification confidence threshold for rendering labels (default: `0.3`)
- `--detections_only` — render only images with above-threshold detections
- `--open_html_output_file` — open `index.html` automatically when finished
- `--images_dir <dir>` — override root directory if JSON contains relative image paths

To view the existing report directly in your browser (Windows PowerShell):

```powershell
Start-Process "visualized_output\index.html"
```

*(Note: the existing `test_predictions.json` and `visualized_output/index.html` were generated when `test_sample/` was located at `C:/Users/HARRISH P/Downloads/test_sample/`. Re-running steps 2A and 4 inside `speciesnet_model/` will refresh those paths.)*

---

## 5. (Optional) Enabling GPU Acceleration

Check if SpeciesNet detects your NVIDIA GPU:

```powershell
python -m speciesnet.scripts.gpu_test
```

Currently, this environment reports:

```text
Torch version: 2.14.1+cpu
CUDA available (according to PyTorch): False
No GPUs reported by PyTorch
```

If it runs on CPU despite having an NVIDIA GPU on Windows, reinstall PyTorch with CUDA support:

```powershell
pip install torch torchvision --upgrade --force-reinstall --index-url https://download.pytorch.org/whl/cu118
```

---

## Before Pushing to GitHub

GitHub blocks individual files over **100 MB** and slows down on large repositories. This folder currently has no `.git` repository or `.gitignore` initialized. Add a `.gitignore` file before committing to exclude the large dataset and `.pt` model weight files (while keeping `test_sample/`, `visualized_output/`, `check_animals.py`, and `test_predictions.json`):

```gitignore
# Full camera-trap dataset (~6.1 GB, 57,864 images)
eccv_18_all_images_sm/

# Large model weight files (> 100 MB each)
*.pt

# Optional full-dataset prediction output
predictions.json
```

---

## References & Credits

- [SpeciesNet / CameraTrapAI on GitHub](https://github.com/google/cameratrapai)
- [SpeciesNet on PyPI](https://pypi.org/project/speciesnet/)
- [SpeciesNet on Kaggle](https://www.kaggle.com/models/google/speciesnet)
- MegaDetector object detection framework
- **Citation:** Gadot T, Istrate Ș, Kim H, Morris D, Beery S, Birch T, Ahumada J. *To crop or not to crop: Comparing whole-image and cropped classification on a large dataset of camera trap images.* IET Computer Vision, 2024.
