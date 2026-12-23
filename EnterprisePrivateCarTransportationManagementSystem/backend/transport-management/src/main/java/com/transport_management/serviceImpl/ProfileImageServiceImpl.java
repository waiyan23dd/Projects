package com.transport_management.serviceImpl;

import com.transport_management.entity.User;
import com.transport_management.exception.ResourceNotFoundException;
import com.transport_management.repository.UserRepository;
import com.transport_management.service.ProfileImageService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProfileImageServiceImpl implements ProfileImageService {

    private final UserRepository userRepository;

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    @Override
    @Transactional
    public String uploadProfileImage(Long userId, MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select an image");
        }

        if (!ALLOWED_TYPES.contains(file.getContentType())) {
            throw new IllegalArgumentException("Only JPG, PNG and WEBP images are allowed");
        }

        if (file.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Image size must not exceed 5 MB");
        }

        User user = userRepository.findById(userId)
                .filter(existingUser -> existingUser.getDeletedAt() == null)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found with ID: " + userId));

        String extension = switch (file.getContentType()) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> throw new IllegalArgumentException("Unsupported image format");
        };

        String filename = UUID.randomUUID() + extension;

        try {

            Path directory = Paths.get(uploadDir, "profiles")
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(directory);

            Path destination = directory.resolve(filename).normalize();

            if (!destination.startsWith(directory)) {
                throw new IllegalArgumentException("Invalid file path");
            }

            file.transferTo(destination);

            // Delete previous profile image if it belongs to this upload folder
            String oldImage = user.getProfileImage();

            if (oldImage != null && oldImage.startsWith("/uploads/profiles/")) {

                String oldFilename = oldImage.substring("/uploads/profiles/".length());

                if (!oldFilename.contains("/") && !oldFilename.contains("\\")) {
                    Files.deleteIfExists(directory.resolve(oldFilename).normalize());
                }
            }

            String imagePath = "/uploads/profiles/" + filename;

            user.setProfileImage(imagePath);

            userRepository.save(user);

            return imagePath;

        } catch (IOException e) {
            throw new RuntimeException("Failed to upload profile image", e);
        }
    }
}