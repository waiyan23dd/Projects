package com.transport_management.service;

import org.springframework.web.multipart.MultipartFile;

public interface ProfileImageService {

    String uploadProfileImage(Long userId, MultipartFile file);
}