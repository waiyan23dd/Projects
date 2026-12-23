package com.transport_management.serviceImpl;

import com.transport_management.entity.Fare;
import com.transport_management.enums.BookingFareType;
import com.transport_management.enums.QueueDirection;
import com.transport_management.repository.FareRepository;
import com.transport_management.service.FareService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class FareServiceImpl implements FareService {

    private final FareRepository fareRepository;

    @Override
    public Fare createFare(Fare fare) {

        if (fare.getDirection() == null) {
            throw new IllegalArgumentException(
                    "Fare direction is required."
            );
        }

        if (fare.getWholeCarFare() == null ||
                fare.getWholeCarFare().compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Whole car fare must be greater than zero."
            );
        }

        if (fare.getPricePerPassenger() == null ||
                fare.getPricePerPassenger().compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Price per passenger must be greater than zero."
            );
        }

        if (fare.getEffectiveFrom() == null) {
            throw new IllegalArgumentException(
                    "Effective from date is required."
            );
        }

        if (fare.getEffectiveTo() != null &&
                fare.getEffectiveTo().isBefore(fare.getEffectiveFrom())) {

            throw new IllegalArgumentException(
                    "Effective to date cannot be before effective from date."
            );
        }

        fare.setFareId(null);

        if (fare.getActive() == null) {
            fare.setActive(true);
        }

        return fareRepository.save(fare);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Fare> getFaresByDirection(QueueDirection direction) {

        if (direction == null) {
            throw new IllegalArgumentException(
                    "Fare direction is required."
            );
        }

        return fareRepository
                .findAllByDirectionAndDeletedAtIsNull(direction);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Fare> getCurrentFare(
            QueueDirection direction,
            LocalDate travelDate
    ) {

        if (direction == null || travelDate == null) {
            throw new IllegalArgumentException(
                    "Direction and travel date are required."
            );
        }

        return fareRepository
                .findAllByDirectionAndActiveTrueAndEffectiveFromLessThanEqualAndDeletedAtIsNullOrderByEffectiveFromDesc(
                        direction,
                        travelDate
                )
                .stream()
                .filter(fare ->
                        fare.getEffectiveTo() == null ||
                        !fare.getEffectiveTo().isBefore(travelDate)
                )
                .findFirst();
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal calculateFare(
            QueueDirection direction,
            LocalDate travelDate,
            Integer passengerCount,
            BookingFareType fareType
    ) {

        if (passengerCount == null ||
                passengerCount < 1 ||
                passengerCount > 4) {

            throw new IllegalArgumentException(
                    "Passenger count must be between 1 and 4."
            );
        }

        if (fareType == null) {
            throw new IllegalArgumentException(
                    "Fare type is required."
            );
        }

        Fare fare = getCurrentFare(direction, travelDate)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "No applicable fare found for this direction and travel date."
                        )
                );

        if (fareType == BookingFareType.PER_PASSENGER) {

            return fare.getPricePerPassenger()
                    .multiply(BigDecimal.valueOf(passengerCount));

        }

        if (fareType == BookingFareType.WHOLE_CAR) {

            return fare.getWholeCarFare();
        }

        throw new IllegalArgumentException("Invalid fare type.");
    }

    @Override
    public Fare activateFare(Long fareId) {

        Fare fare = fareRepository
                .findByFareIdAndDeletedAtIsNull(fareId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Fare not found.")
                );

        fare.setActive(true);

        return fareRepository.save(fare);
    }

    @Override
    public Fare deactivateFare(Long fareId) {

        Fare fare = fareRepository
                .findByFareIdAndDeletedAtIsNull(fareId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Fare not found.")
                );

        fare.setActive(false);

        return fareRepository.save(fare);
    }
}