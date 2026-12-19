ALTER TABLE interview_sessions ADD COLUMN title VARCHAR(255);
UPDATE interview_sessions SET title = skills WHERE title IS NULL;
ALTER TABLE interview_sessions ALTER COLUMN title SET NOT NULL;
