from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.models import Alert, AuditLog, Recording, User
from app.schemas.schemas import AuditLogOut
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_recordings = db.query(Recording).count()
    flagged_conversations = (
        db.query(Recording.id).join(Alert, Alert.recording_id == Recording.id).distinct().count()
    )
    pending_reviews = db.query(Alert).filter(Alert.status.in_(["new", "escalated"])).count()
    live_calls = len(ws_manager.live_calls)

    # Category breakdown
    category_rows = (
        db.query(Alert.category, func.count(Alert.id))
        .group_by(Alert.category)
        .all()
    )
    by_category = {cat: count for cat, count in category_rows}

    # Status flow breakdown
    status_rows = (
        db.query(Alert.status, func.count(Alert.id))
        .group_by(Alert.status)
        .all()
    )
    by_status = {st: count for st, count in status_rows}

    # Officer feedback accuracy (precision on reviewed alerts)
    correct_count = db.query(Alert).filter(Alert.feedback == "correct").count()
    false_count = db.query(Alert).filter(Alert.feedback == "false_alert").count()
    reviewed_feedback_total = correct_count + false_count
    accuracy_pct = round((correct_count / reviewed_feedback_total) * 100, 1) if reviewed_feedback_total > 0 else None

    return {
        "total_recordings": total_recordings,
        "live_calls": live_calls,
        "flagged_conversations": flagged_conversations,
        "pending_reviews": pending_reviews,
        "by_category": by_category,
        "by_status": by_status,
        "feedback_stats": {
            "correct": correct_count,
            "false_alert": false_count,
            "accuracy_pct": accuracy_pct,
        },
    }


@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
