---
license: apache-2.0
---

# VanaVerse — Multimodal Wildlife Monitoring & Species Classification

**VanaVerse** is an automated wildlife detection and species classification platform that combines **camera-trap vision** (Google SpeciesNet & MegaDetector) with **bioacoustic audio analysis** (BirdNET v3 & Perch v2), served through a **FastAPI** backend and a **React + TanStack Start** web dashboard.

---

## Architecture

```text
┌──────────────────────────┐       HTTP/JSON        ┌──────────────────────────────┐
│   Frontend (React 19)    │ ◄────────────────────► │   Backend (FastAPI)          │
│   TanStack Start / Vite  │                        │   backend/main.py            │
│   • Camera-Trap Viewer   │                        │   • /api/visual/analyze      │
│   • Spectrogram Viewer   │                        │   • /api/observations        │
└──────────────────────────┘                        └──────────────┬───────────────┘
                                                                   │
                                          ┌────────────────────────┴────────────────────────┐
                                          ▼                                                 ▼
                           ┌─────────────────────────────┐                   ┌─────────────────────────────┐
                           │   Vision Pipeline           │                   │   Audio AI Pipeline         │
                           │   SpeciesNet + MegaDetector │                   │   BirdNET v3 + Perch v2     │
                           └─────────────────────────────┘                   └─────────────────────────────┘
```

---

## Project Structure

```text
Ooty_hacks_2026/
├── backend/                        # FastAPI server (vision, audio, & observation DB)
│   ├── main.py                     # API routes & model lifecycle
│   ├── model_service.py            # SpeciesNet / MegaDetector inference service
│   ├── audio_service.py            # Bioacoustic inference service
│   └── db.py                       # Observation persistence
├── frontend/                       # React 19 + TanStack Start web application
│   ├── src/
│   │   ├── components/             # Camera-trap viewer, spectrogram viewer, UI primitives
│   │   ├── routes/                 # App pages (vision, audio, fusion, ecology, etc.)
│   │   └── ...
│   └── package.json
├── audio_ai/                       # Bioacoustic models & evaluation
│   ├── src/                        # BirdNET v3, Perch v2, & unified audio pipeline
│   ├── models/                     # Pre-trained ONNX & TensorFlow SavedModel weights
│   ├── notebooks/                  # Exploration & training notebooks
│   └── reports/                    # Evaluation summaries
├── test_sample/                    # 15 sample camera-trap images for quick testing
├── visualized_output/              # Annotated sample outputs + index.html preview
├── multimodal_predict.py           # Standalone multimodal inference script
├── check_animals.py                # Helper to flag blank/low-confidence detections
├── info.json                       # Local SpeciesNet v4.0.3b model metadata
├── taxonomy_release.20260609.txt   # Species taxonomy reference
├── geofence_release.20260609.json  # Geographic species filtering rules
└── README.md
```

---

## Quickstart

### 1. Backend (FastAPI)

Requires **Python 3.9–3.14** (verified on Python 3.10).

```powershell
# Install core dependencies
pip install speciesnet megadetector-utils fastapi uvicorn python-multipart

# Start the API server from the backend/ directory
cd backend
uvicorn main:app --reload --port 8000
```

- Health check: `GET http://localhost:8000/health`
- Interactive API docs: `http://localhost:8000/docs`
- Optional: set `SPECIESNET_MODEL_DIR` if your model weights are stored in a custom directory.

### 2. Frontend (React + TanStack Start)

```powershell
cd frontend
npm install
npm run dev
```

Available scripts in `frontend/package.json`:
- `npm run dev` — Start Vite dev server
- `npm run build` — Production build
- `npm run test` — Run Vitest suite
- `npm run lint` — Run ESLint

### 3. Standalone Vision CLI (SpeciesNet)

You can also run SpeciesNet directly on a folder of camera-trap images:

```powershell
python -m speciesnet.scripts.run_model --folders ".\test_sample" --predictions_json "test_predictions.json"
```

Pass `--model "."` to use the local `v4.0.3b` weights in the repository root, or `--country IND` (ISO 3166-1 alpha-3) to enable geofencing.

---

## Key API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Service & model load status |
| `GET` | `/api/observations` | List saved wildlife observations |
| `POST` | `/api/observations` | Create or update an observation |
| `PATCH` | `/api/observations/{obs_id}` | Update an existing observation |
| `POST` | `/api/visual/analyze` | Run SpeciesNet/MegaDetector on an uploaded image |
