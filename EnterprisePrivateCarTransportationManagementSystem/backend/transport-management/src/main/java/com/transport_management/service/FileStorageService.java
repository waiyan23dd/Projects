package com.transport_management.service;

import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {

    String storePaymentImage(MultipartFile image);
}