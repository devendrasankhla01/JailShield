from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.session import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    full_name = Column(String(128), nullable=False)
    hashed_password = Column(String(256), nullable=False)
    role = Column(String(32), nullable=False, default="officer")  # officer | supervisor | admin
    jail_name = Column(String(128), nullable=False, default="Bengaluru Central Prison")
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Recording(Base):
    __tablename__ = "recordings"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(256), nullable=False)
    file_path = Column(String(512), nullable=False)
    processed_path = Column(String(512), nullable=True)
    file_hash = Column(String(128), nullable=False)
    prisoner_id = Column(String(64), index=True, nullable=False)
    caller_name = Column(String(128), nullable=True)
    caller_relation = Column(String(64), nullable=False, default="Family")
    caller_number = Column(String(32), index=True, nullable=False)
    jail_name = Column(String(128), nullable=False, default="Bengaluru Central Prison")
    call_date = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    duration_seconds = Column(Float, nullable=True)
    status = Column(String(32), index=True, nullable=False, default="uploaded")
    # uploaded | transcribing | analysing | done | failed | excluded_privileged
    error_message = Column(Text, nullable=True)
    low_confidence = Column(Boolean, default=False, nullable=False)
    stt_provider = Column(String(64), nullable=True)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    segments = relationship("Segment", back_populates="recording", cascade="all, delete-orphan", order_by="Segment.start_time")
    alerts = relationship("Alert", back_populates="recording", cascade="all, delete-orphan", order_by="Alert.start_time")


class Segment(Base):
    __tablename__ = "segments"

    id = Column(Integer, primary_key=True, index=True)
    recording_id = Column(Integer, ForeignKey("recordings.id", ondelete="CASCADE"), index=True, nullable=False)
    speaker = Column(String(64), nullable=False, default="Speaker 1")
    start_time = Column(Float, nullable=False, default=0.0)
    end_time = Column(Float, nullable=False, default=0.0)
    text = Column(Text, nullable=False)
    confidence = Column(Float, nullable=True)

    recording = relationship("Recording", back_populates="segments")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    recording_id = Column(Integer, ForeignKey("recordings.id", ondelete="CASCADE"), index=True, nullable=False)
    category = Column(String(64), index=True, nullable=False)
    # threat | abuse | intimidation | planned_violence | escape | prohibited_activity | distress
    priority = Column(String(32), index=True, nullable=False, default="medium")
    # low | medium | high | review_needed
    start_time = Column(Float, nullable=False, default=0.0)
    quote = Column(Text, nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(String(32), index=True, nullable=False, default="new")
    # new | acknowledged | escalated | closed
    feedback = Column(String(32), nullable=False, default="none")
    # none | correct | false_alert
    officer_remarks = Column(Text, nullable=True)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    recording = relationship("Recording", back_populates="alerts")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    username = Column(String(64), nullable=False, default="system")
    action = Column(String(128), index=True, nullable=False)
    item_type = Column(String(64), nullable=False)
    item_id = Column(String(64), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class PrivilegedNumber(Base):
    __tablename__ = "privileged_numbers"

    id = Column(Integer, primary_key=True, index=True)
    phone_number = Column(String(32), unique=True, index=True, nullable=False)
    label = Column(String(128), nullable=False, default="Legal Counsel")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
