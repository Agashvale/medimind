"""
Voice I/O for MediMind.
STT : Groq Whisper (whisper-large-v3) — free tier, same model as ChatGPT voice.
TTS : gTTS (Google Text-to-Speech) — free, no API key needed.
"""

import os
import io
import re
import base64
import tempfile
from dotenv import load_dotenv

# Minimum WAV size before sending to Whisper (~0.5 s of 16 kHz 16-bit mono)
_MIN_BYTES = 16_000


def _get_groq_client():
    load_dotenv(override=True)
    key = os.getenv("GROQ_API_KEY", "").strip()
    from groq import Groq
    return Groq(api_key=key)


def transcribe_audio(audio_bytes: bytes) -> str:
    """
    Transcribe audio with Groq Whisper (whisper-large-v3).
    Returns:
      - transcript string  on success
      - "[too_short]"      if recording is too short (< 0.5 s)
      - "[error]"          on any other failure
    """
    if not audio_bytes or len(audio_bytes) < _MIN_BYTES:
        return "[too_short]"

    tmp_path = None
    try:
        client = _get_groq_client()

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        with open(tmp_path, "rb") as f:
            result = client.audio.transcriptions.create(
                model="whisper-large-v3",
                file=("audio.wav", f, "audio/wav"),
                response_format="text",
                language="en",
            )

        text = result if isinstance(result, str) else result.text
        return text.strip()

    except Exception as e:
        if "too short" in str(e).lower():
            return "[too_short]"
        return "[error]"
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


def text_to_speech(text: str) -> str:
    """
    Convert text to speech with gTTS (British female voice).
    Returns base64-encoded MP3 string, or "" on failure.
    """
    try:
        from gtts import gTTS

        clean = re.sub(r'\[MOOD_DATA:.*?\]', '', text)
        clean = re.sub(r'[*#_`>~\[\]()]', '', clean)
        clean = re.sub(r'[^\x00-\x7F]+', ' ', clean)   # strip emoji
        clean = ' '.join(clean.split()).strip()[:800]
        if not clean:
            return ""

        tts = gTTS(text=clean, lang='en', tld='co.uk', slow=False)
        buf = io.BytesIO()
        tts.write_to_fp(buf)
        buf.seek(0)
        return base64.b64encode(buf.read()).decode()

    except Exception:
        return ""


def get_audio_player(audio_b64: str) -> str:
    """Returns an autoplay hidden HTML audio element for the base64 MP3."""
    if not audio_b64:
        return ""
    return (
        f'<audio autoplay style="display:none">'
        f'<source src="data:audio/mp3;base64,{audio_b64}" type="audio/mp3">'
        f'</audio>'
    )


def stop_speaking() -> str:
    """Returns JS that pauses all audio elements currently playing."""
    return (
        "<script>"
        "document.querySelectorAll('audio').forEach(a => { a.pause(); a.currentTime = 0; });"
        "</script>"
    )
