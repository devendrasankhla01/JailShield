import json
from typing import List

import httpx

from app.core.config import settings
from app.services.llm.base import (
    SYSTEM_PROMPT,
    VALID_CATEGORIES,
    VALID_PRIORITIES,
    DetectedFlag,
    ThreatAnalyzer,
    format_transcript,
    verify_quote_in_transcript,
)
from app.services.stt.base import TranscriptSegment


class OpenAICompatibleAnalyzer(ThreatAnalyzer):
    """
    Calls any OpenAI-compatible chat completions API (OpenAI, Gemini OpenAI compat, vLLM, Ollama)
    with JSON output and verifies returned quotes against the transcript.
    """

    name = "openai-compatible"

    def analyze(self, segments: List[TranscriptSegment]) -> List[DetectedFlag]:
        if not settings.LLM_API_KEY:
            raise RuntimeError("LLM_API_KEY is not configured")

        transcript_text = format_transcript(segments)
        if not transcript_text.strip():
            return []

        url = f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions"
        headers = {
            "Authorization": f"Bearer {settings.LLM_API_KEY}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": settings.LLM_MODEL,
            "temperature": 0.1,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"Transcript:\n{transcript_text}"},
            ],
        }

        with httpx.Client(timeout=60.0) as client:
            resp = client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()

        content = data["choices"][0]["message"]["content"]
        parsed = json.loads(content)
        raw_flags = parsed.get("flags", [])

        verified: List[DetectedFlag] = []
        for item in raw_flags:
            quote = str(item.get("quote", "")).strip()
            if not verify_quote_in_transcript(quote, segments):
                continue
            category = str(item.get("category", "threat")).strip().lower()
            if category not in VALID_CATEGORIES:
                category = "threat"
            priority = str(item.get("priority", "medium")).strip().lower()
            if priority not in VALID_PRIORITIES:
                priority = "medium"
            verified.append(
                DetectedFlag(
                    category=category,
                    priority=priority,
                    start_time=float(item.get("start_time", 0.0)),
                    quote=quote,
                    reason=str(item.get("reason", "Flagged by AI context analyzer")).strip(),
                )
            )
        return verified
