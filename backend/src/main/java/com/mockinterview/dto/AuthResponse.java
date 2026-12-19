package com.mockinterview.dto;

import com.mockinterview.entity.User;

public record AuthResponse(
        String accessToken,
        String refreshToken,
        Long userId,
        String name,
        String email
) {
    public static AuthResponse of(String accessToken, String refreshToken, User user) {
        return new AuthResponse(accessToken, refreshToken, user.getId(), user.getName(), user.getEmail());
    }
}
