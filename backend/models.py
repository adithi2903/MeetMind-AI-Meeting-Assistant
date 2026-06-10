from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# ── Speaker Segment ───────────────────────────────────────────────────────────
class SpeakerSegment(BaseModel):
    speaker: str           # "SPEAKER_00", "SPEAKER_01", etc.
    start: float           # seconds
    end: float             # seconds
    text: str
    sentiment: Optional[str] = None   # positive / neutral / negative


# ── Action Item ───────────────────────────────────────────────────────────────
class ActionItem(BaseModel):
    task: str
    assignee: Optional[str] = None
    deadline: Optional[str] = None
    status: str = "pending"   # pending / done / overdue


# ── Meeting Analysis ──────────────────────────────────────────────────────────
class MeetingAnalysis(BaseModel):
    summary: str
    decisions: list[str]
    action_items: list[ActionItem]
    risks: list[str]
    health_score: int          # 0–100
    health_breakdown: dict     # {"participation": int, "decisions": int, "clarity": int}
    topics: list[str]
    language: str = "en"


# ── Meeting (stored) ──────────────────────────────────────────────────────────
class Meeting(BaseModel):
    id: str
    title: str
    created_at: datetime
    duration_seconds: float
    participants: list[str]    # speaker labels or real names
    transcript: list[SpeakerSegment]
    analysis: Optional[MeetingAnalysis] = None
    audio_path: Optional[str] = None


# ── API Request / Response Models ─────────────────────────────────────────────
class SearchQuery(BaseModel):
    query: str
    top_k: int = 5


class SearchResult(BaseModel):
    meeting_id: str
    meeting_title: str
    created_at: datetime
    excerpt: str
    relevance_score: float


class SpeakerRenameRequest(BaseModel):
    meeting_id: str
    mappings: dict[str, str]   # {"SPEAKER_00": "Alice", "SPEAKER_01": "Bob"}
