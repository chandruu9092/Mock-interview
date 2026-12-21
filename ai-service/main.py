import httpx
from fastapi import BackgroundTasks, Depends, FastAPI, File, Response, UploadFile
from sqlalchemy.orm import Session
from database import SessionLocal, get_db
from gemini_client import GEMINI_MODEL, generate_json
from stt_service import transcribe_audio_bytes
from tts_service import synthesize_speech
from models import AiLog
from schemas import (
    AsyncQuestionsRequest,
    EvaluateRequest,
    EvaluateResponse,
    QuestionDraft,
    QuestionsRequest,
    ReplyRequest,
    ReplyResponse,
    TtsRequest,
)

app = FastAPI(title="Mock Interview AI Service")

VALID_TYPES = {"THEORY", "CODING", "BEHAVIORAL"}


def save_log(db: Session, task: str, prompt: str, response: str):
    db.add(AiLog(task=task, model=GEMINI_MODEL, prompt=prompt, response=response))
    db.commit()


def build_questions_prompt(skills: str, job_description: str, experience_level: str, resume_text: str) -> str:
    return f"""
You are a senior technical interviewer.
Generate exactly 20 most commonly asked and high-value interview questions.
Candidate skills: {skills}
Experience level: {experience_level}
Job description: {job_description}
Resume summary: {resume_text[:2500]}

Return ONLY a JSON array of 20 objects with keys:
- "question": string
- "type": "THEORY", "CODING", or "BEHAVIORAL"
Include at least 4 CODING questions and 2 BEHAVIORAL questions.
"""


def parse_question_drafts(parsed) -> list[QuestionDraft]:
    result = []
    for item in parsed:
        text = str(item.get("question", "")).strip()
        q_type = str(item.get("type", "THEORY")).strip().upper()
        if text:
            result.append(QuestionDraft(question=text, type=q_type if q_type in VALID_TYPES else "THEORY"))
    return result


async def process_and_callback(req: AsyncQuestionsRequest):
    payload = {"status": "FAILED", "questions": [], "errorMessage": None}
    try:
        prompt = build_questions_prompt(
            req.skills, req.jobDescription, req.experienceLevel, req.resumeText
        )
        parsed, raw = await generate_json(prompt)
        with SessionLocal() as db:
            save_log(db, "generate_questions_async", prompt, raw)
        questions = parse_question_drafts(parsed)
        payload = {
            "status": "SUCCESS",
            "questions": [q.model_dump() for q in questions],
            "errorMessage": None,
        }
    except Exception as exc:
        detail = getattr(exc, "detail", str(exc))
        payload["errorMessage"] = str(detail)

    async with httpx.AsyncClient(timeout=30.0) as client:
        await client.post(req.callbackUrl, json=payload)


@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-service"}


@app.post("/ai/tts")
async def text_to_speech(req: TtsRequest):
    audio_bytes, media_type = await synthesize_speech(req.text)
    return Response(content=audio_bytes, media_type=media_type)


@app.post("/ai/stt")
async def speech_to_text(file: UploadFile = File(...)):
    audio_bytes = await file.read()
    return {"text": transcribe_audio_bytes(audio_bytes)}


@app.post("/ai/questions", response_model=list[QuestionDraft])
async def generate_questions(req: QuestionsRequest, db: Session = Depends(get_db)):
    prompt = build_questions_prompt(
        req.skills, req.jobDescription, req.experienceLevel, req.resumeText
    )
    parsed, raw = await generate_json(prompt)
    save_log(db, "generate_questions", prompt, raw)
    return parse_question_drafts(parsed)


@app.post("/ai/questions/async", status_code=202)
def generate_questions_async(req: AsyncQuestionsRequest, background_tasks: BackgroundTasks):
    background_tasks.add_task(process_and_callback, req)
    return {"accepted": True, "sessionId": req.sessionId}


@app.post("/ai/reply", response_model=ReplyResponse)
async def generate_reply(req: ReplyRequest, db: Session = Depends(get_db)):
    prompt = f"""
You are a realistic, friendly technical interviewer conducting a live mock interview.
Skills: {req.skills}
Current question ({req.questionType}): {req.questionText}
Candidate answer: {req.userAnswer}

Respond concisely (2-3 sentences) like a real interviewer: briefly acknowledge the answer,
give one quick hint or follow-up thought, and if the question is CODING include a starter
problem snippet or example in "codeSnippet".
Return ONLY a JSON object with keys:
- "reply": string
- "codeSnippet": string or null
"""
    parsed, raw = await generate_json(prompt)
    save_log(db, "generate_reply", prompt, raw)
    return ReplyResponse(
        reply=parsed.get("reply") or "Thanks for your answer. Let's continue.",
        codeSnippet=parsed.get("codeSnippet"),
    )


@app.post("/ai/evaluate", response_model=EvaluateResponse)
async def evaluate_session(req: EvaluateRequest, db: Session = Depends(get_db)):
    transcript = "\n\n".join(
        f"Q{q.questionOrder} ({q.questionType}): {q.questionText}\nAnswer: {q.userAnswer or 'Not answered'}"
        for q in req.questions
    )
    prompt = f"""
You are evaluating a completed developer mock interview.
Transcript:
{transcript}

Return ONLY a JSON object with keys:
- "overallScore": integer between 0 and 100
- "strengths": concise string
- "weakAreas": concise string
- "summary": concise 2-3 sentence feedback
"""
    parsed, raw = await generate_json(prompt)
    save_log(db, "evaluate_session", prompt, raw)
    score = max(0, min(100, int(parsed.get("overallScore", 0))))
    return EvaluateResponse(
        overallScore=score,
        strengths=str(parsed.get("strengths", "")),
        weakAreas=str(parsed.get("weakAreas", "")),
        summary=str(parsed.get("summary", "")),
    )
