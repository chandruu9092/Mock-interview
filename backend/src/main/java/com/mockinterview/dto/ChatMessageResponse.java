package com.mockinterview.dto;

import com.mockinterview.entity.ChatMessage;

import java.time.Instant;

public record ChatMessageResponse(
        Long id,
        String sender,
        String content,
        String codeSnippet,
        Instant createdAt
) {
    public static ChatMessageResponse from(ChatMessage message) {
        return new ChatMessageResponse(
                message.getId(),
                message.getSender().name(),
                message.getContent(),
                message.getCodeSnippet(),
                message.getCreatedAt()
        );
    }
}
