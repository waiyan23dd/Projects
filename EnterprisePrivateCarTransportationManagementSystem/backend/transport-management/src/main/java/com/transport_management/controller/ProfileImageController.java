package com.transport_management.controller;

import com.transport_management.entity.User;
import com.transport_management.service.ProfileImageService;
import com.transport_management.service.UserService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class ProfileImageController {

    private final ProfileImageService profileImageService;
    private final UserService userService;

    @PostMapping("/{userId}/profile-image")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> uploadProfileImage(
            @PathVariable Long userId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {

        User currentUser = userService.getUserByEmail(
                authentication.getName()
        ).orElseThrow(() ->
                new RuntimeException("User not found.")
        );

        // Only allow users to upload their own profile image
        if (!currentUser.getUserId().equals(userId)) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "You cannot update another user's profile image.")
            );
        }

        String imagePath = profileImageService.uploadProfileImage(
                userId,
                file
        );

        return ResponseEntity.ok(
                Map.of(
                        "message", "Profile image uploaded successfully",
                        "profileImage", imagePath
                )
        );
    }
}