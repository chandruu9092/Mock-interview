# Dhainwe — Mock Interview Organizer

A free AI-powered mock interview web application for developers using a microservices architecture: React frontend, Nginx reverse proxy, FastAPI Service Gateway (with dynamic DB-backed routing), Spring Boot backend, FastAPI AI Service (Gemini LLM), and separate PostgreSQL databases per service.

## Tech Stack
- **Backend**: Java 17, Spring Boot 3.3, Spring Security, JJWT, Maven, Spring Data JPA
- **AI Service**: Python 3.12, FastAPI, httpx, SQLAlchemy, Google Gemini API
- **Service Gateway**: Python 3.12, FastAPI, httpx, SQLAlchemy
- **Database**: PostgreSQL 16 (3 separate databases: `mock_interview`, `ai_db`, `gateway_db`)
- **Frontend**: React 18, Vite, Lucide Icons
- **Infrastructure**: Docker, Docker Compose, Nginx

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
4. Open **`https://172.28.0.40`** in a Chromium-based browser (accept the self-signed certificate once for camera, mic, and screen recording).

## Docker Network & Ports (`mock_interview_net`, `172.28.0.0/24`)
| Service | Static IP | Exposed Port | Database | URL |
| --- | --- | --- | --- | --- |
| `nginx` | `172.28.0.40` | `8081:80`, `8443:443` | — | `https://172.28.0.40` |
| `frontend` | `172.28.0.30` | `3000:80` | — | `http://172.28.0.30` |
| `service-gateway` | `172.28.0.50` | `8001:8001` | `gateway_db` | `http://172.28.0.50:8001` |
| `backend` | `172.28.0.20` | `8080:8080` | `mock_interview` | `http://172.28.0.20:8080` |
| `ai-service` | `172.28.0.60` | `8000:8000` | `ai_db` | `http://172.28.0.60:8000` |
| `postgres` | `172.28.0.10` | `5432:5432` | all 3 DBs | `172.28.0.10:5432` |

## Environment Variables
| Variable | Default | Description |
| --- | --- | --- |
| `DB_USER` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `postgres` | PostgreSQL password |
| `GEMINI_API_KEY` | *(required)* | Google Gemini API key (used only by `ai-service`) |
| `GEMINI_MODEL` | *(required)* | Gemini model name (used only by `ai-service`) |
| `EDGE_TTS_VOICE` | `en-US-AriaNeural` | Voice name for `edge-tts` (e.g. `en-IN-NeerjaNeural`) |
| `JWT_SECRET` | *(dev fallback)* | Signing secret (min 32 chars; override for production) |
| `JWT_ACCESS_EXPIRATION_MS` | `900000` | Access token TTL (15 minutes) |
| `JWT_REFRESH_EXPIRATION_MS` | `604800000` | Refresh token TTL (7 days) |
