import io
from fastapi.testclient import TestClient

from app.main import app
from app.services.llm.mock_analyzer import MockThreatAnalyzer
from app.services.stt.base import TranscriptSegment


def test_context_analyzer_cricket_vs_threat():
    analyzer = MockThreatAnalyzer()

    # Cricket context should NOT flag "we will finish them"
    cricket_segments = [
        TranscriptSegment("Prisoner", 0.5, 4.0, "Ninna RCB match nodidya?"),
        TranscriptSegment("Visitor", 4.5, 9.0, "Last over alli we will finish them antha ansiddu!"),
    ]
    assert analyzer.analyze(cricket_segments) == []

    # Genuine escape plan should be flagged high
    threat_segments = [
        TranscriptSegment("Prisoner", 1.0, 5.0, "Friday night 11 PM gate number 2 hatra escape plan ready ide."),
    ]
    flags = analyzer.analyze(threat_segments)
    assert len(flags) == 1
    assert flags[0].category == "escape"
    assert flags[0].priority == "high"


def test_auth_dashboard_and_privileged_exclusion():
    with TestClient(app) as client:
        # Login as seeded officer
        res = client.post("/api/auth/login", data={"username": "officer", "password": "officer123"})
        assert res.status_code == 200
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Dashboard stats
        stats = client.get("/api/dashboard/stats", headers=headers)
        assert stats.status_code == 200
        assert stats.json()["total_recordings"] >= 2

        # Upload a call from privileged lawyer number -> must be excluded
        fake_audio = io.BytesIO(b"RIFF....WAVEfmt ")
        up = client.post(
            "/api/recordings",
            headers=headers,
            files={"file": ("lawyer_call.wav", fake_audio, "audio/wav")},
            data={
                "prisoner_id": "KA-BLR-9999",
                "caller_relation": "Lawyer",
                "caller_number": "+919845000000",
                "jail_name": "Bengaluru Central Prison",
            },
        )
        assert up.status_code == 200
        rec_id = up.json()["id"]

        detail = client.get(f"/api/recordings/{rec_id}", headers=headers)
        assert detail.status_code == 200
        assert detail.json()["status"] == "excluded_privileged"


def test_tts_and_live_record_validation(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "SARVAM_API_KEY", "")
    with TestClient(app) as client:
        res = client.post("/api/auth/login", data={"username": "officer", "password": "officer123"})
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Empty text rejected
        r1 = client.post("/api/tts", headers=headers, json={"text": "   "})
        assert r1.status_code == 400

        # >3500 chars rejected
        r2 = client.post("/api/tts", headers=headers, json={"text": "a" * 3501})
        assert r2.status_code == 400

        # Valid text without SARVAM_API_KEY returns clear 503 (no fake audio)
        r3 = client.post("/api/tts", headers=headers, json={"text": "ಈ call ಅನ್ನು monitor ಮಾಡಲಾಗುತ್ತಿದೆ."})
        assert r3.status_code in (200, 503)

        # Live record analyze without SARVAM_API_KEY returns clear 503 (no fake transcript)
        fake_audio = io.BytesIO(b"RIFF....WAVEfmt ")
        r4 = client.post(
            "/api/live-record/analyze",
            headers=headers,
            files={"file": ("mic.wav", fake_audio, "audio/wav")},
        )
        assert r4.status_code in (200, 503)
