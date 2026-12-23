package com.transport_management.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record DriverTripResponse(
        Long tripId,
        LocalDate travelDate,
        LocalTime departureTime,
        String direction,
        Integer passengerCount,
        String tripStatus,
        List<DriverBookingResponse> bookings
) {
}