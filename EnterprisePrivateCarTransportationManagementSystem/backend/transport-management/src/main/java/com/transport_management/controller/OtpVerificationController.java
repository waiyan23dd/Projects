package com.transport_management.controller;

import com.transport_management.dto.SendOtpRequest;
import com.transport_management.dto.VerifyOtpRequest;

import com.transport_management.service.OtpVerificationService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/otp")
@RequiredArgsConstructor
public class OtpVerificationController {

    private final OtpVerificationService otpVerificationService;

    @PostMapping("/send")
    public ResponseEntity<?> sendOtp(
            @Valid @RequestBody SendOtpRequest request) {

        otpVerificationService.generateOtp(request.getEmail());

        return ResponseEntity.ok(
                Map.of("message", "OTP has been sent to your email.")
        );
    }

    @PostMapping("/verify")
    public ResponseEntity<?> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request) {

        boolean verified = otpVerificationService.verifyOtp(
                request.getEmail(),
                request.getOtp()
        );

        if (verified) {
            return ResponseEntity.ok(
                    Map.of("message", "Email verified successfully.")
            );
        }

        return ResponseEntity.badRequest().body(
                Map.of("message", "OTP verification failed.")
        );
    }

    @PostMapping("/resend")
    public ResponseEntity<?> resendOtp(
            @Valid @RequestBody SendOtpRequest request) {

        otpVerificationService.resendOtp(request.getEmail());

        return ResponseEntity.ok(
                Map.of("message", "A new OTP has been sent to your email.")
        );
    }
}