from app.core.config import settings
from app.services.stt.base import STTProvider
from app.services.stt.mock_stt import MockSTTProvider
from app.services.stt.sarvam_stt import SarvamSTTProvider


def get_stt_provider() -> STTProvider:
    provider = settings.STT_PROVIDER.lower().strip()
    if provider == "sarvam":
        return SarvamSTTProvider()
    return MockSTTProvider()
