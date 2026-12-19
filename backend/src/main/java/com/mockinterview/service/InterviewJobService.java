package com.mockinterview.service;

import com.mockinterview.entity.InterviewSession;
import com.mockinterview.entity.InterviewStatus;
import com.mockinterview.repository.InterviewSessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class InterviewJobService {

    private final InterviewSessionRepository sessionRepository;
    private final AiQuestionService aiQuestionService;
    private final String callbackBaseUrl;

    public InterviewJobService(
            InterviewSessionRepository sessionRepository,
            AiQuestionService aiQuestionService,
            @Value("${ai-service.callback-base-url}") String callbackBaseUrl
    ) {
        this.sessionRepository = sessionRepository;
        this.aiQuestionService = aiQuestionService;
        this.callbackBaseUrl = callbackBaseUrl;
    }

    @Async
    public void prepareQuestionsAsync(Long sessionId) {
        InterviewSession session = sessionRepository.findById(sessionId).orElse(null);
        if (session == null) {
            return;
        }
        try {
            session.setStatus(InterviewStatus.IN_PROCESS);
            session.setErrorMessage(null);
            sessionRepository.save(session);

            String callbackUrl = callbackBaseUrl + "/api/interviews/internal/" + sessionId + "/questions-callback";
            aiQuestionService.dispatchQuestionGeneration(
                    session.getId(),
                    session.getSkills(),
                    session.getJobDescription(),
                    session.getExperienceLevel(),
                    session.getResumeText(),
                    callbackUrl
            );
        } catch (Exception ex) {
            session.setStatus(InterviewStatus.FAILED);
            session.setErrorMessage(ex.getMessage());
            sessionRepository.save(session);
        }
    }
}
