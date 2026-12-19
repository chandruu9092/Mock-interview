package com.mockinterview.controller;

import com.mockinterview.common.ApiResponse;
import com.mockinterview.dto.EvaluationResponse;
import com.mockinterview.dto.QuestionsCallbackRequest;
import com.mockinterview.dto.SessionResponse;
import com.mockinterview.service.InterviewService;
import java.util.List;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.MediaType;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/interviews")
@Validated
public class InterviewController {

    private final InterviewService interviewService;

    public InterviewController(InterviewService interviewService) {
        this.interviewService = interviewService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<SessionResponse> createSession(
            @RequestParam @NotBlank String title,
            @RequestParam @NotBlank String skills,
            @RequestParam @NotBlank String jobDescription,
            @RequestParam @NotBlank String experienceLevel,
            @RequestPart MultipartFile resume
    ) {
        SessionResponse response =
                interviewService.createSession(title, skills, jobDescription, experienceLevel, resume);
        return ApiResponse.ok("Question preparation started", response);
    }

    @GetMapping
    public ApiResponse<List<SessionResponse>> listSessions() {
        return ApiResponse.ok(interviewService.listSessions());
    }

    @GetMapping("/{sessionId}")
    public ApiResponse<SessionResponse> getSession(@PathVariable Long sessionId) {
        return ApiResponse.ok(interviewService.getSession(sessionId));
    }

    @PatchMapping("/{sessionId}/next")
    public ApiResponse<SessionResponse> nextQuestion(@PathVariable Long sessionId) {
        return ApiResponse.ok(interviewService.advanceQuestion(sessionId));
    }

    @PostMapping("/{sessionId}/evaluate")
    public ApiResponse<EvaluationResponse> evaluate(@PathVariable Long sessionId) {
        return ApiResponse.ok(interviewService.evaluateSession(sessionId));
    }

    @PostMapping("/internal/{sessionId}/questions-callback")
    public ApiResponse<Void> questionsCallback(
            @PathVariable Long sessionId,
            @RequestBody QuestionsCallbackRequest request
    ) {
        interviewService.handleQuestionsCallback(sessionId, request);
        return ApiResponse.ok("Callback processed", null);
    }
}
