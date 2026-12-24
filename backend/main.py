import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from model_service import WildlifeVisionService

DEFAULT_MODEL_DIR = Path(__file__).resolve().parent.parent / "Ooty_hacks_2026"
MODEL_DIR = Path(os.environ.get("SPECIESNET_MODEL_DIR", str(DEFAULT_MODEL_DIR)))

vision_service = WildlifeVisionService(MODEL_DIR)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    vision_service.load()
    yield


app = FastAPI(
    title="EcoNex Wildlife Vision API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": vision_service.model is not None}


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
