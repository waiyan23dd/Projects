package com.transport_management.service;

import com.transport_management.entity.Fare;
import com.transport_management.enums.BookingFareType;
import com.transport_management.enums.QueueDirection;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FareService {

    Fare createFare(Fare fare);

    List<Fare> getFaresByDirection(QueueDirection direction);

    Optional<Fare> getCurrentFare(
            QueueDirection direction,
            LocalDate travelDate
    );

    BigDecimal calculateFare(
            QueueDirection direction,
            LocalDate travelDate,
            Integer passengerCount,
            BookingFareType fareType
    );

    Fare activateFare(Long fareId);

    Fare deactivateFare(Long fareId);
}