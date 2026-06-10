"""
Speaker diarization using pyannote.audio.
Merges pyannote speaker segments with Whisper transcript segments
to produce a speaker-attributed transcript.

Requires:
  - HF_TOKEN env var (accept pyannote/speaker-diarization-3.1 terms on HuggingFace first)
"""
from pathlib import Path
from pyannote.audio import Pipeline
import torch

_pipeline = None


def _get_pipeline(hf_token: str):
    global _pipeline
    if _pipeline is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        print("[Diarization] Loading pyannote speaker-diarization-3.1…")
        _pipeline = Pipeline.from_pretrained(
            "pyannote/speaker-diarization-3.1",
            token=hf_token,
        )
        _pipeline.to(device)
    return _pipeline


def diarize(audio_path: str | Path, hf_token: str) -> list[dict]:
    """
    Run speaker diarization on an audio file.

    Returns:
        [{"speaker": "SPEAKER_00", "start": 0.0, "end": 3.2}, ...]
    """
    pipeline = _get_pipeline(hf_token)
    output = pipeline(str(audio_path))

    # New pyannote returns DiarizeOutput dataclass; old returns Annotation directly
    annotation = output.speaker_diarization if hasattr(output, "speaker_diarization") else output

    segments = []
    for turn, _, speaker in annotation.itertracks(yield_label=True):
        segments.append({
            "speaker": speaker,
            "start": round(turn.start, 3),
            "end": round(turn.end, 3),
        })
    return segments


def merge_transcript_with_speakers(
    whisper_segments: list[dict],
    diarization_segments: list[dict],
) -> list[dict]:
    """
    Assign a speaker label to each Whisper segment by finding the
    diarization segment with maximum time overlap.

    Returns:
        [{"speaker": "SPEAKER_00", "start": 0.0, "end": 2.5, "text": "Hello"}, ...]
    """
    attributed = []

    for w_seg in whisper_segments:
        w_start, w_end = w_seg["start"], w_seg["end"]
        best_speaker = "UNKNOWN"
        best_overlap = 0.0

        for d_seg in diarization_segments:
            overlap_start = max(w_start, d_seg["start"])
            overlap_end = min(w_end, d_seg["end"])
            overlap = max(0.0, overlap_end - overlap_start)
            if overlap > best_overlap:
                best_overlap = overlap
                best_speaker = d_seg["speaker"]

        attributed.append({
            "speaker": best_speaker,
            "start": w_start,
            "end": w_end,
            "text": w_seg["text"],
        })

    return attributed
