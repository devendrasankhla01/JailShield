from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    id: int
    username: str
    full_name: str
    role: str
    jail_name: str
    is_active: bool

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    username: str
    full_name: str
    password: str
    role: str = "officer"
    jail_name: str = "Bengaluru Central Prison"


class SegmentOut(BaseModel):
    id: int
    speaker: str
    start_time: float
    end_time: float
    text: str
    confidence: Optional[float] = None

    class Config:
        from_attributes = True


class SegmentSpeakerUpdate(BaseModel):
    speaker: str


class AlertOut(BaseModel):
    id: int
    recording_id: int
    category: str
    priority: str
    start_time: float
    quote: str
    reason: str
    status: str
    feedback: str
    officer_remarks: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    prisoner_id: Optional[str] = None
    jail_name: Optional[str] = None
    caller_number: Optional[str] = None

    class Config:
        from_attributes = True


class AlertUpdate(BaseModel):
    status: Optional[str] = None
    feedback: Optional[str] = None
    officer_remarks: Optional[str] = None


class RecordingOut(BaseModel):
    id: int
    filename: str
    file_hash: str
    prisoner_id: str
    caller_name: Optional[str] = None
    caller_relation: str
    caller_number: str
    jail_name: str
    call_date: datetime
    duration_seconds: Optional[float] = None
    status: str
    error_message: Optional[str] = None
    low_confidence: bool
    stt_provider: Optional[str] = None
    created_at: datetime
    alert_count: int = 0
    repeated_flagged_number: bool = False

    class Config:
        from_attributes = True


class RecordingDetailOut(RecordingOut):
    segments: List[SegmentOut] = []
    alerts: List[AlertOut] = []


class AuditLogOut(BaseModel):
    id: int
    username: str
    action: str
    item_type: str
    item_id: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PrivilegedNumberCreate(BaseModel):
    phone_number: str
    label: str = "Legal Counsel"


class PrivilegedNumberOut(BaseModel):
    id: int
    phone_number: str
    label: str
    created_at: datetime

    class Config:
        from_attributes = True
