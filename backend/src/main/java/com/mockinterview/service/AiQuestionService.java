package com.mockinterview.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.mockinterview.common.ApiException;
import com.mockinterview.entity.InterviewQuestion;
import com.mockinterview.entity.QuestionType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AiQuestionService {

    private final RestClient restClient;

    public AiQuestionService(@Value("${ai-service.base-url}") String aiServiceBaseUrl) {
        this.restClient = RestClient.builder().baseUrl(aiServiceBaseUrl).build();
    }

    public void dispatchQuestionGeneration(
            Long sessionId,
            String skills,
            String jobDescription,
            String experienceLevel,
            String resumeText,
            String callbackUrl
    ) {
        Map<String, Object> body = Map.of(
                "sessionId", sessionId,
                "skills", skills,
                "jobDescription", jobDescription,
                "experienceLevel", experienceLevel,
                "resumeText", resumeText == null ? "" : resumeText,
                "callbackUrl", callbackUrl
        );
        postJson("/ai/questions/async", body);
    }

    public List<QuestionDraft> generateQuestions(
            String skills,
            String jobDescription,
            String experienceLevel,
            String resumeText
    ) {
        Map<String, Object> body = Map.of(
                "skills", skills,
                "jobDescription", jobDescription,
                "experienceLevel", experienceLevel,
                "resumeText", resumeText == null ? "" : resumeText
        );
        JsonNode array = postJson("/ai/questions", body);
        List<QuestionDraft> drafts = new ArrayList<>();
        for (JsonNode node : array) {
            String text = node.path("question").asText("").trim();
            if (!text.isEmpty()) {
                drafts.add(new QuestionDraft(text, parseType(node.path("type").asText("THEORY"))));
            }
        }
        return drafts;
    }

    public AiReply generateReply(InterviewQuestion question, String userAnswer, String skills) {
        Map<String, Object> body = Map.of(
                "skills", skills,
                "questionType", question.getQuestionType().name(),
                "questionText", question.getQuestionText(),
                "userAnswer", userAnswer
        );
        JsonNode node = postJson("/ai/reply", body);
        String reply = node.path("reply").asText("Thanks for your answer. Let's continue.");
        String snippet = node.path("codeSnippet").isNull() ? null : node.path("codeSnippet").asText(null);
        return new AiReply(reply, snippet);
    }

    public EvaluationResult evaluateSession(List<InterviewQuestion> questions) {
        List<Map<String, Object>> items = questions.stream()
                .map(q -> Map.<String, Object>of(
                        "questionOrder", q.getQuestionOrder(),
                        "questionType", q.getQuestionType().name(),
                        "questionText", q.getQuestionText(),
                        "userAnswer", q.getUserAnswer() == null ? "" : q.getUserAnswer()
                ))
                .toList();
        JsonNode node = postJson("/ai/evaluate", Map.of("questions", items));
        int score = Math.max(0, Math.min(100, node.path("overallScore").asInt(0)));
        return new EvaluationResult(
                score,
                node.path("strengths").asText(""),
                node.path("weakAreas").asText(""),
                node.path("summary").asText("")
        );
    }

    private JsonNode postJson(String uri, Object body) {
        try {
            JsonNode response = restClient.post()
                    .uri(uri)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null) {
                throw ApiException.serviceUnavailable("Empty response from AI service");
            }
            return response;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw ApiException.serviceUnavailable("AI service error: " + ex.getMessage());
        }
    }

    private QuestionType parseType(String value) {
        try {
            return QuestionType.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            return QuestionType.THEORY;
        }
    }

    public record QuestionDraft(String text, QuestionType type) {
    }

    public record AiReply(String reply, String codeSnippet) {
    }

    public record EvaluationResult(int overallScore, String strengths, String weakAreas, String summary) {
    }
}
