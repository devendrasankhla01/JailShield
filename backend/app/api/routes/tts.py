from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.core.config import settings
from app.core.security import get_current_user
from app.models.models import User

router = APIRouter(prefix="/api/tts", tags=["tts"])


class TTSRequest(BaseModel):
    text: str


@router.post("")
def text_to_speech(
    payload: TTSRequest,
    current_user: User = Depends(get_current_user),
):
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text must not be empty.")
    if len(text) > 3500:
        raise HTTPException(
            status_code=400,
            detail=f"Text exceeds 3500 character limit (got {len(text)}).",
        )
    if not settings.SARVAM_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="SARVAM_API_KEY is not configured in backend .env.",
        )

    try:
        from sarvamai import SarvamAI

        client = SarvamAI(api_subscription_key=settings.SARVAM_API_KEY)
        audio_stream = client.text_to_speech.convert_stream(
            text=text,
            language_code="kn-IN",
            model="bulbul:v4-flash",
            speaker="shubh_enhi_ads",
            pace=1.0,
            speech_sample_rate=24000,
            output_audio_codec="mp3",
        )
        return StreamingResponse(
            audio_stream,
            media_type="audio/mpeg",
            headers={"Content-Disposition": 'inline; filename="sarvam_tts.mp3"'},
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Sarvam TTS error: {exc}") from exc
