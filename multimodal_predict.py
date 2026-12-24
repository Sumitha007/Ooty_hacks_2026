"""
Multimodal Wildlife Classifier (Late Fusion)

Combines:
  - Image models: Google SpeciesNet + MegaDetector (runs in the speciesnet Python env)
  - Audio models: BirdNET 3.0 + Perch 2.0 (runs in audio_ai/.venv)

Because the image and audio stacks use different Python environments and different
score scales (probabilities, sigmoid confidences, and raw logits), each modality
applies its own threshold first and then merges accepted species by lowercase
scientific name.

Handles all 5 fusion outcomes cleanly:
  1. image+audio          -> Both modalities classified and agree on the same species.
  2. image_only           -> Image classified; audio missing, empty, or "unknown species".
  3. audio_only           -> Audio classified; image missing, blank, or "unknown species".
  4. image+audio_conflict -> Image and audio both classified different species (reports BOTH).
  5. none                 -> Neither modality met threshold -> "unknown species".

Usage examples:
  # Both image and audio:
  python multimodal_predict.py --image "test_sample/5a2e14a9-23d2-11e8-a6a3-ec086b02610b.jpg" --audio "XC26 - Andean Potoo - Nyctibius maculosus.mp3"

  # Reuse an existing SpeciesNet JSON + run audio:
  python multimodal_predict.py --image-json "test_predictions.json" --image-name "5a2e14a9-23d2-11e8-a6a3-ec086b02610b.jpg" --audio "XC26 - Andean Potoo - Nyctibius maculosus.mp3"

  # Single-modality fallback (image only or audio only):
  python multimodal_predict.py --audio "XC26 - Andean Potoo - Nyctibius maculosus.mp3"
  python multimodal_predict.py --image "test_sample/5a2e14a9-23d2-11e8-a6a3-ec086b02610b.jpg"
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent


def _python_has_module(py_exe: str, module_name: str) -> bool:
    try:
        res = subprocess.run(
            [py_exe, "-c", f"import importlib.util, sys; sys.exit(0 if importlib.util.find_spec('{module_name}') else 1)"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=10,
        )
        return res.returncode == 0
    except (OSError, subprocess.SubprocessError):
        return False


def find_image_python(explicit: str | None) -> str:
    if explicit:
        return explicit

    candidates = [sys.executable]
    local_programs = Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "Python"
    if local_programs.is_dir():
        for folder in sorted(local_programs.glob("Python*")):
            exe = folder / "python.exe"
            if exe.is_file():
                candidates.append(str(exe))
    for name in ("python", "python3"):
        found = shutil.which(name)
        if found:
            candidates.append(found)

    seen = set()
    for exe in candidates:
        if exe in seen:
            continue
        seen.add(exe)
        if _python_has_module(exe, "speciesnet"):
            return exe

    raise RuntimeError(
        "Could not find a Python environment with 'speciesnet' installed. "
        "Pass --image-python <path_to_python>."
    )


def find_audio_python(explicit: str | None) -> str:
    if explicit:
        return explicit

    candidates = [
        REPO_ROOT / "audio_ai" / ".venv" / "Scripts" / "python.exe",
        REPO_ROOT / "audio_ai" / ".venv" / "bin" / "python",
        Path(sys.executable),
    ]
    for path in candidates:
        if path.is_file() and _python_has_module(str(path), "birdnet"):
            return str(path)

    raise RuntimeError(
        "Could not find a Python environment with 'birdnet' installed. "
        "Pass --audio-python <path_to_python>."
    )


def parse_speciesnet_label(full_label: str) -> tuple[str, str]:
    """
    Convert a SpeciesNet semicolon-separated taxonomy string into
    (scientific_or_taxon_name, common_name), both lowercase.

    Example:
      'uuid;mammalia;carnivora;felidae;felis;catus;domestic cat'
        -> ('felis catus', 'domestic cat')
    """
    parts = [p.strip().lower() for p in full_label.split(";")]
    common_name = parts[-1] if parts else "unknown"
    genus = parts[4] if len(parts) > 4 else ""
    species = parts[5] if len(parts) > 5 else ""

    if genus and species:
        return f"{genus} {species}", common_name
    if genus:
        return genus, common_name
    return common_name, common_name


def extract_image_result(pred_item: dict, min_image_conf: float) -> dict:
    filepath = pred_item.get("filepath", "")
    detections = pred_item.get("detections", [])

    if not detections:
        return {
            "filepath": filepath,
            "model_version": pred_item.get("model_version"),
            "status": "unknown species",
            "accepted": False,
            "scientific_name": None,
            "common_name": None,
            "raw_label": None,
            "score": 0.0,
        }

    top = detections[0]
    processed = top.get("processed_classification", {})
    full_label = processed.get("class", "unknown")
    score = float(processed.get("score", 0.0))
    sci_name, common_name = parse_speciesnet_label(full_label)

    if (
        not processed
        or "unknown" in sci_name
        or "blank" in sci_name
        or "unknown" in common_name
        or "blank" in common_name
        or score < min_image_conf
    ):
        return {
            "filepath": filepath,
            "model_version": pred_item.get("model_version"),
            "status": "unknown species",
            "accepted": False,
            "scientific_name": sci_name if processed else None,
            "common_name": common_name if processed else None,
            "raw_label": full_label if processed else None,
            "score": round(score, 4),
        }

    return {
        "filepath": filepath,
        "model_version": pred_item.get("model_version"),
        "status": sci_name,
        "accepted": True,
        "scientific_name": sci_name,
        "common_name": common_name,
        "raw_label": full_label,
        "score": round(score, 4),
    }


def run_image_inference(
    image_path: str,
    image_python: str | None,
    min_image_conf: float,
    model: str | None,
    country: str | None,
) -> dict:
    py_exe = find_image_python(image_python)
    img = Path(image_path).resolve()
    if not img.is_file():
        raise FileNotFoundError(f"Image file not found: {img}")

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_json = Path(tmp_dir) / "speciesnet_out.json"
        cmd = [
            py_exe,
            "-m",
            "speciesnet.scripts.run_model",
            "--filepaths",
            str(img),
            "--predictions_json",
            str(tmp_json),
            "--noprogress_bars",
        ]
        if model:
            cmd.extend(["--model", model])
        if country:
            cmd.extend(["--country", country])

        print(f"[Image] Running SpeciesNet via {py_exe} ...")
        res = subprocess.run(cmd, cwd=str(REPO_ROOT))
        if res.returncode != 0 or not tmp_json.is_file():
            raise RuntimeError(f"SpeciesNet failed (exit code {res.returncode}).")

        data = json.loads(tmp_json.read_text(encoding="utf-8"))
        preds = data.get("predictions", [])
        if not preds:
            return extract_image_result({"filepath": str(img), "detections": []}, min_image_conf)
        return extract_image_result(preds[0], min_image_conf)


def load_image_from_json(json_path: str, image_name: str | None, min_image_conf: float) -> dict:
    data = json.loads(Path(json_path).read_text(encoding="utf-8"))
    preds = data.get("predictions", [])
    if not preds:
        raise ValueError(f"No predictions found in {json_path}")

    if image_name:
        target = image_name.lower()
        for item in preds:
            fp = item.get("filepath", "")
            if Path(fp).name.lower() == target or target in fp.lower():
                return extract_image_result(item, min_image_conf)
        raise ValueError(f"Image '{image_name}' not found in {json_path}")

    return extract_image_result(preds[0], min_image_conf)


def run_audio_inference(
    audio_path: str,
    audio_python: str | None,
    min_bn_conf: float,
    min_perch_logit: float,
) -> dict:
    py_exe = find_audio_python(audio_python)
    aud = Path(audio_path).resolve()
    if not aud.is_file():
        raise FileNotFoundError(f"Audio file not found: {aud}")

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_json = Path(tmp_dir) / "audio_out.json"
        cmd = [
            py_exe,
            str(REPO_ROOT / "audio_ai" / "test_audio.py"),
            str(aud),
            "--min_bn_conf",
            str(min_bn_conf),
            "--min_perch_logit",
            str(min_perch_logit),
            "--json-out",
            str(tmp_json),
        ]
        print(f"[Audio] Running BirdNET 3.0 + Perch 2.0 via {py_exe} ...")
        res = subprocess.run(cmd, cwd=str(REPO_ROOT))
        if res.returncode != 0 or not tmp_json.is_file():
            raise RuntimeError(f"Audio inference failed (exit code {res.returncode}).")

        return json.loads(tmp_json.read_text(encoding="utf-8"))


def fuse_predictions(image_res: dict | None, audio_res: dict | None) -> dict:
    img_label = image_res["scientific_name"] if (image_res and image_res.get("accepted")) else None
    aud_accepted = []
    if audio_res:
        for item in audio_res.get("birdnet_accepted", []):
            sci = item["scientific_name"].strip().lower()
            if sci not in aud_accepted:
                aud_accepted.append(sci)
        for item in audio_res.get("perch_accepted", []):
            sci = item["scientific_name"].strip().lower()
            if sci not in aud_accepted:
                aud_accepted.append(sci)

    aud_primary = None
    if audio_res and audio_res.get("final_label") not in (None, "", "unknown species"):
        aud_primary = audio_res["final_label"].strip().lower()

    if img_label and aud_accepted:
        if img_label in aud_accepted:
            return {
                "fusion_status": "image+audio",
                "final_species": [img_label],
                "summary": img_label,
                "note": "Both image and audio models agree on the same species.",
            }
        return {
            "fusion_status": "image+audio_conflict",
            "final_species": [img_label, aud_primary or aud_accepted[0]],
            "summary": f"{img_label} (image) + {aud_primary or aud_accepted[0]} (audio)",
            "note": (
                "Image and audio detected different species. Both are preserved "
                "because two animals can be present in the same scene (e.g., mammal "
                "at camera while a bird calls nearby)."
            ),
        }

    if img_label:
        return {
            "fusion_status": "image_only",
            "final_species": [img_label],
            "summary": img_label,
            "note": "Classified from image; audio was missing, silent, or unknown species.",
        }

    if aud_primary:
        return {
            "fusion_status": "audio_only",
            "final_species": [aud_primary],
            "summary": aud_primary,
            "note": "Classified from audio; image was missing, blank, or unknown species.",
        }

    return {
        "fusion_status": "none",
        "final_species": [],
        "summary": "unknown species",
        "note": "Neither image nor audio met its confidence threshold.",
    }


def main():
    parser = argparse.ArgumentParser(
        description="Multimodal wildlife classifier combining SpeciesNet/MegaDetector (image) with BirdNET 3.0 + Perch 2.0 (audio)."
    )
    parser.add_argument("--image", default=None, help="Path to a camera-trap image.")
    parser.add_argument(
        "--image-json",
        default=None,
        help="Optional existing SpeciesNet predictions JSON (avoids re-running image inference).",
    )
    parser.add_argument(
        "--image-name",
        default=None,
        help="Filename (or substring) to select inside --image-json.",
    )
    parser.add_argument("--audio", default=None, help="Path to an audio file (.mp3, .wav, .ogg, etc.).")
    parser.add_argument("--image-python", default=None, help="Python executable with speciesnet installed.")
    parser.add_argument("--audio-python", default=None, help="Python executable with birdnet/tensorflow installed.")
    parser.add_argument("--model", default=None, help='Optional SpeciesNet --model (e.g., "." for local 4.0.3b).')
    parser.add_argument("--country", default=None, help="Optional ISO 3166-1 alpha-3 country code (e.g., IND).")
    parser.add_argument("--min-image-conf", type=float, default=0.5, help="Min SpeciesNet score (default: 0.5).")
    parser.add_argument("--min-bn-conf", type=float, default=0.5, help="Min BirdNET 3.0 confidence (default: 0.5).")
    parser.add_argument("--min-perch-logit", type=float, default=8.0, help="Min Perch 2.0 raw logit (default: 8.0).")
    parser.add_argument(
        "--output",
        default="multimodal_result.json",
        help="Output JSON file path (default: multimodal_result.json).",
    )
    args = parser.parse_args()

    if not args.image and not args.image_json and not args.audio:
        parser.error("Provide at least one of --image, --image-json, or --audio.")

    image_res = None
    if args.image_json:
        image_res = load_image_from_json(args.image_json, args.image_name, args.min_image_conf)
    elif args.image:
        image_res = run_image_inference(
            args.image,
            args.image_python,
            args.min_image_conf,
            args.model,
            args.country,
        )

    audio_res = None
    if args.audio:
        audio_res = run_audio_inference(
            args.audio,
            args.audio_python,
            args.min_bn_conf,
            args.min_perch_logit,
        )

    fused = fuse_predictions(image_res, audio_res)

    output_data = {
        "image_result": image_res,
        "audio_result": audio_res,
        "fused_result": fused,
        "thresholds": {
            "min_image_conf": args.min_image_conf,
            "min_bn_conf": args.min_bn_conf,
            "min_perch_logit": args.min_perch_logit,
        },
    }

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(output_data, indent=2), encoding="utf-8")

    print("\n================ MULTIMODAL RESULT ================")
    if image_res is not None:
        if image_res["accepted"]:
            print(
                f"Image (SpeciesNet) : {image_res['scientific_name']} "
                f"({image_res['common_name']}, score={image_res['score']:.3f})"
            )
        else:
            print(f"Image (SpeciesNet) : unknown species (score={image_res['score']:.3f})")
    else:
        print("Image (SpeciesNet) : [not provided]")

    if audio_res is not None:
        print(
            f"Audio (BN3+Perch2) : {audio_res['final_label']} "
            f"(source={audio_res['final_source']})"
        )
    else:
        print("Audio (BN3+Perch2) : [not provided]")

    print("---------------------------------------------------")
    print(f"FINAL PREDICTION   : {fused['summary']}")
    print(f"Fusion status      : {fused['fusion_status']}")
    print(f"Note               : {fused['note']}")
    print(f"Saved JSON         : {out_path}")
    print("===================================================")


if __name__ == "__main__":
    main()
