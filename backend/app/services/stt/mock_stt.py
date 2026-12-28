from pathlib import Path
from app.services.stt.base import STTProvider, TranscriptSegment, TranscriptionResult


class MockSTTProvider(STTProvider):
    """
    Deterministic mock STT provider for offline/hackathon development.
    Produces realistic Kannada-English codemix transcripts based on filename hints.
    """

    name = "mock"

    def transcribe_file(self, audio_path: Path, language_code: str = "kn-IN") -> TranscriptionResult:
        fname = audio_path.name.lower()

        if "cricket" in fname or "normal" in fname or "benign" in fname:
            segments = [
                TranscriptSegment("Prisoner", 0.5, 4.2, "Hello anna, hengiddiya? Mane kade ella chennagidya?", 0.94),
                TranscriptSegment("Visitor", 4.5, 8.8, "Chennagiddini thamma. Amma kooda chanagiddare, ninna bagge kelthidru.", 0.92),
                TranscriptSegment("Prisoner", 9.1, 14.0, "Ninna RCB match nodidya? Last over alli we will finish them antha ansiddu!", 0.91),
                TranscriptSegment("Visitor", 14.3, 18.6, "Houdhu, sakkath aagithu! Next Sunday mathadthini, take care.", 0.95),
            ]
            return TranscriptionResult(provider=self.name, segments=segments, low_confidence=False, duration_seconds=19.0)

        if "noise" in fname or "unclear" in fname:
            segments = [
                TranscriptSegment("Prisoner", 1.0, 5.5, "Hello... kelisthidya? Signal sari illa...", 0.42),
                TranscriptSegment("Visitor", 6.0, 11.2, "Aa packet bagge... naale... gate hatra...", 0.38),
            ]
            return TranscriptionResult(provider=self.name, segments=segments, low_confidence=True, duration_seconds=12.0)

        # Default demo threat/escape/contraband sample
        segments = [
            TranscriptSegment("Prisoner", 0.8, 5.1, "Kelisthidya? Namma plan ready aagide, Friday night 11 PM gate number 2.", 0.91),
            TranscriptSegment("Visitor", 5.4, 9.6, "Nija na? Bike mathu cash naale ready madthini, yaarigu gothagbardhu.", 0.89),
            TranscriptSegment("Prisoner", 10.0, 15.2, "Suresh jothe mathadu, avanu aa guard ge threat madbeku if he stops us.", 0.88),
            TranscriptSegment("Visitor", 15.6, 19.8, "Sari, naale court visit time alli ellaru ready irthare.", 0.90),
        ]
        return TranscriptionResult(provider=self.name, segments=segments, low_confidence=False, duration_seconds=20.0)
