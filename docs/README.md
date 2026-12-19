# Mock Interview Organizer

A free AI-powered mock interview web application for developers. Users register/log in with JWT authentication, submit skills, a job description, experience level, and resume, track async Gemini question generation in an Interview Overview table, and complete a live mock interview with AI voice reading, `"thank you"` voice auto-advance, camera, microphone, chat/code snippets, screen + webcam recording, and a final score card.

## Tech Stack
- **Backend**: Java 17, Spring Boot 3.3, Spring Security, JJWT, Maven, Spring Data JPA
- **AI**: Google Gemini API (configured via `GEMINI_MODEL` in `.env`)
- **Database**: PostgreSQL 16
- **Frontend**: React 18, Vite, Lucide Icons
- **Infrastructure**: Docker, Docker Compose, Nginx

## Prerequisites
- Docker and Docker Compose
- Google Gemini API key

## Quick Start
1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env`.
3. Build and start all services:
   ```bash
   docker compose up --build
   ```
4. Open **`http://172.28.0.40`** in a Chromium-based browser (Chrome/Edge recommended for speech recognition and screen recording).

## Docker Network & Ports (`mock_interview_net`, `172.28.0.0/24`)
| Service | Static IP | Exposed Port | URL |
| --- | --- | --- | --- |
| `nginx` | `172.28.0.40` | `8081:80` | `http://172.28.0.40` |
| `frontend` | `172.28.0.30` | `3000:80` | `http://172.28.0.30` |
| `backend` | `172.28.0.20` | `8080:8080` | `http://172.28.0.20:8080` |
| `postgres` | `172.28.0.10` | `5432:5432` | `172.28.0.10:5432` |

## Environment Variables
| Variable | Default | Description |
| --- | --- | --- |
| `DB_USER` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `postgres` | PostgreSQL password |
| `GEMINI_API_KEY` | *(required)* | Google Gemini API key |
| `GEMINI_MODEL` | *(required)* | Gemini model name |
| `JWT_SECRET` | *(dev fallback)* | Signing secret (min 32 chars; override for production) |
| `JWT_ACCESS_EXPIRATION_MS` | `900000` | Access token TTL (15 minutes) |
| `JWT_REFRESH_EXPIRATION_MS` | `604800000` | Refresh token TTL (7 days) |

## Key Features
- JWT authentication (`accessToken` 15 min, `refreshToken` 7 days) stored in `localStorage` with startup auth check and auto-refresh.
- Async question generation (`PENDING` → `IN_PROCESS` → `SUCCESS` / `FAILED`) with live-polling Interview Overview table.
- AI interviewer reads questions aloud and advances to the next question when the candidate says or types `"thank you"`.
- Screen + webcam Picture-in-Picture recording (`.webm`) with replay and download on the Score Card.
