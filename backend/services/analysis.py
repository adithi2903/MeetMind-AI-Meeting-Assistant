"""
Groq-powered meeting analysis (llama-3.3-70b).
Free tier: 14,400 requests/day, 30 req/min — plenty for a meeting tool.
"""
import json
from groq import Groq
from backend.models import MeetingAnalysis, ActionItem
from backend.config import GROQ_API_KEY, GROQ_MODEL

_client = Groq(api_key=GROQ_API_KEY)


def _generate(prompt: str) -> str:
    response = _client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2,
    )
    return response.choices[0].message.content


def _parse_json(raw: str) -> dict:
    """Strip markdown fences if present and parse JSON."""
    text = raw.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    return json.loads(text.strip())


ANALYSIS_PROMPT = """You are MeetMind, an expert meeting analyst. Analyze the transcript and return ONLY valid JSON — no markdown, no extra text.

TRANSCRIPT:
{transcript}

Return this exact JSON structure:
{{
  "summary": "2-3 sentence summary",
  "decisions": ["Decision 1", "Decision 2"],
  "action_items": [
    {{"task": "Task description", "assignee": "Name or null", "deadline": "Date or null"}}
  ],
  "risks": ["Risk or unresolved issue"],
  "health_score": 75,
  "health_breakdown": {{
    "participation": 70,
    "decisions": 80,
    "clarity": 75
  }},
  "topics": ["Topic 1", "Topic 2"],
  "language": "en"
}}

health_score = average of participation, decisions, clarity (each 0-100).
If transcript has Hindi-English mixing, still respond in English."""

SENTIMENT_PROMPT = """Rate the sentiment of each segment as "positive", "neutral", or "negative".
Return ONLY a JSON array — no markdown, no extra text.

SEGMENTS:
{segments_json}

Return: [{{"index": 0, "sentiment": "neutral"}}, ...]"""


def analyze_meeting(transcript_segments: list[dict]) -> MeetingAnalysis:
    transcript_text = "\n".join(
        f"[{seg['speaker']} {_fmt_time(seg['start'])}]: {seg['text']}"
        for seg in transcript_segments
    )
    raw = _generate(ANALYSIS_PROMPT.format(transcript=transcript_text))
    data = _parse_json(raw)

    return MeetingAnalysis(
        summary=data["summary"],
        decisions=data.get("decisions", []),
        action_items=[
            ActionItem(task=ai["task"], assignee=ai.get("assignee"), deadline=ai.get("deadline"))
            for ai in data.get("action_items", [])
        ],
        risks=data.get("risks", []),
        health_score=data.get("health_score", 50),
        health_breakdown=data.get("health_breakdown", {}),
        topics=data.get("topics", []),
        language=data.get("language", "en"),
    )


def analyze_sentiment(segments: list[dict]) -> list[dict]:
    segments_json = json.dumps(
        [{"index": i, "text": s["text"]} for i, s in enumerate(segments)], indent=2
    )
    raw = _generate(SENTIMENT_PROMPT.format(segments_json=segments_json))
    sentiments = _parse_json(raw)
    sentiment_map = {item["index"]: item["sentiment"] for item in sentiments}
    for i, seg in enumerate(segments):
        seg["sentiment"] = sentiment_map.get(i, "neutral")
    return segments


def _fmt_time(seconds: float) -> str:
    m, s = divmod(int(seconds), 60)
    return f"{m:02d}:{s:02d}"
