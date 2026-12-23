package com.transport_management.dto;

import com.transport_management.enums.UserRole;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class AuthResponse {

    private String message;

    private String token;

    private Long userId;

    private UserRole role;
}