"""
/meetings — upload, process, list, get, delete, rename speakers
"""
import shutil
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, File, Form, UploadFile, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse

from backend.config import UPLOAD_DIR, WHISPER_MODEL, HF_TOKEN
from backend.models import Meeting, SpeakerSegment, SpeakerRenameRequest
from backend.services import transcription, diarization, analysis, storage, memory

router = APIRouter(prefix="/meetings", tags=["meetings"])

# Track processing status in memory (use Redis in production)
_processing_status: dict[str, str] = {}   # meeting_id → "processing" | "done" | "error"


# ── Upload & Process ──────────────────────────────────────────────────────────

@router.post("/upload")
async def upload_meeting(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: str = Form(default=""),
):
    """
    Upload an audio file. Processing runs in the background.
    Returns a meeting_id immediately — poll /meetings/{id}/status for progress.
    """
    ext = Path(file.filename).suffix.lower()
    if ext not in {".mp3", ".mp4", ".wav", ".m4a", ".ogg", ".webm"}:
        raise HTTPException(400, f"Unsupported format: {ext}")

    meeting_id = storage.generate_meeting_id()
    audio_path = UPLOAD_DIR / f"{meeting_id}{ext}"

    with open(audio_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    _processing_status[meeting_id] = "processing"
    background_tasks.add_task(
        _process_meeting,
        meeting_id=meeting_id,
        audio_path=audio_path,
        title=title or Path(file.filename).stem,
    )

    return {"meeting_id": meeting_id, "status": "processing"}


async def _process_meeting(meeting_id: str, audio_path: Path, title: str):
    """Background task: transcribe → diarize → analyze → store."""
    try:
        # 1. Transcribe
        print(f"[{meeting_id}] Transcribing…")
        transcript_result = transcription.transcribe(audio_path, model_size=WHISPER_MODEL)

        # 2. Diarize (skip if no HF token, or fall back on any error)
        attributed = None
        if not HF_TOKEN:
            print(f"[{meeting_id}] No HF_TOKEN set — skipping diarization")
        else:
            try:
                print(f"[{meeting_id}] Diarizing with token {HF_TOKEN[:8]}…")
                diarize_segs = diarization.diarize(audio_path, hf_token=HF_TOKEN)
                print(f"[{meeting_id}] Found {len(diarize_segs)} diarization segments")
                attributed = diarization.merge_transcript_with_speakers(
                    transcript_result["segments"], diarize_segs
                )
                speakers = {s["speaker"] for s in attributed}
                print(f"[{meeting_id}] Speakers identified: {speakers}")
            except Exception as diar_err:
                import traceback
                print(f"[{meeting_id}] Diarization failed: {diar_err}")
                traceback.print_exc()
                print(f"[{meeting_id}] Falling back to single speaker")

        if attributed is None:
            attributed = [
                {**seg, "speaker": "SPEAKER_00"}
                for seg in transcript_result["segments"]
            ]

        # 3. Sentiment analysis
        print(f"[{meeting_id}] Analyzing sentiment…")
        attributed = analysis.analyze_sentiment(attributed)

        # 4. Meeting analysis
        print(f"[{meeting_id}] Running meeting analysis…")
        meeting_analysis = analysis.analyze_meeting(attributed)

        # 5. Build Meeting object
        duration = max((s["end"] for s in attributed), default=0.0)
        participants = list({s["speaker"] for s in attributed})

        meeting = Meeting(
            id=meeting_id,
            title=title,
            created_at=datetime.utcnow(),
            duration_seconds=duration,
            participants=participants,
            transcript=[SpeakerSegment(**seg) for seg in attributed],
            analysis=meeting_analysis,
            audio_path=str(audio_path),
        )

        # 6. Persist to disk + vector store
        storage.save_meeting(meeting)
        memory.store_meeting(meeting)

        _processing_status[meeting_id] = "done"
        print(f"[{meeting_id}] Done ✓")

    except Exception as e:
        _processing_status[meeting_id] = f"error: {e}"
        print(f"[{meeting_id}] Error: {e}")


# ── Status ────────────────────────────────────────────────────────────────────

@router.get("/{meeting_id}/status")
def get_status(meeting_id: str):
    status = _processing_status.get(meeting_id, "unknown")
    return {"meeting_id": meeting_id, "status": status}


# ── CRUD ──────────────────────────────────────────────────────────────────────

@router.get("/")
def list_meetings():
    meetings = storage.list_meetings()
    return [
        {
            "id": m.id,
            "title": m.title,
            "created_at": m.created_at,
            "duration_seconds": m.duration_seconds,
            "participants": m.participants,
            "health_score": m.analysis.health_score if m.analysis else None,
        }
        for m in meetings
    ]


@router.get("/{meeting_id}")
def get_meeting(meeting_id: str):
    meeting = storage.load_meeting(meeting_id)
    if not meeting:
        raise HTTPException(404, "Meeting not found")
    return meeting


@router.delete("/{meeting_id}")
def delete_meeting(meeting_id: str):
    storage.delete_meeting(meeting_id)
    memory.delete_meeting(meeting_id)
    return {"deleted": meeting_id}


# ── Rename speakers ───────────────────────────────────────────────────────────

@router.post("/rename-speakers")
def rename_speakers(req: SpeakerRenameRequest):
    """Map auto-generated speaker labels to real names."""
    meeting = storage.load_meeting(req.meeting_id)
    if not meeting:
        raise HTTPException(404, "Meeting not found")

    for seg in meeting.transcript:
        if seg.speaker in req.mappings:
            seg.speaker = req.mappings[seg.speaker]

    meeting.participants = list({s.speaker for s in meeting.transcript})
    storage.save_meeting(meeting)
    memory.delete_meeting(req.meeting_id)
    memory.store_meeting(meeting)   # re-embed with new names

    return {"updated": req.meeting_id, "participants": meeting.participants}
