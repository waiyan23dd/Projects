package com.transport_management.dto;

import com.transport_management.enums.UserRole;
import com.transport_management.enums.UserStatus;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateUserRequest {

    private String username;

    private String email;

    private String fullName;

    private String phone;

    private String address;

    private UserRole role;

    private UserStatus status;
}