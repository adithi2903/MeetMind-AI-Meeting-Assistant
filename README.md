# MeetMind – AI Meeting Intelligence

A personal project I built to solve a real problem — our team meetings were long, notes were all over the place, and nobody could remember what was actually decided two weeks ago. So I built this.

MeetMind takes any meeting recording, transcribes it, figures out who said what, and gives you a proper breakdown — decisions made, action items, risks, and a health score for how productive the meeting actually was. It also stores everything so you can search across past meetings and ask questions like "when did we first talk about the pricing issue?"

---

## What it does

- Upload any audio file (MP3, M4A, WAV, etc.) or WhatsApp voice note
- Transcribes it using OpenAI Whisper
- Identifies speakers using pyannote.audio (you can rename them to real names after)
- Runs the transcript through Groq (llama-3.3-70b) to extract:
  - A summary
  - Decisions made
  - Action items with assignees and deadlines
  - Risks / unresolved issues
  - A meeting health score (participation, clarity, decisions)
- Stores everything in ChromaDB so you can semantically search across all your past meetings
- Tracks action items over time and shows analytics across meetings

---

## Tech stack

**Frontend** — React + Tailwind CSS + Recharts  
**Backend** — FastAPI + Python  
**Transcription** — OpenAI Whisper (runs locally)  
**Diarization** — pyannote.audio 3.1  
**LLM** — Groq API (llama-3.3-70b-versatile)  
**Vector DB** — ChromaDB (for semantic search / RAG)  

---

## Running it locally

You'll need Python 3.11+ and Node 18+.

### 1. Clone and set up the backend

```bash
git clone https://github.com/YOUR_USERNAME/meetmind.git
cd meetmind

python -m venv venv
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in:

```
GROQ_API_KEY=your_groq_key        # free at console.groq.com
HF_TOKEN=your_hf_token            # needed for speaker diarization
```

For the HF token — you need to accept terms on these two model pages while logged into HuggingFace:
- https://huggingface.co/pyannote/speaker-diarization-3.1
- https://huggingface.co/pyannote/segmentation-3.0

Then generate a token at https://huggingface.co/settings/tokens with **read access to gated repos** enabled.

### 3. Start the backend

```bash
uvicorn backend.main:app --reload --port 8000
```

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and you're good.

---

## How I built it

The hardest part was speaker diarization — pyannote's newer versions changed their API and the output format, so merging the diarization segments with the Whisper transcript took some debugging. The overlap-based matching approach (assign each Whisper segment to whichever diarization segment it overlaps most with) works well enough for normal meeting audio.

For the LLM part, I tried Gemini first but kept hitting rate limits on the free tier. Switched to Groq which is way more reliable and honestly faster too.

ChromaDB stores each speaker turn as a separate embedding so searches are granular — if you search "pricing discussion" it'll pull the exact moment in the right meeting, not just return the whole meeting.

---

## Project structure

```
meetmind/
├── backend/
│   ├── main.py              # FastAPI app
│   ├── config.py            # env vars and paths
│   ├── models.py            # Pydantic data models
│   ├── routers/
│   │   ├── meetings.py      # upload, process, CRUD
│   │   ├── search.py        # semantic search
│   │   └── analytics.py     # cross-meeting insights
│   └── services/
│       ├── transcription.py # Whisper
│       ├── diarization.py   # pyannote
│       ├── analysis.py      # Groq LLM
│       ├── memory.py        # ChromaDB RAG
│       └── storage.py       # JSON file store
└── frontend/
    └── src/
        ├── pages/           # Upload, MeetingList, MeetingDetail, Search, Analytics
        └── api.js           # all backend calls
```

---

## Known limitations

- Diarization runs on CPU so it's slow (~3-5 min for a 1 hour meeting)
- Speaker separation isn't perfect for overlapping speech or noisy audio
- No authentication — anyone with the URL can upload and view meetings

---

Built by Adithi · 2026
