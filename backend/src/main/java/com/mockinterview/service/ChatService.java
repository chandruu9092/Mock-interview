package com.mockinterview.service;

import com.mockinterview.common.ApiException;
import com.mockinterview.dto.ChatMessageResponse;
import com.mockinterview.entity.*;
import com.mockinterview.repository.ChatMessageRepository;
import com.mockinterview.repository.InterviewQuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final InterviewQuestionRepository questionRepository;
    private final InterviewService interviewService;
    private final AiQuestionService aiQuestionService;

    public ChatService(
            ChatMessageRepository chatMessageRepository,
            InterviewQuestionRepository questionRepository,
            InterviewService interviewService,
            AiQuestionService aiQuestionService
    ) {
        this.chatMessageRepository = chatMessageRepository;
        this.questionRepository = questionRepository;
        this.interviewService = interviewService;
        this.aiQuestionService = aiQuestionService;
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(Long sessionId) {
        interviewService.findSessionOrThrow(sessionId);
        return chatMessageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId).stream()
                .map(ChatMessageResponse::from)
                .toList();
    }

    @Transactional
    public ChatMessageResponse sendMessage(Long sessionId, String userText) {
        InterviewSession session = interviewService.findSessionOrThrow(sessionId);
        InterviewQuestion current = getCurrentQuestion(session);

        saveMessage(session, MessageSender.USER, userText.trim(), null);
        current.setUserAnswer(userText.trim());
        questionRepository.save(current);

        AiQuestionService.AiReply aiReply =
                aiQuestionService.generateReply(current, userText, session.getSkills());
        ChatMessage saved = saveMessage(session, MessageSender.AI, aiReply.reply(), aiReply.codeSnippet());
        return ChatMessageResponse.from(saved);
    }

    private InterviewQuestion getCurrentQuestion(InterviewSession session) {
        int index = session.getCurrentQuestionIndex();
        if (index < 0 || index >= session.getQuestions().size()) {
            throw ApiException.badRequest("No active question for this session");
        }
        return session.getQuestions().get(index);
    }

    private ChatMessage saveMessage(
            InterviewSession session,
            MessageSender sender,
            String content,
            String codeSnippet
    ) {
        ChatMessage message = new ChatMessage();
        message.setSession(session);
        message.setSender(sender);
        message.setContent(content);
        message.setCodeSnippet(codeSnippet);
        return chatMessageRepository.save(message);
    }
}
