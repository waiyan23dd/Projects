package com.transport_management.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.transport_management.entity.Booking;
import com.transport_management.entity.BookingContact;
import com.transport_management.entity.Driver;
import com.transport_management.entity.Trip;
import com.transport_management.entity.User;

import com.transport_management.repository.DriverRepository;
import com.transport_management.repository.UserRepository;

import com.transport_management.service.TripService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/driver")
@RequiredArgsConstructor
public class DriverTripController {

    private final TripService tripService;
    private final DriverRepository driverRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    // get trips assigned to the logged-in driver
    @GetMapping("/trips")
    public ResponseEntity<?> getMyTrips(Authentication authentication) {

        Driver driver = getAuthenticatedDriver(authentication);

        return ResponseEntity.ok(
                tripService.getTripsByDriver(driver.getDriverId())
        );
    }

    // get a specific trip with all bookings
    @GetMapping("/trips/{tripId}")
    public ResponseEntity<?> getMyTrip(
            @PathVariable Long tripId,
            Authentication authentication) {

        Driver driver = getAuthenticatedDriver(authentication);

        Trip trip = getAssignedTrip(tripId, driver);

        List<Map<String, Object>> bookings = trip.getBookings()
                .stream()
                .map(this::convertBookingToResponse)
                .toList();

        int passengerCount = trip.getBookings()
                .stream()
                .mapToInt(booking ->
                        booking.getPassengerCount() != null
                                ? booking.getPassengerCount()
                                : 0)
                .sum();

        Map<String, Object> response = new HashMap<>();

        response.put("tripId", trip.getTripId());

        response.put("tripStatus",
                trip.getTripStatus() != null
                        ? trip.getTripStatus().name()
                        : null);

        response.put("scheduledDepartureTime",
                trip.getScheduledDepartureTime());

        response.put("actualDepartureTime",
                trip.getActualDepartureTime());

        response.put("actualArrivalTime",
                trip.getActualArrivalTime());

        response.put("passengerCount", passengerCount);

        // vehicle queue information
        response.put("queueId",
                trip.getVehicleQueue().getQueueId());

        response.put("queueNumber",
                trip.getVehicleQueue().getQueueNumber());

        response.put("travelDate",
                trip.getVehicleQueue().getQueueDate());

        response.put("direction",
                trip.getVehicleQueue().getQueueDirection().name());

        // vehicle information
        response.put("vehicleNumber",
                trip.getVehicleQueue().getVehicle().getVehicleNumber());

        response.put("bookings", bookings);

        response.put("notes", trip.getNotes());

        return ResponseEntity.ok(response);
    }

    // get driver profile
    @GetMapping("/profile")
    public ResponseEntity<?> getMyProfile(
            Authentication authentication) {

        Driver driver = getAuthenticatedDriver(authentication);
        User user = driver.getUser();

        Map<String, Object> profile = new HashMap<>();

        profile.put("driverId", driver.getDriverId());
        profile.put("userId", user.getUserId());
        profile.put("username", user.getUsername());
        profile.put("fullName", user.getFullName());
        profile.put("email", user.getEmail());
        profile.put("phone", user.getPhone());
        profile.put("address", user.getAddress());
        profile.put("role", user.getRole().name());

        profile.put("licenseNumber", driver.getLicenseNumber());
        profile.put("licenseExpiryDate", driver.getLicenseExpiryDate());
        profile.put("experienceYears", driver.getExperienceYears());
        profile.put("driverStatus",
                driver.getStatus() != null
                        ? driver.getStatus().name()
                        : null);

        return ResponseEntity.ok(profile);
    }

