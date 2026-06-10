"""
/search — semantic search across all meetings (RAG)
"""
from fastapi import APIRouter
from backend.models import SearchQuery
from backend.services import memory

router = APIRouter(prefix="/search", tags=["search"])


@router.post("/")
def search(query: SearchQuery):
    """
    Semantic search across all past meetings.
    Example queries:
      - "What did we decide about pricing?"
      - "When was the onboarding issue first discussed?"
    """
    results = memory.search_meetings(query.query, top_k=query.top_k)
    return {"query": query.query, "results": results}


@router.get("/stats")
def get_memory_stats():
    return memory.get_stats()
