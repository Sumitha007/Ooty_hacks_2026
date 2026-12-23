import json

with open("test_predictions.json", "r") as f:
    data = json.load(f)

for item in data["predictions"]:
    filepath = item["filepath"]
    detections = item.get("detections", [])

    if not detections:
        print(f"{filepath} -> unknown species")
        continue

    top = detections[0]
    processed = top.get("processed_classification", {})
    label = processed.get("class", "unknown").lower()
    score = processed.get("score", 0.0)

    if "unknown" in label or "blank" in label or score < 0.5:
        print(f"{filepath} -> unknown species")
    else:
        print(f"{filepath} -> {label}")
