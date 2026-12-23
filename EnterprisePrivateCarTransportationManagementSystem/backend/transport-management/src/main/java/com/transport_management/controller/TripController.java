
package com.transport_management.controller;

import com.transport_management.dto.DriverTripResponse;
import com.transport_management.entity.Trip;
import com.transport_management.enums.TripStatus;
import com.transport_management.service.TripService;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    // ==========================================
    // CREATE TRIP
    // ==========================================

    @PostMapping
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Trip> createTrip(
            @RequestBody Trip trip) {

        Trip savedTrip = tripService.createTrip(trip);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedTrip);
    }

    // ==========================================
    // UPDATE TRIP
    // ==========================================

    @PutMapping("/{tripId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Trip> updateTrip(
            @PathVariable Long tripId,
            @RequestBody Trip trip) {

        return ResponseEntity.ok(
                tripService.updateTrip(tripId, trip)
        );
    }

    // ==========================================
    // GET ALL TRIPS
    // ==========================================

    @GetMapping("/all")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Trip>> getAllTrips() {

        return ResponseEntity.ok(
                tripService.getAllTrips()
        );
    }

    // ==========================================
    // GET TRIP BY ID
    // ==========================================

    @GetMapping("/{tripId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Trip> getTripById(
            @PathVariable Long tripId) {

        return ResponseEntity.of(
                tripService.getTripById(tripId)
        );
    }

    // ==========================================
    // GET TRIP BY BOOKING ID
    // ==========================================

    @GetMapping("/booking/{bookingId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Trip> getTripByBookingId(
            @PathVariable Long bookingId) {

        return ResponseEntity.of(
                tripService.getTripByBookingId(bookingId)
        );
    }

    // ==========================================
    // GET TRIPS BY DRIVER
    // ==========================================

    @GetMapping("/driver/{driverId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<DriverTripResponse>> getTripsByDriver(
            @PathVariable Long driverId) {

        return ResponseEntity.ok(
                tripService.getTripsByDriver(driverId)
        );
    }

    // ==========================================
    // GET TRIPS BY VEHICLE
    // ==========================================

    @GetMapping("/vehicle/{vehicleId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Trip>> getTripsByVehicle(
            @PathVariable Long vehicleId) {

        return ResponseEntity.ok(
                tripService.getTripsByVehicle(vehicleId)
        );
    }

    // ==========================================
    // GET TRIPS BY DATE
    // ==========================================

    @GetMapping("/date")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Trip>> getTripsByDate(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        return ResponseEntity.ok(
                tripService.getTripsByDate(date)
        );
    }

    // ==========================================
    // GET TRIPS BY STATUS
    // ==========================================

    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Trip>> getTripsByStatus(
            @PathVariable TripStatus status) {

        return ResponseEntity.ok(
                tripService.getTripsByStatus(status)
        );
    }

    // ==========================================
    // START TRIP
    // ==========================================

    @PutMapping("/{tripId}/start")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Map<String, Object>> startTrip(
            @PathVariable Long tripId) {

        Trip updatedTrip = tripService.startTrip(tripId);

        return ResponseEntity.ok(
                Map.of(
                        "message", "Trip started successfully",
                        "tripId", updatedTrip.getTripId(),
                        "tripStatus", updatedTrip.getTripStatus().name(),
                        "actualDepartureTime",
                        updatedTrip.getActualDepartureTime()
                )
        );
    }

    // ==========================================
    // COMPLETE TRIP
    // ==========================================

    @PutMapping("/{tripId}/complete")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Map<String, Object>> completeTrip(
            @PathVariable Long tripId) {

        Trip updatedTrip = tripService.completeTrip(tripId);

        Map<String, Object> response = new HashMap<>();

        response.put(
                "message",
                Boolean.TRUE.equals(updatedTrip.getStartMissed())
                        ? "Trip completed. Driver missed starting the trip."
                        : "Trip completed successfully."
        );

        response.put("tripId", updatedTrip.getTripId());

        response.put("tripStatus", updatedTrip.getTripStatus().name());

        response.put(
                "actualDepartureTime",
                updatedTrip.getActualDepartureTime()
        );

        response.put(
                "actualArrivalTime",
                updatedTrip.getActualArrivalTime()
        );

        response.put(
                "startMissed",
                updatedTrip.getStartMissed()
        );

        response.put(
                "startReportedAt",
                updatedTrip.getStartReportedAt()
        );

        response.put(
                "startNote",
                updatedTrip.getStartNote()
        );

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // REASSIGN TRIP AFTER VEHICLE BREAKDOWN
    // ==========================================

    @PutMapping("/{tripId}/reassign-after-breakdown")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Map<String, Object>> reassignAfterBreakdown(
            @PathVariable Long tripId) {

        Trip updatedTrip = tripService.reassignAfterBreakdown(tripId);

        Map<String, Object> response = new HashMap<>();

        response.put(
                "message",
                "Vehicle breakdown reported. Bookings have been reassigned to subsequent eligible trips."
        );

        response.put("brokenTripId", updatedTrip.getTripId());

        response.put(
                "tripStatus",
                updatedTrip.getTripStatus().name()
        );

        response.put(
                "brokenVehicleStatus",
                updatedTrip.getVehicleQueue()
                        .getVehicle()
                        .getStatus()
                        .name()
        );

        response.put(
                "queueStatus",
                updatedTrip.getVehicleQueue()
                        .getQueueStatus()
                        .name()
        );

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // CANCEL TRIP
    // ==========================================

    @PutMapping("/{tripId}/cancel")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Trip> cancelTrip(
            @PathVariable Long tripId) {

        return ResponseEntity.ok(
                tripService.cancelTrip(tripId)
        );
    }

    // ==========================================
    // SOFT DELETE TRIP
    // ==========================================

    @DeleteMapping("/{tripId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Map<String, String>> deleteTrip(
            @PathVariable Long tripId) {

        tripService.deleteTrip(tripId);

        return ResponseEntity.ok(
                Map.of("message", "Trip deleted successfully")
        );
    }
}
