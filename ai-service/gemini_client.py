import json
import os
import httpx
from fastapi import HTTPException

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "")
GEMINI_BASE_URL = os.getenv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta")


def strip_code_fences(text: str) -> str:
    trimmed = text.strip()
    if trimmed.startswith("```"):
        first_nl = trimmed.find("\n")
        last_fence = trimmed.rfind("```")
        if first_nl > 0 and last_fence > first_nl:
            return trimmed[first_nl + 1 : last_fence].strip()
    return trimmed


async def generate_text(prompt: str) -> str:
    if not GEMINI_API_KEY or not GEMINI_MODEL:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY or GEMINI_MODEL is not configured")
    url = f"{GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "thinkingConfig": {"thinkingBudget": 0},
        },
    }
    try:
        async with httpx.AsyncClient(timeout=180.0) as client:
            response = await client.post(url, params={"key": GEMINI_API_KEY}, json=payload)
    except httpx.RequestError as exc:
        raise HTTPException(status_code=503, detail=f"Gemini request failed: {type(exc).__name__}") from exc
    if response.status_code != 200:
        raise HTTPException(status_code=503, detail=f"Gemini API error {response.status_code}: {response.text[:300]}")
    data = response.json()
    try:
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError) as exc:
        raise HTTPException(status_code=503, detail="Empty response from Gemini API") from exc


async def generate_json(prompt: str):
    raw = await generate_text(prompt)
    cleaned = strip_code_fences(raw)
    try:
        return json.loads(cleaned), raw
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=503, detail="Gemini returned invalid JSON") from exc
