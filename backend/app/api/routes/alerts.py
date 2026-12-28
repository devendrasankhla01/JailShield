from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.models import Alert, Recording, User
from app.schemas.schemas import AlertOut, AlertUpdate
from app.services.pipeline import log_audit

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


def _to_alert_out(a: Alert) -> AlertOut:
    rec = a.recording
    return AlertOut(
        id=a.id,
        recording_id=a.recording_id,
        category=a.category,
        priority=a.priority,
        start_time=a.start_time,
        quote=a.quote,
        reason=a.reason,
        status=a.status,
        feedback=a.feedback,
        officer_remarks=a.officer_remarks,
        created_at=a.created_at,
        updated_at=a.updated_at,
        prisoner_id=rec.prisoner_id if rec else None,
        jail_name=rec.jail_name if rec else None,
        caller_number=rec.caller_number if rec else None,
    )


@router.get("", response_model=List[AlertOut])
def list_alerts(
    category: Optional[str] = None,
    priority: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    jail: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Alert).join(Recording, Recording.id == Alert.recording_id)
    if category:
        query = query.filter(Alert.category == category)
    if priority:
        query = query.filter(Alert.priority == priority)
    if status_filter:
        query = query.filter(Alert.status == status_filter)
    if jail:
        query = query.filter(Recording.jail_name == jail)

    alerts = query.order_by(Alert.created_at.desc()).all()
    return [_to_alert_out(a) for a in alerts]


@router.patch("/{alert_id}", response_model=AlertOut)
def update_alert(
    alert_id: int,
    payload: AlertUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    changes = []
    if payload.status is not None:
        if payload.status not in {"new", "acknowledged", "escalated", "closed"}:
            raise HTTPException(status_code=400, detail="Invalid alert status")
        changes.append(f"status: {alert.status} -> {payload.status}")
        alert.status = payload.status

    if payload.feedback is not None:
        if payload.feedback not in {"none", "correct", "false_alert"}:
            raise HTTPException(status_code=400, detail="Invalid feedback value")
        changes.append(f"feedback: {alert.feedback} -> {payload.feedback}")
        alert.feedback = payload.feedback

    if payload.officer_remarks is not None:
        alert.officer_remarks = payload.officer_remarks
        changes.append("remarks updated")

    alert.reviewed_by_id = current_user.id
    db.commit()
    db.refresh(alert)

    log_audit(
        db,
        "alert_updated",
        "alert",
        str(alert.id),
        username=current_user.username,
        user_id=current_user.id,
        details=", ".join(changes) if changes else "reviewed",
    )
    return _to_alert_out(alert)
