package com.transport_management.controller;

import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.transport_management.dto.LoginRequest;
import com.transport_management.dto.RegisterRequest;
import com.transport_management.entity.User;
import com.transport_management.enums.LoginStatus;
import com.transport_management.repository.UserRepository;
import com.transport_management.service.AuthService;
import com.transport_management.service.JwtService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    // ==============================
    // CUSTOMER REGISTER
    // ==============================

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @Valid @RequestBody RegisterRequest request) {

        Boolean status = authService.register(request);

        if (status) {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of(
                            "status", "SUCCESS",
                            "msg", "Registration successful. Please check your email for the OTP verification code."
                    ));
        }

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                        "status", "EMAIL_EXISTS",
                        "msg", "Email already exists"
                ));
    }

    // ==============================
    // SHARED LOGIN
    // CUSTOMER, DRIVER, GATE
    // ==============================

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest loginRequest) {

        LoginStatus status = authService.login(loginRequest);

        switch (status) {

            case SUCCESS:

                String email = loginRequest.getEmail()
                        .trim()
                        .toLowerCase();

                User user = userRepository
                        .findByEmailAndDeletedAtIsNull(email)
                        .orElseThrow();

                String token = jwtService.generateToken(user.getEmail());

                return ResponseEntity.ok(Map.of(
                        "status", "SUCCESS",
                        "msg", "Login success",
                        "token", token,
                        "userId", user.getUserId(),
                        "role", user.getRole().name(),
                        "username",user.getUsername(),
                        "email",user.getEmail(),
                        "profileImage",user.getProfileImage()!=null?user.getProfileImage():"",
                        "phoneNumber",user.getPhone()));

            case EMAIL_NOT_VERIFIED:

                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "status", "EMAIL_NOT_VERIFIED",
                                "msg", "Please verify your email before signing in.",
                                "email", loginRequest.getEmail()
                                        .trim()
                                        .toLowerCase()
                        ));

            case INVALID_CREDENTIALS:

                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of(
                                "status", "INVALID_CREDENTIALS",
                                "msg", "Invalid email or password"
                        ));

            case ACCOUNT_INACTIVE:

                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "status", "ACCOUNT_INACTIVE",
                                "msg", "Your account is inactive."
                        ));

            default:

                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body(Map.of(
                                "msg", "Something went wrong"
                        ));
        }
    }
}