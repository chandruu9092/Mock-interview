# API Reference

All frontend and inter-service calls go through the **Service Gateway**:
```text
http://172.28.0.40/service/{service_name}/{endpoint}
```
Registered services in `gateway_db.service_routes`: `backend`, `ai`.

---

## Gateway Utility Endpoints
- **GET** `/health` — gateway health check
- **GET** `/routes` — list registered services and target URLs

---

## Backend Endpoints (`/service/backend/...`)
All responses use `{ "success": true, "message": "...", "data": {} }`.
Protected routes (`/api/interviews/**`) require `Authorization: Bearer <accessToken>`.

### Auth
- **POST** `/service/backend/api/auth/register` — `{ name, email, password, confirmPassword }`
- **POST** `/service/backend/api/auth/login` — `{ email, password }`
- **POST** `/service/backend/api/auth/refresh` — `{ refreshToken }`
- **POST** `/service/backend/api/auth/logout` — `{ refreshToken }`

### Interviews
- **POST** `/service/backend/api/interviews` (`multipart/form-data`: `title`, `skills`, `jobDescription`, `experienceLevel`, `resume`) — async; returns `PENDING` and `"Question preparation started"`.
- **GET** `/service/backend/api/interviews` — list all sessions ordered newest first.
- **GET** `/service/backend/api/interviews/{sessionId}` — get session details and 20 questions.
- **PATCH** `/service/backend/api/interviews/{sessionId}/next` — advance to next question.
- **POST** `/service/backend/api/interviews/{sessionId}/evaluate` — generate/return score card.
- **GET** `/service/backend/api/interviews/{sessionId}/chat` — list chat history.
- **POST** `/service/backend/api/interviews/{sessionId}/chat` — `{ content }` → AI reply + optional `codeSnippet`.
- **POST** `/service/backend/api/interviews/internal/{sessionId}/questions-callback` — internal callback from `ai-service` (`{ status, questions, errorMessage }`).

---

## AI Service Endpoints (`/service/ai/...`)
- **GET** `/service/ai/health` — AI service health check
- **POST** `/service/ai/ai/questions` — `{ skills, jobDescription, experienceLevel, resumeText }` → 20 question objects
- **POST** `/service/ai/ai/questions/async` — `{ sessionId, skills, jobDescription, experienceLevel, resumeText, callbackUrl }` → `202 Accepted`; calls `callbackUrl` on completion or failure
- **POST** `/service/ai/ai/reply` — `{ skills, questionType, questionText, userAnswer }` → `{ reply, codeSnippet }`
- **POST** `/service/ai/ai/evaluate` — `{ questions: [...] }` → `{ overallScore, strengths, weakAreas, summary }`
- **POST** `/service/ai/ai/tts` — `{ text }` → `audio/mpeg` (`edge-tts`)
- **POST** `/service/ai/ai/stt` (`multipart/form-data`: `file`) → `{ text }` (`faster-whisper` `tiny.en`, works in Brave/Chrome/Edge/Firefox)
