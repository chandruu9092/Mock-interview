from typing import List, Optional
from pydantic import BaseModel


class QuestionsRequest(BaseModel):
    skills: str
    jobDescription: str
    experienceLevel: str
    resumeText: str


class AsyncQuestionsRequest(BaseModel):
    sessionId: int
    skills: str
    jobDescription: str
    experienceLevel: str
    resumeText: str
    callbackUrl: str


class QuestionDraft(BaseModel):
    question: str
    type: str


class ReplyRequest(BaseModel):
    skills: str
    questionType: str
    questionText: str
    userAnswer: str


class ReplyResponse(BaseModel):
    reply: str
    codeSnippet: Optional[str] = None


class TranscriptItem(BaseModel):
    questionOrder: int
    questionType: str
    questionText: str
    userAnswer: Optional[str] = None


class EvaluateRequest(BaseModel):
    questions: List[TranscriptItem]


class EvaluateResponse(BaseModel):
    overallScore: int
    strengths: str
    weakAreas: str
    summary: str


class TtsRequest(BaseModel):
    text: str
