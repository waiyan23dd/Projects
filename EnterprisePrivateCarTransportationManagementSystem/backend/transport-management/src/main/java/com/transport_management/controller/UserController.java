package com.transport_management.controller;

import com.transport_management.dto.UpdateProfileRequest;
import com.transport_management.dto.UpdateUserRequest;
import com.transport_management.entity.User;
import com.transport_management.enums.UserRole;
import com.transport_management.enums.UserStatus;
import com.transport_management.service.UserService;
import com.transport_management.service.OtpVerificationService;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;


import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final OtpVerificationService otpVerificationService;

    @GetMapping("/all")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/{userId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getUserById(@PathVariable Long userId) {
        return userService.getUserById(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Register a new customer
    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody User user) {

        user.setRole(user.getRole());
        user.setStatus(UserStatus.ACTIVE);
        user.setEnabled(false);

        User savedUser = userService.registerUser(user);

        String otp = otpVerificationService.generateOtp(savedUser.getEmail());

        return ResponseEntity.status(HttpStatus.CREATED).body(
                Map.of(
                        "message", "Registration successful. Please check your email for the OTP verification code.",
                        "otp", otp
                )
        );
    }

    @GetMapping("/email/{email}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<User> getUserByEmail(@PathVariable String email) {
        return ResponseEntity.of(userService.getUserByEmail(email));
    }

    @GetMapping("/username/{username}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<User> getUserByUsername(@PathVariable String username) {
        return ResponseEntity.of(userService.getUserByUsername(username));
    }

    @GetMapping("/role/{role}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<User>> getUsersByRole(@PathVariable UserRole role) {
        return ResponseEntity.ok(userService.getUsersByRole(role));
    }

    @GetMapping("/search")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<User>> searchUsers(@RequestParam String keyword) {
        return ResponseEntity.ok(userService.searchUsers(keyword));
    }

    @PatchMapping("/{userId}/status")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<User> updateUserStatus(
            @PathVariable Long userId,
            @RequestParam UserStatus status) {
        return ResponseEntity.ok(userService.updateUserStatus(userId, status));
    }
 // Send OTP for password change
    @PostMapping("/change-password/send-otp")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, String>> sendPasswordChangeOtp(
            @RequestBody Map<String, String> request
    ) {

        String currentPassword = request.get("currentPassword");
        String newPassword = request.get("newPassword");

        if (currentPassword == null || currentPassword.isBlank()) {
            throw new IllegalArgumentException("Current password is required.");
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException(
                    "New password must be at least 8 characters."
            );
        }

        userService.validateCurrentPassword(currentPassword);

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        otpVerificationService.generatePasswordChangeOtp(
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of("message", "Password change OTP sent to your email.")
        );
    }

    // Verify OTP and change password
    @PostMapping("/change-password/verify-otp")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, String>> verifyPasswordChangeOtp(
            @RequestBody Map<String, String> request
    ) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        String email = authentication.getName();

        String otp = request.get("otp");
        String currentPassword = request.get("currentPassword");
        String newPassword = request.get("newPassword");

        if (otp == null || otp.isBlank()) {
            throw new IllegalArgumentException("OTP is required.");
        }

        if (currentPassword == null || currentPassword.isBlank()) {
            throw new IllegalArgumentException("Current password is required.");
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException(
                    "New password must be at least 8 characters."
            );
        }

        // Validate old password before consuming OTP
        userService.validateCurrentPassword(currentPassword);

        // Verify OTP
        boolean verified =
                otpVerificationService.verifyPasswordChangeOtp(email, otp);

        if (verified) {
            userService.changePassword(currentPassword, newPassword);
        }

        return ResponseEntity.ok(
                Map.of("message", "Password changed successfully.")
        );
    }
    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<?> getMyProfile(Authentication authentication) {

        User user = userService.getMyProfile(authentication.getName());

        return ResponseEntity.ok(Map.of(
                "userId", user.getUserId(),
                "username", user.getUsername(),
                "fullName", user.getFullName() == null ? "" : user.getFullName(),
                "email", user.getEmail(),
                "phone", user.getPhone() == null ? "" : user.getPhone(),
                "address", user.getAddress() == null ? "" : user.getAddress(),
                "profileImage", user.getProfileImage() == null ? "" : user.getProfileImage()
        ));
    }


    @PutMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<?> updateMyProfile(
            @RequestBody UpdateProfileRequest request,
            Authentication authentication) {

        User user = userService.updateMyProfile(
                authentication.getName(), request
        );

        return ResponseEntity.ok(Map.of(
                "message", "Profile updated successfully",
                "userId", user.getUserId(),
                "username", user.getUsername(),
                "fullName", user.getFullName() == null ? "" : user.getFullName(),
                "email", user.getEmail(),
                "phone", user.getPhone() == null ? "" : user.getPhone(),
                "address", user.getAddress() == null ? "" : user.getAddress(),
                "profileImage", user.getProfileImage() == null ? "" : user.getProfileImage()
        ));
    }
    @PutMapping("/{userId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> updateUser(
            @PathVariable Long userId,
            @RequestBody UpdateUserRequest request) {

        User updatedUser = userService.updateUser(userId, request);

        Map<String, Object> response = new HashMap<>();

        response.put("message", "User updated successfully");
        response.put("userId", updatedUser.getUserId());
        response.put("username", updatedUser.getUsername());
        response.put("email", updatedUser.getEmail());
        response.put("fullName", updatedUser.getFullName());
        response.put("phone", updatedUser.getPhone());
        response.put("address", updatedUser.getAddress());
        response.put("role", updatedUser.getRole());
        response.put("status", updatedUser.getStatus());
        response.put("enabled", updatedUser.getEnabled());
        response.put("profileImage", updatedUser.getProfileImage());

        return ResponseEntity.ok(response);
    }
}