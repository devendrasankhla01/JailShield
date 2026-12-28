import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.models import Alert, Recording, Segment, User
from app.schemas.schemas import RecordingDetailOut, RecordingOut, SegmentOut, SegmentSpeakerUpdate
from app.services.audio import compute_file_hash
from app.services.pipeline import log_audit, process_recording_sync

router = APIRouter(prefix="/api/recordings", tags=["recordings"])


def _to_recording_out(rec: Recording, db: Session) -> RecordingOut:
    alert_count = len(rec.alerts)
    # Check if caller_number has >= 2 recordings with alerts
    flagged_calls_same_number = (
        db.query(Recording.id)
        .join(Alert, Alert.recording_id == Recording.id)
        .filter(Recording.caller_number == rec.caller_number)
        .distinct()
        .count()
    )
    return RecordingOut(
        id=rec.id,
        filename=rec.filename,
        file_hash=rec.file_hash,
        prisoner_id=rec.prisoner_id,
        caller_name=rec.caller_name,
        caller_relation=rec.caller_relation,
        caller_number=rec.caller_number,
        jail_name=rec.jail_name,
        call_date=rec.call_date,
        duration_seconds=rec.duration_seconds,
        status=rec.status,
        error_message=rec.error_message,
        low_confidence=rec.low_confidence,
        stt_provider=rec.stt_provider,
        created_at=rec.created_at,
        alert_count=alert_count,
        repeated_flagged_number=flagged_calls_same_number >= 2,
    )


@router.get("", response_model=List[RecordingOut])
def list_recordings(
    q: Optional[str] = Query(None, description="Search keyword in transcript, prisoner ID, or caller"),
    category: Optional[str] = None,
    jail: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Recording)
    if jail:
        query = query.filter(Recording.jail_name == jail)
    if status_filter:
        query = query.filter(Recording.status == status_filter)
    if category:
        query = query.join(Alert, Alert.recording_id == Recording.id).filter(Alert.category == category).distinct()
    if q:
        like = f"%{q}%"
        matching_seg_ids = (
            db.query(Segment.recording_id).filter(Segment.text.ilike(like)).distinct().subquery()
        )
        query = query.filter(
            (Recording.prisoner_id.ilike(like))
            | (Recording.caller_number.ilike(like))
            | (Recording.caller_name.ilike(like))
            | (Recording.filename.ilike(like))
            | (Recording.id.in_(matching_seg_ids))
        )

    recordings = query.order_by(Recording.created_at.desc()).all()
    return [_to_recording_out(r, db) for r in recordings]


@router.post("", response_model=RecordingOut)
def upload_recording(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    prisoner_id: str = Form(...),
    caller_name: Optional[str] = Form(None),
    caller_relation: str = Form("Family"),
    caller_number: str = Form(...),
    jail_name: str = Form("Bengaluru Central Prison"),
    call_date: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename")

    safe_name = f"{int(datetime.now(timezone.utc).timestamp())}_{Path(file.filename).name}"
    dest_path = settings.upload_path / safe_name

    with open(dest_path, "wb") as out:
        shutil.copyfileobj(file.file, out)

    if dest_path.stat().st_size == 0:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty")

    file_hash = compute_file_hash(dest_path)
    parsed_date = datetime.now(timezone.utc)
    if call_date:
        try:
            parsed_date = datetime.fromisoformat(call_date.replace("Z", "+00:00"))
        except ValueError:
            pass

    rec = Recording(
        filename=file.filename,
        file_path=str(dest_path),
        file_hash=file_hash,
        prisoner_id=prisoner_id.strip(),
        caller_name=caller_name.strip() if caller_name else None,
        caller_relation=caller_relation.strip(),
        caller_number=caller_number.strip(),
        jail_name=jail_name.strip(),
        call_date=parsed_date,
        status="uploaded",
        uploaded_by_id=current_user.id,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    log_audit(
        db,
        "recording_uploaded",
        "recording",
        str(rec.id),
        username=current_user.username,
        user_id=current_user.id,
        details=f"Prisoner {rec.prisoner_id}, hash {rec.file_hash[:12]}...",
    )

    background_tasks.add_task(process_recording_sync, rec.id)
    return _to_recording_out(rec, db)


@router.get("/{recording_id}", response_model=RecordingDetailOut)
def get_recording(
    recording_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rec = db.query(Recording).filter(Recording.id == recording_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recording not found")
    base = _to_recording_out(rec, db)
    return RecordingDetailOut(
        **base.model_dump(),
        segments=rec.segments,
        alerts=[
            {
                "id": a.id,
                "recording_id": a.recording_id,
                "category": a.category,
                "priority": a.priority,
                "start_time": a.start_time,
                "quote": a.quote,
                "reason": a.reason,
                "status": a.status,
                "feedback": a.feedback,
                "officer_remarks": a.officer_remarks,
                "created_at": a.created_at,
                "updated_at": a.updated_at,
                "prisoner_id": rec.prisoner_id,
                "jail_name": rec.jail_name,
                "caller_number": rec.caller_number,
            }
            for a in rec.alerts
        ],
    )


@router.post("/{recording_id}/retry", response_model=RecordingOut)
def retry_recording(
    recording_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rec = db.query(Recording).filter(Recording.id == recording_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recording not found")
    rec.status = "uploaded"
    rec.error_message = None
    db.commit()
    log_audit(db, "recording_retried", "recording", str(rec.id), username=current_user.username, user_id=current_user.id)
    background_tasks.add_task(process_recording_sync, rec.id)
    return _to_recording_out(rec, db)


@router.get("/{recording_id}/audio")
def stream_audio(
    recording_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rec = db.query(Recording).filter(Recording.id == recording_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recording not found")
    target = Path(rec.processed_path) if rec.processed_path and Path(rec.processed_path).exists() else Path(rec.file_path)
    if not target.exists():
        raise HTTPException(status_code=404, detail="Audio file not present on disk (seeded demo record)")
    return FileResponse(path=str(target), filename=rec.filename)


@router.patch("/{recording_id}/segments/{segment_id}", response_model=SegmentOut)
def update_segment_speaker(
    recording_id: int,
    segment_id: int,
    payload: SegmentSpeakerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    seg = db.query(Segment).filter(Segment.id == segment_id, Segment.recording_id == recording_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found")
    old_speaker = seg.speaker
    seg.speaker = payload.speaker.strip()
    db.commit()
    db.refresh(seg)
    log_audit(
        db,
        "speaker_label_corrected",
        "segment",
        str(seg.id),
        username=current_user.username,
        user_id=current_user.id,
        details=f"{old_speaker} -> {seg.speaker}",
    )
    return seg
