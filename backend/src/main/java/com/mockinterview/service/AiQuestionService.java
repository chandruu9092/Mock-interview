package com.mockinterview.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.mockinterview.entity.InterviewQuestion;
import com.mockinterview.entity.QuestionType;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class AiQuestionService {

    private final GeminiClient geminiClient;

    public AiQuestionService(GeminiClient geminiClient) {
        this.geminiClient = geminiClient;
    }

    public List<QuestionDraft> generateQuestions(
            String skills,
            String jobDescription,
            String experienceLevel,
            String resumeText
    ) {
        String prompt = """
                You are a senior technical interviewer.
                Generate exactly 20 most commonly asked and high-value interview questions.
                Candidate skills: %s
                Experience level: %s
                Job description: %s
                Resume summary: %s

                Return ONLY a JSON array of 20 objects with keys:
                - "question": string
                - "type": "THEORY", "CODING", or "BEHAVIORAL"
                Include at least 4 CODING questions and 2 BEHAVIORAL questions.
                """.formatted(skills, experienceLevel, jobDescription, truncate(resumeText, 2500));

        JsonNode array = geminiClient.generateJson(prompt);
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
        String prompt = """
                You are a realistic, friendly technical interviewer conducting a live mock interview.
                Skills: %s
                Current question (%s): %s
                Candidate answer: %s

                Respond concisely (2-3 sentences) like a real interviewer: briefly acknowledge the answer,
                give one quick hint or follow-up thought, and if the question is CODING include a starter
                problem snippet or example in "codeSnippet".
                Return ONLY a JSON object with keys:
                - "reply": string
                - "codeSnippet": string or null
                """.formatted(skills, question.getQuestionType(), question.getQuestionText(), userAnswer);

        JsonNode node = geminiClient.generateJson(prompt);
        String reply = node.path("reply").asText("Thanks for your answer. Let's continue.");
        String snippet = node.path("codeSnippet").isNull() ? null : node.path("codeSnippet").asText(null);
        return new AiReply(reply, snippet);
    }

    public EvaluationResult evaluateSession(List<InterviewQuestion> questions) {
        String transcript = questions.stream()
                .map(q -> "Q%d (%s): %s\nAnswer: %s".formatted(
                        q.getQuestionOrder(),
                        q.getQuestionType(),
                        q.getQuestionText(),
                        q.getUserAnswer() == null ? "Not answered" : q.getUserAnswer()))
                .collect(Collectors.joining("\n\n"));

        String prompt = """
                You are evaluating a completed developer mock interview.
                Transcript:
                %s

                Return ONLY a JSON object with keys:
                - "overallScore": integer between 0 and 100
                - "strengths": concise string
                - "weakAreas": concise string
                - "summary": concise 2-3 sentence feedback
                """.formatted(transcript);

        JsonNode node = geminiClient.generateJson(prompt);
        int score = Math.max(0, Math.min(100, node.path("overallScore").asInt(0)));
        return new EvaluationResult(
                score,
                node.path("strengths").asText(""),
                node.path("weakAreas").asText(""),
                node.path("summary").asText("")
        );
    }

    private QuestionType parseType(String value) {
        try {
            return QuestionType.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            return QuestionType.THEORY;
        }
    }

    private String truncate(String text, int maxLength) {
        if (text == null || text.length() <= maxLength) {
            return text == null ? "" : text;
        }
        return text.substring(0, maxLength);
    }

    public record QuestionDraft(String text, QuestionType type) {
    }

    public record AiReply(String reply, String codeSnippet) {
    }

    public record EvaluationResult(int overallScore, String strengths, String weakAreas, String summary) {
    }
}