    // change password
    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(
            Authentication authentication,
            @RequestBody Map<String, String> request) {

        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        String currentPassword = request.get("currentPassword");
        String newPassword = request.get("newPassword");
        String confirmPassword = request.get("confirmPassword");

        if (currentPassword == null
                || newPassword == null
                || confirmPassword == null) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "All password fields are required")
            );
        }

        if (!passwordEncoder.matches(
                currentPassword, user.getPassword())) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Current password is incorrect")
            );
        }

        if (newPassword.length() < 8) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "New password must contain at least 8 characters")
            );
        }

        if (!newPassword.equals(confirmPassword)) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "New password and confirmation do not match")
            );
        }

        if (passwordEncoder.matches(
                newPassword, user.getPassword())) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "New password must be different from current password")
            );
        }

        user.setPassword(passwordEncoder.encode(newPassword));

        userRepository.save(user);

        return ResponseEntity.ok(
                Map.of("message",
                        "Password changed successfully")
        );
    }

    // start assigned trip
    @PutMapping("/trips/{tripId}/start")
    public ResponseEntity<?> startTrip(
            @PathVariable Long tripId,
            Authentication authentication) {

        Driver driver = getAuthenticatedDriver(authentication);

        getAssignedTrip(tripId, driver);

        Trip updatedTrip = tripService.startTrip(tripId);

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Trip started successfully");
        response.put("tripId", updatedTrip.getTripId());
        response.put("tripStatus", updatedTrip.getTripStatus().name());
        response.put("actualDepartureTime",
                updatedTrip.getActualDepartureTime());

        return ResponseEntity.ok(response);
    }

 // complete assigned trip
    @PutMapping("/trips/{tripId}/complete")
    public ResponseEntity<?> completeTrip(
            @PathVariable Long tripId,
            Authentication authentication) {

        Driver driver = getAuthenticatedDriver(authentication);

        Trip existingTrip = getAssignedTrip(tripId, driver);

        if (existingTrip.getTripStatus() == null) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Trip status is missing.")
            );
        }

        Trip updatedTrip = tripService.completeTrip(tripId);

        Map<String, Object> response = new HashMap<>();

        response.put("message",
                updatedTrip.getStartMissed()
                        ? "Trip completed. Start Trip was missed."
                        : "Trip completed successfully.");

        response.put("tripId", updatedTrip.getTripId());

        response.put("tripStatus", updatedTrip.getTripStatus().name());

        response.put("actualDepartureTime",
                updatedTrip.getActualDepartureTime());

        response.put("actualArrivalTime",
                updatedTrip.getActualArrivalTime());

        response.put("startMissed",
                updatedTrip.getStartMissed());

        response.put("startReportedAt",
                updatedTrip.getStartReportedAt());

        response.put("startNote",
                updatedTrip.getStartNote());

        return ResponseEntity.ok(response);
    }

    // convert booking information for driver app
    private Map<String, Object> convertBookingToResponse(
            Booking booking) {

        Map<String, Object> bookingData = new HashMap<>();

        BookingContact contact = booking.getContact();

        bookingData.put("bookingId", booking.getBookingId());
        bookingData.put("bookingNumber", booking.getBookingNumber());

        bookingData.put("customerName",
                booking.getCustomer() != null
                        ? booking.getCustomer().getFullName()
                        : null);

        bookingData.put("contactName",
                contact != null
                        ? contact.getContactName()
                        : null);

        bookingData.put("contactPhone",
                contact != null
                        ? contact.getContactPhone()
                        : null);

        bookingData.put("pickupAddress",
                contact != null
                        ? contact.getPickupAddress()
                        : null);

        bookingData.put("dropoffAddress",
                contact != null
                        ? contact.getDropoffAddress()
                        : null);

        bookingData.put("passengerCount",
                booking.getPassengerCount());

        bookingData.put("bookingStatus",
                booking.getBookingStatus() != null
                        ? booking.getBookingStatus().name()
                        : null);

        bookingData.put("specialRequest",
                booking.getSpecialRequest());

        return bookingData;
    }

    // check whether the trip belongs to the authenticated driver
    private Trip getAssignedTrip(
            Long tripId,
            Driver driver) {

        Trip trip = tripService.getTripById(tripId)
                .orElseThrow(() ->
                        new RuntimeException("Trip not found"));

        if (trip.getVehicleQueue() == null
                || trip.getVehicleQueue().getVehicle() == null
                || trip.getVehicleQueue().getVehicle().getDriver() == null
                || !trip.getVehicleQueue()
                        .getVehicle()
                        .getDriver()
                        .getDriverId()
                        .equals(driver.getDriverId())) {

            throw new DriverTripAccessException(
                    "You are not assigned to this trip"
            );
        }

        return trip;
    }

    // get the driver profile of the authenticated user
    private Driver getAuthenticatedDriver(
            Authentication authentication) {

        if (authentication == null) {
            throw new RuntimeException("Please login first");
        }

        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        return driverRepository
                .findByUserUserIdAndDeletedAtIsNull(user.getUserId())
                .orElseThrow(() ->
                        new RuntimeException("Driver profile not found"));
    }

    // exception for unauthorized trip access
    @ResponseStatus(HttpStatus.FORBIDDEN)
    private static class DriverTripAccessException
            extends RuntimeException {

        public DriverTripAccessException(String message) {
            super(message);
        }
    }
}