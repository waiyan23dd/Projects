package com.transport_management.dto;

import com.transport_management.enums.DriverImageType;

public record DriverImageResponse(
        Long driverImageId,
        DriverImageType imageType,
        String imageUrl
) {
}