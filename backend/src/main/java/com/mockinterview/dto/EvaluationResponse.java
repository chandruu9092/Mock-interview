package com.mockinterview.dto;

import com.mockinterview.entity.InterviewSession;

public record EvaluationResponse(
        Long sessionId,
        Integer overallScore,
        String strengths,
        String weakAreas,
        String summary
) {
    public static EvaluationResponse from(InterviewSession session) {
        return new EvaluationResponse(
                session.getId(),
                session.getOverallScore(),
                session.getStrengths(),
                session.getWeakAreas(),
                session.getEvaluationSummary()
        );
    }
}
