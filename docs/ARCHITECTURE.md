# Architecture

## Request Flow
```text
Browser (React SPA)
   └── Nginx (172.28.0.40:80, host :8081)
         ├── /      → frontend (172.28.0.30:80, host :3000)
         └── /api/  → backend (172.28.0.20:8080, host :8080, read timeout 180s)
                        ├── PostgreSQL (172.28.0.10:5432, host :5432)
                        └── Google Gemini API (HTTPS)
```

## Async Interview Flow
1. `POST /api/interviews` saves the session with status `PENDING` and registers an `afterCommit` hook.
2. Immediately returns `"Question preparation started"`.
3. `InterviewJobService` (`@Async`) sets status `IN_PROCESS`, calls Gemini to generate 20 questions, saves questions + greeting chat message, and marks status `SUCCESS` (or `FAILED` with `errorMessage`).
4. `InterviewOverviewPage` polls `GET /api/interviews` every 4s while any session is `PENDING` or `IN_PROCESS`, and shows a **Start** button once status is `SUCCESS`.

## Components
- **Frontend (`frontend/src/`)**:
  - `App.jsx`: verifies auth (`verifyAuthOnLoad`) before rendering any page; redirects unauthenticated users to `LoginPage`.
  - `pages/LoginPage.jsx` & `pages/RegisterPage.jsx`: sign-in and registration (with confirm password check).
  - `pages/InterviewOverviewPage.jsx`: status table with live polling and `Start` action.
  - `pages/SetupPage.jsx`: collects skills, experience level, job description, and resume file.
  - `pages/InterviewRoomPage.jsx`: AI voice reading, `"thank you"` auto-advance, camera, mic, chat drawer, and recording.
  - `hooks/useInterviewRecorder.js`: combines screen + webcam (PiP) + audio via `Canvas` and `MediaRecorder`.
  - `components/ChatDrawer.jsx`, `AiAvatar.jsx`, `ControlBar.jsx`, `ScoreCard.jsx`.
  - `api/authApi.js` & `api/interviewApi.js`: auth token storage, Bearer headers, and automatic refresh.
- **Backend (`backend/src/main/java/com/mockinterview/`)**:
  - `config/`: `CorsConfig`, `SecurityConfig` (stateless JWT chain).
  - `security/`: `JwtService`, `JwtAuthFilter`.
  - `controller/`: `AuthController`, `InterviewController`, `ChatController`.
  - `service/`: `AuthService`, `InterviewService`, `InterviewJobService`, `ChatService`, `AiQuestionService`, `GeminiClient`.
  - `common/`: `ApiResponse`, `ApiException`, `GlobalExceptionHandler`, `FileTextExtractor`.
  - `entity/`, `repository/`, `dto/`: JPA entities, repositories, and Java record DTOs.

## Database Tables
| Table | Purpose |
| --- | --- |
| `users` | Registered user accounts (`name`, unique `email`, BCrypt `password_hash`). |
| `refresh_tokens` | Active refresh tokens linked to `users` with `expires_at` (7 days). |
| `interview_sessions` | Skills, JD, experience, resume text, status, `error_message`, current question index, and evaluation fields. |
| `interview_questions` | The 20 generated questions, type (`THEORY`, `CODING`, `BEHAVIORAL`), and user answers. |
| `chat_messages` | AI and user chat messages with optional `code_snippet`. |
