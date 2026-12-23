package com.transport_management.dto;

import java.time.LocalDate;
import java.util.List;

import com.transport_management.enums.DriverStatus;

public record DriverResponse(
        Long driverId,
        Long userId,
        String username,
        String fullName,
        String email,
        String phone,
        Long vehicleId,
        String vehicleNumber,
        String vehicleModel,
        String licenseNumber,
        LocalDate licenseExpiryDate,
        Integer experienceYears,
        String emergencyContact,
        DriverStatus status,
        List<DriverImageResponse> driverImages
) {
}