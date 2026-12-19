package com.mockinterview.service;

import com.mockinterview.entity.*;
import com.mockinterview.repository.ChatMessageRepository;
import com.mockinterview.repository.InterviewSessionRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class InterviewJobService {

    private final InterviewSessionRepository sessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final AiQuestionService aiQuestionService;

    public InterviewJobService(
            InterviewSessionRepository sessionRepository,
            ChatMessageRepository chatMessageRepository,
            AiQuestionService aiQuestionService
    ) {
        this.sessionRepository = sessionRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.aiQuestionService = aiQuestionService;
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

            List<AiQuestionService.QuestionDraft> drafts = aiQuestionService.generateQuestions(
                    session.getSkills(),
                    session.getJobDescription(),
                    session.getExperienceLevel(),
                    session.getResumeText()
            );

            addQuestions(session, drafts);
            session.setStatus(InterviewStatus.SUCCESS);
            InterviewSession saved = sessionRepository.save(session);
            saveGreetingMessage(saved);
        } catch (Exception ex) {
            session.setStatus(InterviewStatus.FAILED);
            session.setErrorMessage(ex.getMessage());
            sessionRepository.save(session);
        }
    }

    private void addQuestions(InterviewSession session, List<AiQuestionService.QuestionDraft> drafts) {
        for (int i = 0; i < drafts.size(); i++) {
            AiQuestionService.QuestionDraft draft = drafts.get(i);
            InterviewQuestion question = new InterviewQuestion();
            question.setSession(session);
            question.setQuestionOrder(i + 1);
            question.setQuestionText(draft.text());
            question.setQuestionType(draft.type());
            session.getQuestions().add(question);
        }
    }

    private void saveGreetingMessage(InterviewSession session) {
        if (session.getQuestions().isEmpty()) {
            return;
        }
        InterviewQuestion first = session.getQuestions().get(0);
        ChatMessage greeting = new ChatMessage();
        greeting.setSession(session);
        greeting.setSender(MessageSender.AI);
        greeting.setContent("Welcome! I'll be your AI interviewer today. Let's start with Question 1: "
                + first.getQuestionText());
        chatMessageRepository.save(greeting);
    }
}
