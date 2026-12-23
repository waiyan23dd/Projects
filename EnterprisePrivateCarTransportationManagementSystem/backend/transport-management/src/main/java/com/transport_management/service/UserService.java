package com.transport_management.service;

import com.transport_management.dto.UpdateProfileRequest;
import com.transport_management.dto.UpdateUserRequest;
import com.transport_management.entity.User;
import com.transport_management.enums.UserRole;
import com.transport_management.enums.UserStatus;

import java.util.List;
import java.util.Optional;

public interface UserService {

    User registerUser(User user);
    
    List<User> getAllUsers();
    
    Optional<User> getUserById(Long userId);

    Optional<User> getUserByEmail(String email);

    Optional<User> getUserByUsername(String username);

    List<User> getUsersByRole(UserRole role);

    User updateUserStatus(Long userId, UserStatus status);

    List<User> searchUsers(String keyword);
    void changePassword(String currentPassword, String newPassword);
    void validateCurrentPassword(String currentPassword);
    
    User getMyProfile(String email);

    User updateMyProfile(String email, UpdateProfileRequest request);
    User updateUser(Long userId, UpdateUserRequest request);
}