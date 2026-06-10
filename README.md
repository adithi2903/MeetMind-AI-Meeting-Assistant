# MeetMind – AI Meeting Intelligence Platform

Built this because I was tired of sitting through hour-long meetings and then having no idea what was actually decided or who was supposed to do what. Wanted to build something that actually solves that.

You upload a meeting recording and it transcribes it, figures out who's speaking, pulls out the decisions and action items, scores how productive the meeting was, and lets you search across all your past meetings. So if you're trying to remember "wait when did we talk about the pricing change" you can just ask it.

## Features

- Speech-to-text transcription using OpenAI Whisper
- Speaker diarization with pyannote.audio (identifies who said what)
- Meeting analysis via Groq/LLaMA — summaries, decisions, action items, risks
- Meeting health score based on participation, clarity, and decisions reached
- Semantic search across all past meetings using ChromaDB + RAG
- Action item tracking across meetings
- Analytics dashboard — recurring topics, health trends, overdue tasks
- Light/dark mode because why not

## Stack

React, Tailwind, FastAPI, Python, Whisper, pyannote.audio, Groq API, ChromaDB

## Notes

The speaker diarization part was genuinely painful to get working — pyannote changed their API between versions and the output format is different, had to debug that for a while. Also tried Gemini for the LLM analysis but kept hitting rate limits so switched to Groq which is free and faster anyway.

---

Made by Adithi · 2026
