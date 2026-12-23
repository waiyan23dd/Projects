package com.transport_management.serviceImpl;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.transport_management.dto.LoginRequest;
import com.transport_management.dto.RegisterRequest;
import com.transport_management.entity.User;
import com.transport_management.enums.LoginStatus;
import com.transport_management.enums.UserRole;
import com.transport_management.enums.UserStatus;
import com.transport_management.repository.UserRepository;
import com.transport_management.service.AuthService;
import com.transport_management.service.OtpVerificationService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpVerificationService otpVerificationService;

    // ==============================
    // REGISTER
    // ==============================

    @Override
    public Boolean register(RegisterRequest request) {

        String name = request.getName().trim();
        String email = request.getEmail().trim().toLowerCase();
        String phone = request.getPhone().trim();

        if (userRepository.existsByEmailAndDeletedAtIsNull(email)) {
            return false;
        }

        User user = new User();

        user.setUsername(name);
        user.setFullName(name);
        user.setEmail(email);
        user.setPhone(phone);
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        user.setRole(UserRole.CUSTOMER);
        user.setStatus(UserStatus.ACTIVE);
        user.setEnabled(false);

        User savedUser = userRepository.save(user);

        otpVerificationService.generateOtp(savedUser.getEmail());

        return true;
    }

    // ==============================
    // LOGIN
    // ==============================

    @Override
    public LoginStatus login(LoginRequest request) {

        String email = request.getEmail().trim().toLowerCase();

        // Find user by email
        User user = userRepository
                .findByEmailAndDeletedAtIsNull(email)
                .orElse(null);

        // Check email
        if (user == null) {
            return LoginStatus.INVALID_CREDENTIALS;
        }

        // Check password
        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {

            return LoginStatus.INVALID_CREDENTIALS;
        }

        // Check account status
        if (user.getStatus() != UserStatus.ACTIVE) {
            return LoginStatus.ACCOUNT_INACTIVE;
        }

        // Check email verification
        if (!Boolean.TRUE.equals(user.getEnabled())) {

            // Generate and send a new OTP
            otpVerificationService.generateOtp(user.getEmail());

            return LoginStatus.EMAIL_NOT_VERIFIED;
        }

        // Login successful
        return LoginStatus.SUCCESS;
    }
}