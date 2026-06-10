"""
/analytics — cross-meeting insights: recurring topics, action item tracking, health trends
"""
from collections import Counter
from fastapi import APIRouter
from backend.services import storage

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview")
def get_overview():
    """High-level stats across all meetings."""
    meetings = storage.list_meetings()
    if not meetings:
        return {"total_meetings": 0}

    health_scores = [m.analysis.health_score for m in meetings if m.analysis]
    all_topics = []
    all_action_items = []
    overdue_items = []

    for m in meetings:
        if m.analysis:
            all_topics.extend(m.analysis.topics)
            for ai in m.analysis.action_items:
                all_action_items.append({
                    "task": ai.task,
                    "assignee": ai.assignee,
                    "deadline": ai.deadline,
                    "status": ai.status,
                    "meeting_id": m.id,
                    "meeting_title": m.title,
                    "created_at": str(m.created_at.date()),
                })
                if ai.status == "overdue":
                    overdue_items.append(ai.task)

    topic_counts = Counter(all_topics).most_common(10)

    return {
        "total_meetings": len(meetings),
        "avg_health_score": round(sum(health_scores) / len(health_scores), 1) if health_scores else 0,
        "total_action_items": len(all_action_items),
        "overdue_action_items": len(overdue_items),
        "recurring_topics": [{"topic": t, "count": c} for t, c in topic_counts],
    }


@router.get("/action-items")
def get_all_action_items(status: str = "all"):
    """
    List all action items across meetings.
    ?status=pending | done | overdue | all
    """
    meetings = storage.list_meetings()
    items = []

    for m in meetings:
        if m.analysis:
            for ai in m.analysis.action_items:
                if status == "all" or ai.status == status:
                    items.append({
                        "task": ai.task,
                        "assignee": ai.assignee,
                        "deadline": ai.deadline,
                        "status": ai.status,
                        "meeting_id": m.id,
                        "meeting_title": m.title,
                        "meeting_date": str(m.created_at.date()),
                    })

    return items


@router.get("/health-trend")
def get_health_trend():
    """Meeting health scores over time."""
    meetings = storage.list_meetings()
    trend = [
        {
            "meeting_id": m.id,
            "title": m.title,
            "date": str(m.created_at.date()),
            "health_score": m.analysis.health_score if m.analysis else None,
            "breakdown": m.analysis.health_breakdown if m.analysis else {},
        }
        for m in meetings
        if m.analysis
    ]
    return sorted(trend, key=lambda x: x["date"])


@router.get("/topics")
def get_topic_frequency():
    """Topic frequency across all meetings."""
    meetings = storage.list_meetings()
    topic_meetings: dict[str, list[str]] = {}

    for m in meetings:
        if m.analysis:
            for topic in m.analysis.topics:
                topic_meetings.setdefault(topic, []).append(m.title)

    return [
        {"topic": t, "count": len(ms), "meetings": ms}
        for t, ms in sorted(topic_meetings.items(), key=lambda x: -len(x[1]))
    ]
