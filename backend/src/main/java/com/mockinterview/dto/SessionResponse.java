package com.mockinterview.dto;

import com.mockinterview.entity.InterviewSession;

import java.time.Instant;
import java.util.List;

public record SessionResponse(
        Long id,
        String title,
        String skills,
        String experienceLevel,
        String status,
        String errorMessage,
        int currentQuestionIndex,
        Instant createdAt,
        List<QuestionResponse> questions
) {
    public static SessionResponse from(InterviewSession session) {
        List<QuestionResponse> questionResponses = session.getQuestions().stream()
                .map(QuestionResponse::from)
                .toList();
        return new SessionResponse(
                session.getId(),
                session.getTitle(),
                session.getSkills(),
                session.getExperienceLevel(),
                session.getStatus().name(),
                session.getErrorMessage(),
                session.getCurrentQuestionIndex(),
                session.getCreatedAt(),
                questionResponses
        );
    }
}
