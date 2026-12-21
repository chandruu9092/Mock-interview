import os
import edge_tts

EDGE_TTS_VOICE = os.getenv("EDGE_TTS_VOICE", "en-US-AriaNeural")


async def generate_edge_mp3(text: str) -> bytes:
    communicate = edge_tts.Communicate(text, EDGE_TTS_VOICE)
    chunks = bytearray()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            chunks.extend(chunk["data"])
    return bytes(chunks)


async def synthesize_speech(text: str) -> tuple[bytes, str]:
    return await generate_edge_mp3(text), "audio/mpeg"
