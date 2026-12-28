from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional


@dataclass
class TranscriptSegment:
    speaker: str
    start_time: float
    end_time: float
    text: str
    confidence: Optional[float] = None


@dataclass
class TranscriptionResult:
    provider: str
    segments: List[TranscriptSegment]
    low_confidence: bool = False
    duration_seconds: Optional[float] = None


class STTProvider(ABC):
    name: str = "base"

    @abstractmethod
    def transcribe_file(self, audio_path: Path, language_code: str = "kn-IN") -> TranscriptionResult:
        """Transcribe an audio file into speaker-separated timestamped segments."""
        raise NotImplementedError
