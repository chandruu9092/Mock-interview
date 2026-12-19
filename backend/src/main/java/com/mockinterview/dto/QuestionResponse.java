package com.mockinterview.dto;

import com.mockinterview.entity.InterviewQuestion;

public record QuestionResponse(
        Long id,
        int questionOrder,
        String questionText,
        String questionType,
        String userAnswer
) {
    public static QuestionResponse from(InterviewQuestion question) {
        return new QuestionResponse(
                question.getId(),
                question.getQuestionOrder(),
                question.getQuestionText(),
                question.getQuestionType().name(),
                question.getUserAnswer()
        );
    }
}
