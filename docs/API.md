# API Reference

All endpoints return a standard wrapper:
```json
{
  "success": true,
  "message": "Success",
  "data": {}
}
```

Protected routes (`/api/interviews/**`) require:
```http
Authorization: Bearer <accessToken>
```

## Auth Endpoints

### Register
- **POST** `/api/auth/register` (`application/json`)
- **Body**: `{ "name": "Jane", "email": "jane@example.com", "password": "secret", "confirmPassword": "secret" }`
- **Validation**: `password` min 6 chars; `password` must match `confirmPassword`.
- **Returns**: `accessToken` (15 min), `refreshToken` (7 days), `userId`, `name`, `email`.

### Login
- **POST** `/api/auth/login` (`application/json`)
- **Body**: `{ "email": "jane@example.com", "password": "secret" }`
- **Returns**: `accessToken`, `refreshToken`, `userId`, `name`, `email`.

### Refresh Token
- **POST** `/api/auth/refresh` (`application/json`)
- **Body**: `{ "refreshToken": "<token>" }`
- **Returns**: Rotated `accessToken` and `refreshToken`.

### Logout
- **POST** `/api/auth/logout` (`application/json`)
- **Body**: `{ "refreshToken": "<token>" }`
- **Returns**: Deletes the refresh token from PostgreSQL.

## Interview Endpoints

### Create Interview Session (Async)
- **POST** `/api/interviews` (`multipart/form-data`)
- **Fields**: `skills`, `jobDescription`, `experienceLevel`, `resume` (PDF, DOCX, or TXT, max 5MB)
- **Returns**: Created session with status `PENDING` and message `"Question preparation started"`.

### List Interview Sessions
- **GET** `/api/interviews`
- **Returns**: All interview sessions ordered newest first (with `PENDING`, `IN_PROCESS`, `SUCCESS`, `FAILED`, or `COMPLETED`).

### Get Interview Session
- **GET** `/api/interviews/{sessionId}`
- **Returns**: Session details, status, `errorMessage`, current question index, and all 20 questions.

### Advance to Next Question
- **PATCH** `/api/interviews/{sessionId}/next`
- **Returns**: Updated session with incremented `currentQuestionIndex` (or `COMPLETED` after question 20).

### Evaluate Interview
- **POST** `/api/interviews/{sessionId}/evaluate`
- **Returns**: `EvaluationResponse` with `overallScore` (0–100), `strengths`, `weakAreas`, and `summary`.

### Get Chat Messages
- **GET** `/api/interviews/{sessionId}/chat`
- **Returns**: Ordered list of chat messages (`AI` and `USER`) with optional `codeSnippet`.

### Send Chat Message
- **POST** `/api/interviews/{sessionId}/chat` (`application/json`)
- **Body**: `{ "content": "Your answer here" }`
- **Returns**: AI interviewer reply message (with `codeSnippet` for coding questions when applicable).
