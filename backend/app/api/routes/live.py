import asyncio
import time
from typing import List

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect

from app.core.security import get_current_user
from app.models.models import User
from app.services.llm.factory import get_threat_analyzer
from app.services.stt.base import TranscriptSegment
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["live"])


@router.websocket("/ws/alerts")
async def alerts_websocket(websocket: WebSocket):
    await ws_manager.connect_alerts(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_alerts(websocket)


@router.websocket("/ws/live/{call_id}")
async def live_call_websocket(websocket: WebSocket, call_id: str):
    """
    Receives live transcript chunks or audio metadata from a phone/browser stream,
    maintains a rolling 60-90s context window, runs the swappable threat analyzer,
    and broadcasts live transcript + confirmed alerts to connected dashboards.
    """
    await ws_manager.connect_live(call_id, websocket)
    rolling_segments: List[TranscriptSegment] = []
    analyzer = get_threat_analyzer()

    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type", "transcript_line")

            if msg_type == "transcript_line":
                t_start = time.perf_counter()
                seg = TranscriptSegment(
                    speaker=data.get("speaker", "Prisoner"),
                    start_time=float(data.get("start_time", 0.0)),
                    end_time=float(data.get("end_time", 0.0)),
                    text=str(data.get("text", "")).strip(),
                    confidence=data.get("confidence", 0.9),
                )
                if not seg.text:
                    continue

                rolling_segments.append(seg)
                # Keep last 90 seconds of context
                latest_t = seg.end_time or seg.start_time
                rolling_segments = [
                    s for s in rolling_segments if (latest_t - s.start_time) <= 90.0
                ]

                await ws_manager.broadcast_live(
                    call_id,
                    {
                        "type": "transcript",
                        "call_id": call_id,
                        "speaker": seg.speaker,
                        "start_time": seg.start_time,
                        "text": seg.text,
                        "simulated": bool(data.get("simulated", False)),
                    },
                )

                flags = analyzer.analyze(rolling_segments)
                latency_ms = round((time.perf_counter() - t_start) * 1000, 1)
                if flags:
                    latest_flag = flags[-1]
                    alert_payload = {
                        "type": "live_alert",
                        "call_id": call_id,
                        "category": latest_flag.category,
                        "priority": latest_flag.priority,
                        "quote": latest_flag.quote,
                        "reason": latest_flag.reason,
                        "latency_ms": latency_ms,
                    }
                    await ws_manager.broadcast_live(call_id, alert_payload)
                    await ws_manager.broadcast_alert(alert_payload)
    except WebSocketDisconnect:
        ws_manager.disconnect_live(call_id, websocket)


@router.post("/api/live/{call_id}/simulate")
async def trigger_simulated_live_call(
    call_id: str,
    current_user: User = Depends(get_current_user),
):
    """
    Backup demo endpoint: streams a simulated Kannada+English call into the live WebSocket
    with a 'simulated: true' label so judges can see real-time transcript + alert latency.
    """
    demo_lines = [
        ("Prisoner", 1.0, 4.0, "Hello anna, hengiddiya? Court date next week ide."),
        ("Visitor", 4.5, 8.0, "Houdha, lawyer jothe mathadthini. Ellaru chennagiddare."),
        ("Prisoner", 8.5, 13.0, "Listen, Friday night 11 PM gate number 2 hatra ready iru, namma escape plan fix aagide."),
        ("Visitor", 13.5, 17.0, "Sari, bike mathu cash ready madthini."),
    ]
    analyzer = get_threat_analyzer()
    rolling: List[TranscriptSegment] = []

    async def _run_sim():
        for speaker, st, et, text in demo_lines:
            t0 = time.perf_counter()
            seg = TranscriptSegment(speaker=speaker, start_time=st, end_time=et, text=text, confidence=0.92)
            rolling.append(seg)
            await ws_manager.broadcast_live(
                call_id,
                {
                    "type": "transcript",
                    "call_id": call_id,
                    "speaker": speaker,
                    "start_time": st,
                    "text": text,
                    "simulated": True,
                },
            )
            flags = analyzer.analyze(rolling)
            if flags:
                f = flags[-1]
                payload = {
                    "type": "live_alert",
                    "call_id": call_id,
                    "category": f.category,
                    "priority": f.priority,
                    "quote": f.quote,
                    "reason": f.reason,
                    "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
                    "simulated": True,
                }
                await ws_manager.broadcast_live(call_id, payload)
                await ws_manager.broadcast_alert(payload)
            await asyncio.sleep(1.5)

    asyncio.create_task(_run_sim())
    return {"status": "simulation_started", "call_id": call_id}
