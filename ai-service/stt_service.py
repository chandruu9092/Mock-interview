import tempfile
from faster_whisper import WhisperModel

_model = None


def get_model():
    global _model
    if _model is None:
        _model = WhisperModel("tiny.en", device="cpu", compute_type="int8")
    return _model


def transcribe_audio_bytes(audio_bytes: bytes, suffix: str = ".webm") -> str:
    if not audio_bytes:
        return ""
    with tempfile.NamedTemporaryFile(suffix=suffix) as tmp:
        tmp.write(audio_bytes)
        tmp.flush()
        segments, _ = get_model().transcribe(tmp.name, beam_size=1)
        return " ".join(seg.text.strip() for seg in segments).strip()
