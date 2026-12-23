package com.transport_management.service;

import com.transport_management.dto.LoginRequest;
import com.transport_management.dto.RegisterRequest;
import com.transport_management.enums.LoginStatus;

public interface AuthService {

    Boolean register(RegisterRequest request);

    LoginStatus login(LoginRequest request);
}