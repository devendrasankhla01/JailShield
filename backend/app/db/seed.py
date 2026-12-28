from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.models import Alert, AuditLog, PrivilegedNumber, Recording, Segment, User


def seed_initial_data(db: Session) -> None:
    """Seed demo users, privileged lawyer number, and 2 sample calls if DB is empty."""
    if db.query(User).count() > 0:
        return

    officer = User(
        username="officer",
        full_name="Inspector Rajesh Kumar",
        hashed_password=hash_password("officer123"),
        role="officer",
        jail_name="Bengaluru Central Prison",
    )
    supervisor = User(
        username="supervisor",
        full_name="Supt. Kavitha Rao",
        hashed_password=hash_password("supervisor123"),
        role="supervisor",
        jail_name="Bengaluru Central Prison",
    )
    admin = User(
        username="admin",
        full_name="System Admin",
        hashed_password=hash_password("admin123"),
        role="admin",
        jail_name="Karnataka Prisons HQ",
    )
    db.add_all([officer, supervisor, admin])
    db.commit()
    db.refresh(officer)

    db.add(PrivilegedNumber(phone_number="+919845000000", label="Adv. Ramesh (Legal Counsel)"))
    db.commit()

    now = datetime.now(timezone.utc)

    # Sample 1: Benign cricket conversation ("we will finish them" NOT flagged)
    rec1 = Recording(
        filename="01_cricket_benign_kn_en.wav",
        file_path="sample_cricket.wav",
        file_hash="a" * 64,
        prisoner_id="KA-BLR-1042",
        caller_name="Manjunath",
        caller_relation="Brother",
        caller_number="+919900112233",
        jail_name="Bengaluru Central Prison",
        call_date=now - timedelta(hours=3),
        duration_seconds=19.0,
        status="done",
        low_confidence=False,
        stt_provider="mock",
        uploaded_by_id=officer.id,
    )
    db.add(rec1)
    db.commit()
    db.refresh(rec1)

    db.add_all(
        [
            Segment(recording_id=rec1.id, speaker="Prisoner", start_time=0.5, end_time=4.2, text="Hello anna, hengiddiya? Mane kade ella chennagidya?", confidence=0.94),
            Segment(recording_id=rec1.id, speaker="Visitor", start_time=4.5, end_time=8.8, text="Chennagiddini thamma. Amma kooda chanagiddare, ninna bagge kelthidru.", confidence=0.92),
            Segment(recording_id=rec1.id, speaker="Prisoner", start_time=9.1, end_time=14.0, text="Ninna RCB match nodidya? Last over alli we will finish them antha ansiddu!", confidence=0.91),
            Segment(recording_id=rec1.id, speaker="Visitor", start_time=14.3, end_time=18.6, text="Houdhu, sakkath aagithu! Next Sunday mathadthini, take care.", confidence=0.95),
        ]
    )

    # Sample 2: Coordinated escape & threat conversation (Flagged High)
    rec2 = Recording(
        filename="02_escape_threat_kn_en.wav",
        file_path="sample_escape.wav",
        file_hash="b" * 64,
        prisoner_id="KA-BLR-2089",
        caller_name="Unknown Associate",
        caller_relation="Friend",
        caller_number="+919880445566",
        jail_name="Bengaluru Central Prison",
        call_date=now - timedelta(minutes=45),
        duration_seconds=20.0,
        status="done",
        low_confidence=False,
        stt_provider="mock",
        uploaded_by_id=officer.id,
    )
    db.add(rec2)
    db.commit()
    db.refresh(rec2)

    db.add_all(
        [
            Segment(recording_id=rec2.id, speaker="Prisoner", start_time=0.8, end_time=5.1, text="Kelisthidya? Namma plan ready aagide, Friday night 11 PM gate number 2.", confidence=0.91),
            Segment(recording_id=rec2.id, speaker="Visitor", start_time=5.4, end_time=9.6, text="Nija na? Bike mathu cash naale ready madthini, yaarigu gothagbardhu.", confidence=0.89),
            Segment(recording_id=rec2.id, speaker="Prisoner", start_time=10.0, end_time=15.2, text="Suresh jothe mathadu, avanu aa guard ge threat madbeku if he stops us.", confidence=0.88),
        ]
    )

    db.add_all(
        [
            Alert(
                recording_id=rec2.id,
                category="escape",
                priority="high",
                start_time=0.8,
                quote="Kelisthidya? Namma plan ready aagide, Friday night 11 PM gate number 2.",
                reason="Specific time and location ('Friday night 11 PM', 'gate number 2') indicating a coordinated escape plan.",
                status="new",
                feedback="none",
            ),
            Alert(
                recording_id=rec2.id,
                category="planned_violence",
                priority="high",
                start_time=10.0,
                quote="Suresh jothe mathadu, avanu aa guard ge threat madbeku if he stops us.",
                reason="Explicit mention of threatening a prison guard if obstructed.",
                status="new",
                feedback="none",
            ),
        ]
    )

    db.add(
        AuditLog(
            user_id=officer.id,
            username="system",
            action="seed_initialized",
            item_type="system",
            item_id="init",
            details="Initialized demo users, privileged lawyer number, and 2 sample calls.",
        )
    )
    db.commit()
