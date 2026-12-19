package com.mockinterview.controller;

import com.mockinterview.common.ApiResponse;
import com.mockinterview.dto.ChatMessageRequest;
import com.mockinterview.dto.ChatMessageResponse;
import com.mockinterview.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/interviews/{sessionId}/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping
    public ApiResponse<List<ChatMessageResponse>> getMessages(@PathVariable Long sessionId) {
        return ApiResponse.ok(chatService.getMessages(sessionId));
    }

    @PostMapping
    public ApiResponse<ChatMessageResponse> sendMessage(
            @PathVariable Long sessionId,
            @Valid @RequestBody ChatMessageRequest request
    ) {
        return ApiResponse.ok(chatService.sendMessage(sessionId, request.content()));
    }
}