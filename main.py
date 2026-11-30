"""IndiSpeaks API: prototype stub.

What is real here:   /api/health and /api/v1/analyze (keyword rules in backend/rules.py, not AI).
What is NOT built:   /api/v1/assist (needs an LLM), /api/v1/transcribe (needs Indic ASR),
                     /api/v1/speak (needs TTS). These return 501 on purpose, and the
                     frontend never invents an answer when a call fails.

Privacy: message text is processed in memory only. Do not add logging of request bodies.

Run:  pip install fastapi uvicorn
      uvicorn backend.main:app --reload      (from the project root)
Then open http://localhost:8000 (the frontend is served from the same origin).
"""

from pathlib import Path
from typing import List, Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from rules import analyze_text

app = FastAPI(title="IndiSpeaks API (prototype)", version="0.1.0")

# Same-origin serving needs no CORS. These origins are only for running the frontend separately in development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8080", "http://127.0.0.1:8080"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

# The frontend reads this to decide what to use the server for. Flip a flag only when the endpoint is real.
FEATURES = {"assist": False, "analyze": True, "transcribe": False, "speak": False}

Language = Literal["or", "hi", "bn", "te"]


class TextIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    language: Language


class AnalyzeOut(BaseModel):
    level: Literal["risk", "verify", "none"]
    codes: List[str]
    engine: str


class AssistOut(BaseModel):
    answer: str
    topic: Optional[str] = None
    engine: str


@app.get("/api/health")
def health():
    return {"ok": True, "features": FEATURES}


@app.post("/api/v1/analyze", response_model=AnalyzeOut)
def analyze(body: TextIn):
    return AnalyzeOut(**analyze_text(body.text))


@app.post("/api/v1/assist", response_model=AssistOut)
def assist(body: TextIn):
    # TODO: call an LLM here. Requirements from the brief:
    #   - answer in simple language, in body.language
    #   - never ask for OTP, UPI PIN, password, CVV or any credential
    #   - never claim a message is certainly genuine or fraudulent
    #   - point to the bank, 1930 and cybercrime.gov.in for suspected fraud
    #   - say when unsure, and ask one short clarifying question instead of guessing
    raise HTTPException(status_code=501, detail="assist is not implemented: no language model is connected")


@app.post("/api/v1/transcribe")
def transcribe():
    # TODO: accept audio, run Indic ASR (accent and code-mixing aware), return text and confidence.
    raise HTTPException(status_code=501, detail="transcribe is not implemented")


@app.post("/api/v1/speak")
def speak():
    # TODO: server-side TTS for languages that have no voice on the user's device.
    raise HTTPException(status_code=501, detail="speak is not implemented")

# Serve the frontend from the same origin. Mounted last so /api routes win.
from fastapi.responses import FileResponse

BASE_DIR = Path(__file__).resolve().parent

@app.get("/")
def home():
    return FileResponse(BASE_DIR / "indispeaks.html")

app.mount("/", StaticFiles(directory=BASE_DIR), name="frontend")

