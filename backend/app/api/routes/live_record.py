import asyncio
import base64
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Set, Tuple

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse

from app.core.config import settings
from app.core.security import get_current_user
from app.models.models import User
from app.services.audio import convert_to_16khz_wav
from app.services.llm.sarvam_analyzer import IndexedSegment, analyze_segments_with_llm
from app.services.stt.sarvam_stt import SarvamSTTProvider

router = APIRouter(tags=["live-record"])


@router.post("/api/live-record/analyze")
def analyze_live_recording(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    STAGE 1:
    1. Save uploaded mic recording
    2. Convert with ffmpeg (16 kHz WAV)
    3. Transcribe with Sarvam Batch API (saaras:v4, codemix, kn-IN, diarization + timestamps)
    4. Assign segment IDs and analyze full conversation with LLM
    5. Return segments and flags with timestamps taken strictly from segments
    """
    if not settings.SARVAM_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="SARVAM_API_KEY is not configured in backend .env.",
        )

    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    raw_name = f"liverec_{ts}_{Path(file.filename or 'recording.webm').name}"
    raw_path = settings.upload_path / raw_name
    wav_name = f"liverec_{ts}.wav"
    wav_path = settings.upload_path / wav_name

    with open(raw_path, "wb") as out:
        shutil.copyfileobj(file.file, out)

    if raw_path.stat().st_size == 0:
        raw_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Recorded audio file is empty.")

    try:
        processed_path, duration = convert_to_16khz_wav(raw_path, wav_path)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"ffmpeg conversion failed: {exc}") from exc

    try:
        stt = SarvamSTTProvider()
        stt_result = stt.transcribe_file(processed_path, language_code="kn-IN")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Sarvam Batch STT failed: {exc}") from exc

    indexed_segments: List[IndexedSegment] = [
        IndexedSegment(
            id=idx + 1,
            speaker=seg.speaker,
            start_time=seg.start_time,
            end_time=seg.end_time,
            text=seg.text,
        )
        for idx, seg in enumerate(stt_result.segments)
    ]

    try:
        flags = analyze_segments_with_llm(indexed_segments)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"LLM threat analysis failed: {exc}") from exc

    return {
        "audio_url": f"/api/live-record/audio/{processed_path.name}",
        "duration_seconds": duration,
        "segments": [
            {
                "id": s.id,
                "speaker": s.speaker,
                "start_time": s.start_time,
                "end_time": s.end_time,
                "text": s.text,
            }
            for s in indexed_segments
        ],
        "flags": [
            {
                "segment_ids": f.segment_ids,
                "category": f.category,
                "priority": f.priority,
                "start_time": f.start_time,
                "end_time": f.end_time,
                "reason": f.reason,
            }
            for f in flags
        ],
    }


@router.get("/api/live-record/audio/{filename}")
def get_live_record_audio(
    filename: str,
    current_user: User = Depends(get_current_user),
):
    safe_path = settings.upload_path / Path(filename).name
    if not safe_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found.")
    return FileResponse(path=str(safe_path), filename=safe_path.name)


@router.websocket("/ws/live-record/{session_id}")
async def live_record_stream_ws(websocket: WebSocket, session_id: str):
    """
    STAGE 2:
    Streams 16 kHz PCM audio chunks from browser -> Sarvam streaming STT (saaras:v4, codemix, kn-IN),
    computes timestamps from server audio byte position, and runs rolling 90s LLM checks
    emitting deduplicated 'possible threat' alerts.
    """
    await websocket.accept()
    if not settings.SARVAM_API_KEY:
        await websocket.send_json(
            {"type": "error", "message": "SARVAM_API_KEY is not configured in backend .env."}
        )
        await websocket.close()
        return

    from sarvamai import AsyncSarvamAI

    sample_rate = 16000
    bytes_per_second = sample_rate * 2  # 16-bit mono PCM
    total_pcm_bytes = 0
    last_segment_end = 0.0
    seg_counter = 0
    rolling_segments: List[IndexedSegment] = []
    emitted_alert_keys: Set[Tuple[str, str]] = set()

    client = AsyncSarvamAI(api_subscription_key=settings.SARVAM_API_KEY)

    try:
        async with client.speech_to_text_streaming.connect(
            model="saaras:v4",
            mode="codemix",
            language_code="kn-IN",
            input_audio_codec="pcm_s16le",
            sample_rate=str(sample_rate),
            vad_signals="true",
        ) as sarvam_ws:

            async def receive_from_sarvam():
                nonlocal seg_counter, last_segment_end, rolling_segments
                async for event in sarvam_ws:
                    data = event if isinstance(event, dict) else getattr(event, "model_dump", lambda: {})()
                    if not isinstance(data, dict):
                        continue
                    if data.get("type") != "data" and "transcript" not in data:
                        continue
                    payload = data.get("data") if isinstance(data.get("data"), dict) else data
                    transcript = str(payload.get("transcript", "")).strip()

                    if not transcript:
                        continue

                    current_pos = round(total_pcm_bytes / bytes_per_second, 2)
                    s_start = payload.get("speech_start")
                    s_end = payload.get("speech_end")
                    start_t = round(float(s_start), 2) if s_start is not None else round(last_segment_end, 2)
                    end_t = round(float(s_end), 2) if s_end is not None else max(start_t, current_pos)
                    last_segment_end = max(last_segment_end, end_t)
                    seg_counter += 1

                    seg = IndexedSegment(
                        id=seg_counter,
                        speaker="Live Speaker",
                        start_time=start_t,
                        end_time=end_t,
                        text=transcript,
                    )
                    rolling_segments.append(seg)
                    # Keep last 90 seconds
                    rolling_segments = [
                        s for s in rolling_segments if (end_t - s.start_time) <= 90.0
                    ]

                    await websocket.send_json(
                        {
                            "type": "live_transcript",
                            "segment": {
                                "id": seg.id,
                                "speaker": seg.speaker,
                                "start_time": seg.start_time,
                                "end_time": seg.end_time,
                                "text": seg.text,
                            },
                        }
                    )

                    # Analyze rolling 90s window in threadpool so WS stays responsive
                    try:
                        flags = await asyncio.to_thread(analyze_segments_with_llm, list(rolling_segments))
                        for f in flags:
                            dedup_key = (f.category, f.reason[:80])
                            if dedup_key in emitted_alert_keys:
                                continue
                            emitted_alert_keys.add(dedup_key)
                            await websocket.send_json(
                                {
                                    "type": "possible_threat",
                                    "alert": {
                                        "segment_ids": f.segment_ids,
                                        "category": f.category,
                                        "priority": f.priority,
                                        "start_time": f.start_time,
                                        "end_time": f.end_time,
                                        "reason": f.reason,
                                    },
                                }
                            )
                    except Exception as llm_err:
                        await websocket.send_json(
                            {"type": "error", "message": f"Live LLM check error: {llm_err}"}
                        )

            recv_task = asyncio.create_task(receive_from_sarvam())
            try:
                while True:
                    msg = await websocket.receive_json()
                    if msg.get("type") == "audio_chunk" and msg.get("audio"):
                        raw_pcm = base64.b64decode(msg["audio"])
                        total_pcm_bytes += len(raw_pcm)
                        await sarvam_ws.transcribe(
                            audio=msg["audio"],
                            sample_rate=sample_rate,
                        )
                    elif msg.get("type") == "stop":
                        await sarvam_ws.flush()
                        await asyncio.sleep(1.2)
                        break
            finally:
                recv_task.cancel()
                try:
                    await recv_task
                except asyncio.CancelledError:
                    pass

    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({"type": "error", "message": f"Streaming STT error: {exc}"})
        except Exception:
            pass
