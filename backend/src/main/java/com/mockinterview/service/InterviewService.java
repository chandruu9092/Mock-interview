package com.mockinterview.service;

import com.mockinterview.common.ApiException;
import com.mockinterview.common.FileTextExtractor;
import com.mockinterview.dto.EvaluationResponse;
import com.mockinterview.dto.QuestionsCallbackRequest;
import com.mockinterview.dto.SessionResponse;
import com.mockinterview.entity.*;
import com.mockinterview.repository.ChatMessageRepository;
import com.mockinterview.repository.InterviewQuestionRepository;
import com.mockinterview.repository.InterviewSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class InterviewService {

    private final InterviewSessionRepository sessionRepository;
    private final InterviewQuestionRepository questionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final FileTextExtractor fileTextExtractor;
    private final AiQuestionService aiQuestionService;
    private final InterviewJobService interviewJobService;

    public InterviewService(
            InterviewSessionRepository sessionRepository,
            InterviewQuestionRepository questionRepository,
            ChatMessageRepository chatMessageRepository,
            FileTextExtractor fileTextExtractor,
            AiQuestionService aiQuestionService,
            InterviewJobService interviewJobService
    ) {
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.fileTextExtractor = fileTextExtractor;
        this.aiQuestionService = aiQuestionService;
        this.interviewJobService = interviewJobService;
    }

    @Transactional
    public SessionResponse createSession(
            String title,
            String skills,
            String jobDescription,
            String experienceLevel,
            MultipartFile resume
    ) {
        String resumeText = fileTextExtractor.extractText(resume);
        InterviewSession session = new InterviewSession();
        session.setTitle(title.trim());
        session.setSkills(skills.trim());
        session.setJobDescription(jobDescription.trim());
        session.setExperienceLevel(experienceLevel.trim());
        session.setResumeText(resumeText);
        session.setStatus(InterviewStatus.PENDING);

        InterviewSession saved = sessionRepository.save(session);
        Long savedId = saved.getId();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                interviewJobService.prepareQuestionsAsync(savedId);
            }
        });
        return SessionResponse.from(saved);
    }

    @Transactional
    public void handleQuestionsCallback(Long sessionId, QuestionsCallbackRequest callback) {
        InterviewSession session = findSessionOrThrow(sessionId);
        if (!"SUCCESS".equalsIgnoreCase(callback.status())
                || callback.questions() == null
                || callback.questions().isEmpty()) {
            session.setStatus(InterviewStatus.FAILED);
            session.setErrorMessage(
                    callback.errorMessage() != null ? callback.errorMessage() : "No questions generated"
            );
            sessionRepository.save(session);
            return;
        }

        List<InterviewQuestion> entities = new ArrayList<>();
        for (int i = 0; i < callback.questions().size(); i++) {
            QuestionsCallbackRequest.QuestionItem item = callback.questions().get(i);
            InterviewQuestion q = new InterviewQuestion();
            q.setSession(session);
            q.setQuestionOrder(i + 1);
            q.setQuestionText(item.question());
            q.setQuestionType(parseQuestionType(item.type()));
            entities.add(q);
        }
        questionRepository.saveAll(entities);
        session.setStatus(InterviewStatus.SUCCESS);
        session.setErrorMessage(null);
        sessionRepository.save(session);
        saveGreetingMessage(session, entities.get(0));
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> listSessions() {
        return sessionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(SessionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SessionResponse getSession(Long sessionId) {
        return SessionResponse.from(findSessionOrThrow(sessionId));
    }

    @Transactional
    public SessionResponse advanceQuestion(Long sessionId) {
        InterviewSession session = findSessionOrThrow(sessionId);
        int nextIndex = session.getCurrentQuestionIndex() + 1;
        if (nextIndex >= session.getQuestions().size()) {
            session.setStatus(InterviewStatus.COMPLETED);
        } else {
            session.setCurrentQuestionIndex(nextIndex);
            saveQuestionPrompt(session, session.getQuestions().get(nextIndex));
        }
        return SessionResponse.from(sessionRepository.save(session));
    }

    @Transactional
    public EvaluationResponse evaluateSession(Long sessionId) {
        InterviewSession session = findSessionOrThrow(sessionId);
        if (session.getOverallScore() == null) {
            AiQuestionService.EvaluationResult result =
                    aiQuestionService.evaluateSession(session.getQuestions());
            session.setOverallScore(result.overallScore());
            session.setStrengths(result.strengths());
            session.setWeakAreas(result.weakAreas());
            session.setEvaluationSummary(result.summary());
            session.setStatus(InterviewStatus.COMPLETED);
            session = sessionRepository.save(session);
        }
        return EvaluationResponse.from(session);
    }

    public InterviewSession findSessionOrThrow(Long sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> ApiException.notFound("Interview session not found"));
    }

    private QuestionType parseQuestionType(String value) {
        try {
            return QuestionType.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            return QuestionType.THEORY;
        }
    }

    private void saveGreetingMessage(InterviewSession session, InterviewQuestion first) {
        ChatMessage greeting = new ChatMessage();
        greeting.setSession(session);
        greeting.setSender(MessageSender.AI);
        greeting.setContent("Welcome! I'll be your AI interviewer today. Let's start with Question 1: "
                + first.getQuestionText());
        chatMessageRepository.save(greeting);
    }

    private void saveQuestionPrompt(InterviewSession session, InterviewQuestion question) {
        ChatMessage message = new ChatMessage();
        message.setSession(session);
        message.setSender(MessageSender.AI);
        message.setContent("Question " + question.getQuestionOrder() + ": " + question.getQuestionText());
        chatMessageRepository.save(message);
    }
}
