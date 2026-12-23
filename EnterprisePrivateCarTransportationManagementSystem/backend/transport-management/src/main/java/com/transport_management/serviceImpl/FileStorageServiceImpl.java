package com.transport_management.serviceImpl;

import com.transport_management.service.FileStorageService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileStorageServiceImpl implements FileStorageService {

    @Value("${file.upload-dir:uploads}")
    private String uploadDirectory;

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    @Override
    public String storePaymentImage(MultipartFile image) {

        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException(
                    "Payment transaction image is required."
            );
        }

        if (image.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException(
                    "Image size must not exceed 5 MB."
            );
        }

        if (image.getContentType() == null
                || !ALLOWED_TYPES.contains(image.getContentType())) {

            throw new IllegalArgumentException(
                    "Only JPG, PNG and WEBP images are allowed."
            );
        }

        try {

            String contentType = image.getContentType();

            String extension = switch (contentType) {
                case "image/jpeg" -> ".jpg";
                case "image/png" -> ".png";
                case "image/webp" -> ".webp";
                default -> throw new IllegalArgumentException(
                        "Unsupported image format."
                );
            };

            Path uploadPath = Paths.get(
                    uploadDirectory,
                    "payment-proofs"
            ).toAbsolutePath().normalize();

            Files.createDirectories(uploadPath);

            String fileName =
                    UUID.randomUUID() + extension;

            Path destination = uploadPath.resolve(fileName);

            Files.copy(
                    image.getInputStream(),
                    destination,
                    StandardCopyOption.REPLACE_EXISTING
            );

            return "/uploads/payment-proofs/" + fileName;

        } catch (IOException exception) {

            throw new RuntimeException(
                    "Failed to store payment transaction image.",
                    exception
            );
        }
    }
}