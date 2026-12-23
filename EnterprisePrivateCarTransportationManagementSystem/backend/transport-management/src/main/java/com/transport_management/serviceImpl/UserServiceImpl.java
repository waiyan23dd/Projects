package com.transport_management.serviceImpl;

import com.transport_management.dto.UpdateProfileRequest;
import com.transport_management.dto.UpdateUserRequest;
import com.transport_management.entity.User;
import com.transport_management.enums.UserRole;
import com.transport_management.enums.UserStatus;
import com.transport_management.exception.ResourceNotFoundException;
import com.transport_management.repository.UserRepository;
import com.transport_management.service.UserService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import jakarta.persistence.EntityNotFoundException;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public User registerUser(User user) {

        if (userRepository.existsByUsername(user.getUsername())) {
            throw new IllegalArgumentException("Username already exists");
        }

        if (userRepository.existsByEmail(user.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));

        return userRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<User> getUserByEmail(String email) {

        return userRepository.findByEmailAndDeletedAtIsNull(email);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<User> getUserByUsername(String username) {

        return userRepository.findByUsernameAndDeletedAtIsNull(username);
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> getUsersByRole(UserRole role) {

        return userRepository.findAllByDeletedAtIsNull()
                .stream()
                .filter(user -> user.getRole() == role)
                .toList();
    }
    
    @Override
    public List<User> getAllUsers() {
        return userRepository.findAllByDeletedAtIsNull();
    }
    
    @Override
    public Optional<User> getUserById(Long userId) {
        return userRepository.findById(userId)
                .filter(user -> user.getDeletedAt() == null);
    }

    @Override
    public User updateUserStatus(Long userId, UserStatus status) {

        User user = userRepository.findById(userId)
                .filter(existingUser -> existingUser.getDeletedAt() == null)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found with ID: " + userId));

        user.setStatus(status);

        return userRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> searchUsers(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return userRepository.findAllByDeletedAtIsNull();
        }

        String searchKeyword = keyword.trim().toLowerCase(Locale.ROOT);

        return userRepository.findAllByDeletedAtIsNull()
                .stream()
                .filter(user ->
                        (user.getUsername() != null &&
                                user.getUsername().toLowerCase(Locale.ROOT).contains(searchKeyword))
                        ||
                        (user.getEmail() != null &&
                                user.getEmail().toLowerCase(Locale.ROOT).contains(searchKeyword))
                        ||
                        (user.getFullName() != null &&
                                user.getFullName().toLowerCase(Locale.ROOT).contains(searchKeyword))
                        ||
                        (user.getPhone() != null &&
                                user.getPhone().contains(searchKeyword))
                )
                .toList();
    }
    @Override
    public void changePassword(String currentPassword, String newPassword) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        User user = userRepository.findByEmailAndDeletedAtIsNull(
                authentication.getName()
        ).orElseThrow(() ->
                new EntityNotFoundException("User not found.")
        );

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException(
                    "Current password is incorrect."
            );
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException(
                    "New password must be at least 8 characters."
            );
        }

        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new IllegalArgumentException(
                    "New password must be different from your current password."
            );
        }

        user.setPassword(passwordEncoder.encode(newPassword));

        userRepository.save(user);
    }
    @Override
    @Transactional(readOnly = true)
    public void validateCurrentPassword(String currentPassword) {

        if (currentPassword == null || currentPassword.isBlank()) {
            throw new IllegalArgumentException(
                    "Current password is required."
            );
        }

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        User user = userRepository.findByEmailAndDeletedAtIsNull(
                authentication.getName()
        ).orElseThrow(() ->
                new EntityNotFoundException("User not found.")
        );

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException(
                    "Current password is incorrect."
            );
        }
    }
    @Override
    @Transactional(readOnly = true)
    public User getMyProfile(String email) {
        return userRepository.findByEmailAndDeletedAtIsNull(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found.")
                );
    }

    @Override
    @Transactional
    public User updateMyProfile(String email, UpdateProfileRequest request) {

        User user = getMyProfile(email);

        if (request.getUsername() == null ||
                request.getUsername().isBlank()) {
            throw new IllegalArgumentException("Username is required.");
        }

        String username = request.getUsername().trim();

        userRepository.findByUsernameAndDeletedAtIsNull(username)
                .ifPresent(existing -> {
                    if (!existing.getUserId().equals(user.getUserId())) {
                        throw new IllegalArgumentException(
                                "Username already exists."
                        );
                    }
                });

        user.setUsername(username);
        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        user.setAddress(request.getAddress());

        return userRepository.save(user);
    }
    @Override
    @Transactional
    public User updateUser(Long userId, UpdateUserRequest request) {

        User user = userRepository.findByUserIdAndDeletedAtIsNull(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found.")
                );

        if (request.getUsername() == null ||
                request.getUsername().isBlank()) {
            throw new IllegalArgumentException("Username is required.");
        }

        if (request.getEmail() == null ||
                request.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required.");
        }

        String username = request.getUsername().trim();
        String email = request.getEmail().trim();

        // Check duplicate username
        userRepository.findByUsernameAndDeletedAtIsNull(username)
                .ifPresent(existing -> {
                    if (!existing.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                "Username already exists."
                        );
                    }
                });

        // Check duplicate email
        userRepository.findByEmailAndDeletedAtIsNull(email)
                .ifPresent(existing -> {
                    if (!existing.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                "Email already exists."
                        );
                    }
                });

        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        user.setAddress(request.getAddress());
        user.setRole(request.getRole());
        user.setStatus(request.getStatus());

        return userRepository.save(user);
    }
}