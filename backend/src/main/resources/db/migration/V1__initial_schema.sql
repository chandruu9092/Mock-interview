CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id BIGSERIAL PRIMARY KEY,
    token VARCHAR(255) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE interview_sessions (
    id BIGSERIAL PRIMARY KEY,
    skills VARCHAR(255) NOT NULL,
    job_description TEXT NOT NULL,
    experience_level VARCHAR(255) NOT NULL,
    resume_text TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    error_message TEXT,
    current_question_index INT NOT NULL DEFAULT 0,
    overall_score INT,
    strengths TEXT,
    weak_areas TEXT,
    evaluation_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE interview_questions (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES interview_sessions(id),
    question_order INT NOT NULL,
    question_text TEXT NOT NULL,
    question_type VARCHAR(50) NOT NULL DEFAULT 'THEORY',
    user_answer TEXT
);

CREATE TABLE chat_messages (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES interview_sessions(id),
    sender VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    code_snippet TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
