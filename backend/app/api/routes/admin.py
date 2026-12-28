from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import hash_password, require_roles
from app.db.session import get_db
from app.models.models import PrivilegedNumber, User
from app.schemas.schemas import PrivilegedNumberCreate, PrivilegedNumberOut, UserCreate, UserOut
from app.services.pipeline import log_audit

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/users", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "supervisor")),
):
    return db.query(User).order_by(User.id.asc()).all()


@router.post("/users", response_model=UserOut)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")
    if payload.role not in {"officer", "supervisor", "admin"}:
        raise HTTPException(status_code=400, detail="Invalid role")

    user = User(
        username=payload.username.strip(),
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role=payload.role,
        jail_name=payload.jail_name.strip(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    log_audit(
        db,
        "user_created",
        "user",
        str(user.id),
        username=current_user.username,
        user_id=current_user.id,
        details=f"Role: {user.role}",
    )
    return user


@router.get("/privileged-numbers", response_model=List[PrivilegedNumberOut])
def list_privileged_numbers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "supervisor", "officer")),
):
    return db.query(PrivilegedNumber).order_by(PrivilegedNumber.id.asc()).all()


@router.post("/privileged-numbers", response_model=PrivilegedNumberOut)
def add_privileged_number(
    payload: PrivilegedNumberCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "supervisor")),
):
    existing = db.query(PrivilegedNumber).filter(PrivilegedNumber.phone_number == payload.phone_number.strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Number already registered")
    item = PrivilegedNumber(phone_number=payload.phone_number.strip(), label=payload.label.strip())
    db.add(item)
    db.commit()
    db.refresh(item)
    log_audit(
        db,
        "privileged_number_added",
        "privileged_number",
        str(item.id),
        username=current_user.username,
        user_id=current_user.id,
        details=f"{item.phone_number} ({item.label})",
    )
    return item


@router.delete("/privileged-numbers/{item_id}")
def delete_privileged_number(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "supervisor")),
):
    item = db.query(PrivilegedNumber).filter(PrivilegedNumber.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Not found")
    db.delete(item)
    db.commit()
    log_audit(
        db,
        "privileged_number_removed",
        "privileged_number",
        str(item_id),
        username=current_user.username,
        user_id=current_user.id,
    )
    return {"ok": True}
