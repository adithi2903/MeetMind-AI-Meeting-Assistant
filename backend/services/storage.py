"""
Simple JSON-based meeting store.
Each meeting is saved as a JSON file under backend/data/meetings/<id>.json
"""
import json
import uuid
from datetime import datetime
from pathlib import Path
from backend.config import BASE_DIR
from backend.models import Meeting, SpeakerSegment, MeetingAnalysis, ActionItem

MEETINGS_DIR = BASE_DIR / "data" / "meetings"
MEETINGS_DIR.mkdir(parents=True, exist_ok=True)


def _meeting_path(meeting_id: str) -> Path:
    return MEETINGS_DIR / f"{meeting_id}.json"


def save_meeting(meeting: Meeting) -> None:
    data = meeting.model_dump(mode="json")
    with open(_meeting_path(meeting.id), "w") as f:
        json.dump(data, f, indent=2, default=str)


def load_meeting(meeting_id: str) -> Meeting | None:
    path = _meeting_path(meeting_id)
    if not path.exists():
        return None
    with open(path) as f:
        data = json.load(f)
    return Meeting(**data)


def list_meetings() -> list[Meeting]:
    meetings = []
    for path in sorted(MEETINGS_DIR.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
        with open(path) as f:
            data = json.load(f)
        meetings.append(Meeting(**data))
    return meetings


def delete_meeting(meeting_id: str) -> bool:
    path = _meeting_path(meeting_id)
    if path.exists():
        path.unlink()
        return True
    return False


def generate_meeting_id() -> str:
    return str(uuid.uuid4())[:8]
