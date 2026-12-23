package com.transport_management.service;

public interface OtpVerificationService {
    String generateOtp(String email);
    boolean verifyOtp(String email, String otpCode);
    void resendOtp(String email);
    
    void generatePasswordChangeOtp(String email);

    boolean verifyPasswordChangeOtp(String email, String otpCode);
}