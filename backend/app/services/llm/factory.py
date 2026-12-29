from app.core.config import settings
from app.services.llm.base import ThreatAnalyzer
from app.services.llm.mock_analyzer import MockThreatAnalyzer
from app.services.llm.openai_analyzer import OpenAICompatibleAnalyzer
from app.services.llm.sarvam_analyzer import SarvamThreatAnalyzer


def get_threat_analyzer() -> ThreatAnalyzer:
    provider = settings.LLM_PROVIDER.lower().strip()
    if provider == "sarvam":
        return SarvamThreatAnalyzer()
    if provider == "openai_compatible":
        return OpenAICompatibleAnalyzer()
    return MockThreatAnalyzer()
