package com.mockinterview.dto;

import java.util.List;

public record QuestionsCallbackRequest(
        String status,
        List<QuestionItem> questions,
        String errorMessage
) {
    public record QuestionItem(String question, String type) {
    }
}
