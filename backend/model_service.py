import os
import tempfile
from pathlib import Path
from typing import Any, Literal

from PIL import Image, UnidentifiedImageError
from speciesnet import SpeciesNet

ClassificationStatus = Literal[
    "recognized_species",
    "uncertain_classification",
    "no_animal_detected",
]


def _format_species_name(raw_label: str) -> str:
    """Extract a readable species/common name from SpeciesNet's semicolon-delimited taxonomy string."""
    if not raw_label:
        return "Unknown"
    parts = [p.strip() for p in raw_label.split(";") if p.strip()]
    if not parts:
        return "Unknown"
    # SpeciesNet taxonomy format: uuid;class;order;family;genus;species;common_name
    common = parts[-1]
    return common.title() if common.islower() else common


class WildlifeVisionService:
    """Loads SpeciesNet (MegaDetector + Classifier + Ensemble) once and serves image inference."""

    def __init__(self, model_dir: str | Path) -> None:
        self.model_dir = str(Path(model_dir).resolve())
        self.model: SpeciesNet | None = None

    def load(self) -> None:
        if self.model is None:
            self.model = SpeciesNet(model_name=self.model_dir)

    def analyze_image(
        self,
        image_bytes: bytes,
        filename: str,
        confidence_threshold: float = 0.5,
    ) -> dict[str, Any]:
        if self.model is None:
            raise RuntimeError("WildlifeVisionService is not loaded.")

        suffix = Path(filename).suffix.lower() or ".jpg"
        if suffix not in {".jpg", ".jpeg", ".png", ".webp", ".bmp"}:
            suffix = ".jpg"

        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(image_bytes)
            tmp_path = tmp.name

        try:
            # Validate image readability
            try:
                with Image.open(tmp_path) as img:
                    width, height = img.size
            except UnidentifiedImageError as exc:
                raise ValueError("Uploaded file is not a valid image.") from exc

            result = self.model.predict(filepaths=[tmp_path])
            predictions = result.get("predictions", [])
            item = predictions[0] if predictions else {}

            raw_detections = item.get("detections", [])
            top_det = raw_detections[0] if raw_detections else {}
            processed = top_det.get("processed_classification", {})
            raw_label = str(processed.get("class") or item.get("prediction") or "")
            score = float(processed.get("score") or item.get("prediction_score") or 0.0)

            bounding_boxes = []
            for det in raw_detections:
                # Skip the synthetic full-image classification box (category "0")
                if str(det.get("category", "")) == "0" or det.get("label") == "whole_image_classification":
                    continue
                bbox = det.get("bbox", [0, 0, 0, 0])
                if len(bbox) == 4:
                    bounding_boxes.append(
                        {
                            "label": str(det.get("label", "animal")),
                            "confidence": round(float(det.get("conf", 0.0)), 4),
                            "x": round(float(bbox[0]) * 100, 2),
                            "y": round(float(bbox[1]) * 100, 2),
                            "w": round(float(bbox[2]) * 100, 2),
                            "h": round(float(bbox[3]) * 100, 2),
                        }
                    )

            readable_species = _format_species_name(raw_label)
            lower_label = raw_label.lower()

            if not raw_detections and ("blank" in lower_label or not raw_label):
                status: ClassificationStatus = "no_animal_detected"
                readable_species = "No Animal Detected"
            elif (
                not raw_label
                or "unknown" in lower_label
                or "blank" in lower_label
                or score < confidence_threshold
            ):
                status = "uncertain_classification"
            else:
                status = "recognized_species"

            return {
                "filename": Path(filename).name,
                "resolution": f"{width}x{height}",
                "status": status,
                "topPrediction": readable_species,
                "rawTaxonomy": raw_label,
                "confidence": round(score, 4),
                "confidenceThreshold": confidence_threshold,
                "detectionsCount": len(bounding_boxes),
                "boundingBoxes": bounding_boxes,
            }
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
