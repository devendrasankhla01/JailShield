import hashlib
import shutil
import subprocess
from pathlib import Path
from typing import Optional, Tuple


def compute_file_hash(file_path: Path) -> str:
    """Compute SHA-256 hash for tamper detection and chain-of-custody."""
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            sha256.update(chunk)
    return sha256.hexdigest()


def convert_to_16khz_wav(input_path: Path, output_path: Path) -> Tuple[Path, Optional[float]]:
    """
    Convert uploaded audio to 16 kHz WAV using ffmpeg.
    Keeps separate channels if present (up to 2), else mono.
    Returns (output_path, duration_seconds).
    """
    if not shutil.which("ffmpeg"):
        # Fallback if ffmpeg is unavailable in a restricted environment
        return input_path, None

    channels = _probe_channels(input_path)
    target_channels = "2" if channels >= 2 else "1"

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(input_path),
        "-ar",
        "16000",
        "-ac",
        target_channels,
        "-c:a",
        "pcm_s16le",
        str(output_path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg conversion failed: {result.stderr.strip()[:300]}")

    duration = _probe_duration(output_path)
    return output_path, duration


def _probe_channels(file_path: Path) -> int:
    if not shutil.which("ffprobe"):
        return 1
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-select_streams",
        "a:0",
        "-show_entries",
        "stream=channels",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(file_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
    try:
        return int(res.stdout.strip())
    except ValueError:
        return 1


def _probe_duration(file_path: Path) -> Optional[float]:
    if not shutil.which("ffprobe"):
        return None
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(file_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=15)
    try:
        return round(float(res.stdout.strip()), 2)
    except ValueError:
        return None
