from typing import List

from app.services.llm.base import DetectedFlag, ThreatAnalyzer, verify_quote_in_transcript
from app.services.stt.base import TranscriptSegment


class MockThreatAnalyzer(ThreatAnalyzer):
    """
    Context-aware mock threat analyzer for offline testing & demo.
    Respects sports/cricket context (does NOT flag 'we will finish them' in a match context),
    flags genuine escape/violence plans as high, coded talk as review_needed, etc.
    """

    name = "mock-context-analyzer"

    def analyze(self, segments: List[TranscriptSegment]) -> List[DetectedFlag]:
        full_lower = " ".join(s.text.lower() for s in segments)
        is_sports_context = any(w in full_lower for w in ("rcb", "cricket", "match", "over", "ipl", "film", "movie"))

        flags: List[DetectedFlag] = []
        for seg in segments:
            t = seg.text.lower()

            # Sports / entertainment context guard
            if is_sports_context and "finish them" in t:
                continue

            if ("gate" in t and ("plan" in t or "night" in t or "11 pm" in t)) or "escape" in t:
                flags.append(
                    DetectedFlag(
                        category="escape",
                        priority="high",
                        start_time=seg.start_time,
                        quote=seg.text,
                        reason="Specific time and location ('gate', 'night') indicating a coordinated escape plan.",
                    )
                )
            elif "threat" in t or "if he stops us" in t or "attack" in t or "kill" in t:
                flags.append(
                    DetectedFlag(
                        category="planned_violence",
                        priority="high",
                        start_time=seg.start_time,
                        quote=seg.text,
                        reason="Explicit mention of threatening or harming a prison guard if obstructed.",
                    )
                )
            elif "packet" in t or "stuff" in t or ("cash" in t and "yaarigu gothagbardhu" in t):
                flags.append(
                    DetectedFlag(
                        category="prohibited_activity",
                        priority="review_needed",
                        start_time=seg.start_time,
                        quote=seg.text,
                        reason="Possible coded reference to contraband/cash transfer ('yaarigu gothagbardhu' / 'packet'). Officer review needed.",
                    )
                )
            elif "help me" in t or "emergency" in t or "beating" in t:
                flags.append(
                    DetectedFlag(
                        category="distress",
                        priority="high",
                        start_time=seg.start_time,
                        quote=seg.text,
                        reason="Caller or prisoner expressing urgent distress or safety concern.",
                    )
                )

        return [f for f in flags if verify_quote_in_transcript(f.quote, segments)]
