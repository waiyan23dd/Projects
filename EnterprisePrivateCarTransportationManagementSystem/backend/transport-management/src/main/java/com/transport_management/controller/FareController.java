package com.transport_management.controller;

import com.transport_management.entity.Fare;
import com.transport_management.enums.BookingFareType;
import com.transport_management.enums.QueueDirection;
import com.transport_management.service.FareService;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/fares")
@RequiredArgsConstructor
public class FareController {

    private final FareService fareService;

    // Create fare
    @PostMapping("/create")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> createFare(@RequestBody Fare fare) {

        Fare createdFare = fareService.createFare(fare);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(createdFare);
    }

    // Get all fares by direction
    @GetMapping("/direction/{direction}")
    @PreAuthorize("hasAnyRole('GATE', 'CUSTOMER')")
    public ResponseEntity<?> getFaresByDirection(
            @PathVariable QueueDirection direction
    ) {

        List<Fare> fares =
                fareService.getFaresByDirection(direction);

        return ResponseEntity.ok(fares);
    }

    // Get current applicable fare
    @GetMapping("/current")
    @PreAuthorize("hasAnyRole('GATE', 'CUSTOMER')")
    public ResponseEntity<?> getCurrentFare(
            @RequestParam QueueDirection direction,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate travelDate
    ) {

        Optional<Fare> fare =
                fareService.getCurrentFare(direction, travelDate);

        if (fare.isEmpty()) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(Map.of(
                            "message",
                            "No applicable fare found."
                    ));
        }

        return ResponseEntity.ok(fare.get());
    }

    // Calculate fare
    @GetMapping("/calculate")
    @PreAuthorize("hasAnyRole('GATE', 'CUSTOMER')")
    public ResponseEntity<?> calculateFare(
            @RequestParam QueueDirection direction,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate travelDate,

            @RequestParam Integer passengerCount,

            @RequestParam BookingFareType fareType
    ) {

        BigDecimal totalFare = fareService.calculateFare(
                direction,
                travelDate,
                passengerCount,
                fareType
        );

        return ResponseEntity.ok(
                Map.of(
                        "direction", direction,
                        "travelDate", travelDate,
                        "passengerCount", passengerCount,
                        "fareType", fareType,
                        "totalFare", totalFare
                )
        );
    }

    // Activate fare
    @PatchMapping("/{fareId}/activate")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> activateFare(
            @PathVariable Long fareId
    ) {

        Fare fare = fareService.activateFare(fareId);

        return ResponseEntity.ok(fare);
    }

    // Deactivate fare
    @PatchMapping("/{fareId}/deactivate")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> deactivateFare(
            @PathVariable Long fareId
    ) {

        Fare fare = fareService.deactivateFare(fareId);

        return ResponseEntity.ok(fare);
    }
}