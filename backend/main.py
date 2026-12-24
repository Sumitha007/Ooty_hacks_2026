import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from audio_service import WildlifeAudioService
from db import init_db, list_observations, patch_observation, upsert_observation
from model_service import WildlifeVisionService

DEFAULT_MODEL_DIR = Path(__file__).resolve().parent.parent / "Ooty_hacks_2026"
MODEL_DIR = Path(os.environ.get("SPECIESNET_MODEL_DIR", str(DEFAULT_MODEL_DIR)))

vision_service = WildlifeVisionService(MODEL_DIR)
audio_service = WildlifeAudioService()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    vision_service.load()
    yield


app = FastAPI(
    title="VanaVerse Wildlife Vision API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": vision_service.model is not None}


@app.get("/api/observations")
def get_observations():
    return {"observations": list_observations()}


@app.post("/api/observations")
def save_observation(obs: dict):
    try:
        upsert_observation(obs)
        return {"status": "saved", "id": obs.get("id")}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.patch("/api/observations/{obs_id}")
def update_observation(obs_id: str, updates: dict):
    updated = patch_observation(obs_id, updates)
    if updated is None:
        raise HTTPException(status_code=404, detail="Observation not found.")
    return updated


@app.post("/api/visual/analyze")
async def analyze_visual(
    file: UploadFile = File(...),
    confidence_threshold: float = Form(0.5),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing image filename.")

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        return vision_service.analyze_image(
            image_bytes=contents,
            filename=file.filename,
            confidence_threshold=confidence_threshold,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc


@app.post("/api/audio/analyze")
async def analyze_audio(
    file: UploadFile = File(...),
    confidence_threshold: float = Form(0.5),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing audio filename.")

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        return audio_service.analyze_audio(
            audio_bytes=contents,
            filename=file.filename,
            confidence_threshold=confidence_threshold,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audio inference failed: {exc}") from exc
