# Architecture

## Request Flow
```text
Browser (React SPA)
   └── Nginx (172.28.0.40:443 HTTPS, host :8443; :80 redirects to HTTPS)
         ├── /          → frontend (172.28.0.30:80, host :3000)
         └── /service/  → service-gateway (172.28.0.50:8001, gateway_db)
                            ├── /service/backend/* → backend (172.28.0.20:8080, mock_interview)
                            │                          └── calls http://172.28.0.50:8001/service/ai/*
                            └── /service/ai/*      → ai-service (172.28.0.60:8000, ai_db)
                                                       └── Google Gemini API (HTTPS)
```

## Service Gateway Routing
`service-gateway` inspects the keyword after `/service/` in the request URL, looks up the matching `base_url` in `gateway_db.service_routes`, and forwards the HTTP method, headers, query params, and body to `{base_url}/{endpoint}`:
- `backend` → `http://172.28.0.20:8080`
- `ai` → `http://172.28.0.60:8000`

## Async Interview Flow (Callback Pattern)
1. `POST /service/backend/api/interviews` saves the session with status `PENDING` and returns `"Question preparation started"`.
2. `InterviewJobService` (`@Async`) updates status to `IN_PROCESS` and fires `POST /service/ai/ai/questions/async` with a `callbackUrl` without waiting for Gemini.
3. `ai-service` queues a FastAPI `BackgroundTasks` job and immediately returns `202 Accepted`.
4. After Gemini returns (or fails), `ai-service` logs to `ai_db.ai_logs` and posts the result (`SUCCESS` + 20 questions, or `FAILED` + `errorMessage`) to `POST /service/backend/api/interviews/internal/{sessionId}/questions-callback`.
5. `backend` persists the questions and updates status; `InterviewOverviewPage` polls every 4s and enables the **Start** button once `SUCCESS`.

## Frontend Routes (`frontend/src/routes.jsx`)
| Path | Component | Access |
| --- | --- | --- |
| `/login` | `LoginPage` | Public (redirects to `/interviews` if signed in) |
| `/register` | `RegisterPage` | Public (redirects to `/interviews` if signed in) |
| `/interviews` | `InterviewOverviewPage` | Protected |
| `/interviews/new` | `SetupPage` | Protected |
| `/interviews/:id` | `InterviewRoomPage` | Protected (fetches session by `:id`) |

## Databases
| Database | Owner Service | Migration Tool | Tables |
| --- | --- | --- | --- |
| `mock_interview` | `backend` | Flyway (`backend/src/main/resources/db/migration/`) | `users`, `refresh_tokens`, `interview_sessions`, `interview_questions`, `chat_messages`, `flyway_schema_history` |
| `ai_db` | `ai-service` | Alembic (`ai-service/alembic/`) | `ai_logs`, `alembic_version` |
| `gateway_db` | `service-gateway` | Alembic (`service-gateway/alembic/`) | `service_routes`, `alembic_version` |

## Seeders
| Service | Folder | Purpose |
| --- | --- | --- |
| `backend` | `backend/src/main/java/com/mockinterview/seed/` | `DataSeeder.java` idempotently seeds demo account (`demo@mockinterview.local` / `password123`). |
| `service-gateway` | `service-gateway/seeders/` | `seed_routes.py` idempotently seeds `backend` and `ai` routes in `gateway_db.service_routes`. |
| `ai-service` | `ai-service/seeders/` | Reserved for future AI seed data (currently empty). |
