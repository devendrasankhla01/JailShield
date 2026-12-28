import asyncio
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.models import Alert, AuditLog, PrivilegedNumber, Recording, Segment
from app.services.audio import convert_to_16khz_wav
from app.services.llm.factory import get_threat_analyzer
from app.services.stt.factory import get_stt_provider
from app.services.ws_manager import ws_manager


def is_privileged_number(db: Session, phone_number: str) -> bool:
    normalized = phone_number.strip().replace(" ", "").replace("-", "")
    numbers = db.query(PrivilegedNumber).all()
    return any(
        n.phone_number.strip().replace(" ", "").replace("-", "") == normalized
        for n in numbers
    )


def log_audit(
    db: Session,
    action: str,
    item_type: str,
    item_id: str,
    username: str = "system",
    user_id: int | None = None,
    details: str | None = None,
):
    entry = AuditLog(
        user_id=user_id,
        username=username,
        action=action,
        item_type=item_type,
        item_id=str(item_id),
        details=details,
    )
    db.add(entry)
    db.commit()


def process_recording_sync(recording_id: int) -> None:
    """
    Full Module 1 background pipeline:
    1. Check lawyer/privileged exclusion
    2. Convert audio with ffmpeg (16 kHz)
    3. Transcribe with swappable STT provider
    4. Analyze full transcript with swappable LLM analyzer
    5. Verify quotes & persist segments + alerts
    """
    db = SessionLocal()
    try:
        rec = db.query(Recording).filter(Recording.id == recording_id).first()
        if not rec:
            return

        if is_privileged_number(db, rec.caller_number):
            rec.status = "excluded_privileged"
            rec.error_message = "Call excluded: caller number belongs to registered legal counsel."
            db.commit()
            log_audit(db, "recording_excluded_privileged", "recording", str(rec.id), details=rec.caller_number)
            return

        rec.status = "transcribing"
        rec.error_message = None
        db.commit()

        raw_path = Path(rec.file_path)
        wav_path = settings.upload_path / f"proc_{rec.id}.wav"
        try:
            processed_path, duration = convert_to_16khz_wav(raw_path, wav_path)
            rec.processed_path = str(processed_path)
            if duration is not None:
                rec.duration_seconds = duration
            db.commit()
        except Exception as conv_err:
            # Non-fatal if raw file is still readable by STT, otherwise fail clearly
            rec.error_message = f"Audio conversion warning: {conv_err}"
            processed_path = raw_path
            db.commit()

        stt = get_stt_provider()
        stt_result = stt.transcribe_file(processed_path)
        rec.stt_provider = stt_result.provider
        rec.low_confidence = stt_result.low_confidence
        if rec.duration_seconds is None and stt_result.duration_seconds is not None:
            rec.duration_seconds = stt_result.duration_seconds

        # Clear old segments/alerts on retry
        db.query(Segment).filter(Segment.recording_id == rec.id).delete()
        db.query(Alert).filter(Alert.recording_id == rec.id).delete()

        for seg in stt_result.segments:
            db.add(
                Segment(
                    recording_id=rec.id,
                    speaker=seg.speaker,
                    start_time=seg.start_time,
                    end_time=seg.end_time,
                    text=seg.text,
                    confidence=seg.confidence,
                )
            )
        rec.status = "analysing"
        db.commit()

        analyzer = get_threat_analyzer()
        flags = analyzer.analyze(stt_result.segments)

        created_alerts = []
        for flag in flags:
            alert = Alert(
                recording_id=rec.id,
                category=flag.category,
                priority=flag.priority,
                start_time=flag.start_time,
                quote=flag.quote,
                reason=flag.reason,
                status="new",
                feedback="none",
            )
            db.add(alert)
            created_alerts.append(alert)

        rec.status = "done"
        db.commit()

        log_audit(
            db,
            "recording_processed",
            "recording",
            str(rec.id),
            details=f"Segments: {len(stt_result.segments)}, Flags: {len(created_alerts)}, STT: {stt_result.provider}",
        )

        # Broadcast new alerts over WebSocket if event loop is available
        if created_alerts:
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    for a in created_alerts:
                        loop.create_task(
                            ws_manager.broadcast_alert(
                                {
                                    "type": "new_alert",
                                    "alert_id": a.id,
                                    "recording_id": rec.id,
                                    "prisoner_id": rec.prisoner_id,
                                    "category": a.category,
                                    "priority": a.priority,
                                    "quote": a.quote,
                                    "reason": a.reason,
                                }
                            )
                        )
            except RuntimeError:
                pass

    except Exception as exc:
        rec = db.query(Recording).filter(Recording.id == recording_id).first()
        if rec:
            rec.status = "failed"
            rec.error_message = str(exc)
            db.commit()
            log_audit(db, "recording_failed", "recording", str(rec.id), details=str(exc))
    finally:
        db.close()
