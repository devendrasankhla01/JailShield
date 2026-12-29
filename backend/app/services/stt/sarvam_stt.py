from pathlib import Path
from typing import List

from app.core.config import settings
from app.services.stt.base import STTProvider, TranscriptSegment, TranscriptionResult


class SarvamSTTProvider(STTProvider):
    """
    Sarvam AI Batch STT with Diarization (saaras:v4, codemix, kn-IN).
    Requires `sarvamai` package and SARVAM_API_KEY in .env.
    """

    name = "sarvam:saaras-v4"

    def transcribe_file(self, audio_path: Path, language_code: str = "kn-IN") -> TranscriptionResult:
        if not settings.SARVAM_API_KEY:
            raise RuntimeError("SARVAM_API_KEY is not configured")

        try:
            from sarvamai import SarvamAI
        except ImportError as exc:
            raise RuntimeError("sarvamai package is not installed. Run: pip install sarvamai") from exc

        import json
        import tempfile

        client = SarvamAI(api_subscription_key=settings.SARVAM_API_KEY)
        job = client.speech_to_text_job.create_job(
            model="saaras:v4",
            mode="codemix",
            language_code=language_code,
            with_diarization=True,
            num_speakers=2,
        )
        job.upload_files(file_paths=[str(audio_path)])
        job.start()
        job.wait_until_complete(poll_interval=2)

        with tempfile.TemporaryDirectory() as tmpdir:
            job.download_outputs(output_dir=tmpdir)
            json_files = list(Path(tmpdir).glob("*.json"))
            if not json_files:
                raise RuntimeError("Sarvam job completed but produced no JSON output")

            data = json.loads(json_files[0].read_text(encoding="utf-8"))
            entries = data.get("diarized_transcript", {}).get("entries", [])
            segments: List[TranscriptSegment] = []
            for entry in entries:
                segments.append(
                    TranscriptSegment(
                        speaker=f"Speaker {entry.get('speaker_id', '1')}",
                        start_time=float(entry.get("start_time_seconds", 0.0)),
                        end_time=float(entry.get("end_time_seconds", 0.0)),
                        text=entry.get("transcript", "").strip(),
                        confidence=entry.get("confidence"),
                    )
                )

        low_conf = any((s.confidence is not None and s.confidence < 0.6) for s in segments) or len(segments) == 0
        return TranscriptionResult(provider=self.name, segments=segments, low_confidence=low_conf)
