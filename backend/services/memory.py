"""
ChromaDB-powered organizational memory.
Stores meeting embeddings and supports semantic search (RAG) across all past meetings.
"""
import json
import chromadb
from chromadb.utils import embedding_functions
from datetime import datetime
from backend.config import CHROMA_DIR, CHROMA_COLLECTION
from backend.models import Meeting, SearchResult

# Use Gemini embeddings — or fall back to the built-in sentence-transformers
_EMBED_FN = embedding_functions.DefaultEmbeddingFunction()  # all-MiniLM-L6-v2

_client = None
_collection = None


def _get_collection():
    global _client, _collection
    if _collection is None:
        _client = chromadb.PersistentClient(path=str(CHROMA_DIR))
        _collection = _client.get_or_create_collection(
            name=CHROMA_COLLECTION,
            embedding_function=_EMBED_FN,
            metadata={"hnsw:space": "cosine"},
        )
    return _collection


# ── Store ─────────────────────────────────────────────────────────────────────

def store_meeting(meeting: Meeting) -> None:
    """
    Chunk the meeting transcript into searchable documents and upsert into ChromaDB.
    Each chunk = one speaker turn.
    """
    collection = _get_collection()

    documents = []
    metadatas = []
    ids = []

    for i, seg in enumerate(meeting.transcript):
        chunk_id = f"{meeting.id}_seg_{i}"
        doc_text = f"[{seg.speaker} @ {seg.start:.0f}s]: {seg.text}"

        documents.append(doc_text)
        metadatas.append({
            "meeting_id": meeting.id,
            "meeting_title": meeting.title,
            "created_at": meeting.created_at.isoformat(),
            "speaker": seg.speaker,
            "start": seg.start,
            "end": seg.end,
            "segment_index": i,
        })
        ids.append(chunk_id)

    # Also store the summary as a searchable doc
    if meeting.analysis:
        summary_id = f"{meeting.id}_summary"
        documents.append(meeting.analysis.summary)
        metadatas.append({
            "meeting_id": meeting.id,
            "meeting_title": meeting.title,
            "created_at": meeting.created_at.isoformat(),
            "speaker": "SUMMARY",
            "start": 0.0,
            "end": 0.0,
            "segment_index": -1,
        })
        ids.append(summary_id)

    collection.upsert(documents=documents, metadatas=metadatas, ids=ids)
    print(f"[Memory] Stored {len(documents)} chunks for meeting '{meeting.title}'")


# ── Search ────────────────────────────────────────────────────────────────────

def search_meetings(query: str, top_k: int = 5) -> list[SearchResult]:
    """
    Semantic search across all stored meeting chunks.
    Returns the top_k most relevant results.
    """
    collection = _get_collection()

    results = collection.query(
        query_texts=[query],
        n_results=min(top_k, collection.count() or 1),
        include=["documents", "metadatas", "distances"],
    )

    search_results = []
    seen_meetings = set()   # deduplicate by meeting

    for doc, meta, dist in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0],
    ):
        result = SearchResult(
            meeting_id=meta["meeting_id"],
            meeting_title=meta["meeting_title"],
            created_at=datetime.fromisoformat(meta["created_at"]),
            excerpt=doc,
            relevance_score=round(1 - dist, 4),   # cosine distance → similarity
        )
        search_results.append(result)

    return search_results


# ── Delete ────────────────────────────────────────────────────────────────────

def delete_meeting(meeting_id: str) -> None:
    collection = _get_collection()
    # Get all chunk IDs for this meeting
    existing = collection.get(where={"meeting_id": meeting_id})
    if existing["ids"]:
        collection.delete(ids=existing["ids"])
        print(f"[Memory] Deleted {len(existing['ids'])} chunks for meeting {meeting_id}")


# ── Stats ─────────────────────────────────────────────────────────────────────

def get_stats() -> dict:
    collection = _get_collection()
    return {"total_chunks": collection.count()}
