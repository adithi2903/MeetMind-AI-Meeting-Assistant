"""
Whisper-based transcription service.
Returns raw text + word-level timestamps when available.
"""
import whisper
import torch
from pathlib import Path

# Load model once at import time (cached between requests)
_model = None


def _get_model(model_size: str = "base"):
    global _model
    if _model is None:
        device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"[Transcription] Loading Whisper '{model_size}' on {device}…")
        _model = whisper.load_model(model_size, device=device)
    return _model


def transcribe(audio_path: str | Path, model_size: str = "base") -> dict:
    """
    Transcribe an audio file using Whisper.

    Returns:
        {
            "text": "full transcript",
            "language": "en",
            "segments": [
                {"id": 0, "start": 0.0, "end": 2.5, "text": "Hello everyone"},
                ...
            ]
        }
    """
    model = _get_model(model_size)
    audio_path = str(audio_path)

    result = model.transcribe(
        audio_path,
        verbose=False,
        word_timestamps=False,   # flip to True for word-level (slower)
        task="transcribe",       # use "translate" to force English output
    )

    return {
        "text": result["text"].strip(),
        "language": result.get("language", "en"),
        "segments": [
            {
                "id": seg["id"],
                "start": seg["start"],
                "end": seg["end"],
                "text": seg["text"].strip(),
            }
            for seg in result["segments"]
        ],
    }
