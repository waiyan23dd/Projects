package com.transport_management.dto;

public record DriverBookingResponse(

        Long bookingId,

        String bookingNumber,

        String customerName,

        String contactName,

        String contactPhone,

        String pickupAddress,

        String dropoffAddress,

        Integer passengerCount,

        String bookingStatus,

        String specialRequest

) {
}