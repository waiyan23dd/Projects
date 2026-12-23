package com.transport_management.controller;

import com.transport_management.entity.Booking;
import com.transport_management.enums.BookingStatus;
import com.transport_management.enums.QueueDirection;
import com.transport_management.service.BookingService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    // Create booking
    @PostMapping("/create")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'GATE')")
    public ResponseEntity<Booking> createBooking(
            @Valid @RequestBody Booking booking) {

        Booking savedBooking =
                bookingService.createBooking(booking);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedBooking);
    }

    // Get booking by ID
    @GetMapping("/{bookingId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'GATE')")
    public ResponseEntity<Booking> getBookingById(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                bookingService.getBookingById(bookingId)
        );
    }

    // Get booking by booking number
    @GetMapping("/number/{bookingNumber}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'GATE')")
    public ResponseEntity<Booking> getBookingByNumber(
            @PathVariable String bookingNumber) {

        return bookingService.getBookingByNumber(bookingNumber)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Get logged-in customer's bookings
    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<Booking>> getMyBookings() {

        return ResponseEntity.ok(
                bookingService.getMyBookings()
        );
    }

    // Get bookings by customer ID
    @GetMapping("/customer/{customerId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Booking>> getBookingsByCustomer(
            @PathVariable Long customerId) {

        return ResponseEntity.ok(
                bookingService.getBookingsByCustomer(customerId)
        );
    }

    // Get bookings by travel date
    @GetMapping("/travel-date")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Booking>> getBookingsByTravelDate(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate travelDate) {

        return ResponseEntity.ok(
                bookingService.getBookingsByTravelDate(travelDate)
        );
    }

    // Get bookings by status
    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Booking>> getBookingsByStatus(
            @PathVariable BookingStatus status) {

        return ResponseEntity.ok(
                bookingService.getBookingsByStatus(status)
        );
    }

    // Confirm booking
    @PutMapping("/{bookingId}/confirm")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Booking> confirmBooking(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                bookingService.confirmBooking(bookingId)
        );
    }

    // Cancel booking
    @PutMapping("/{bookingId}/cancel")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'GATE')")
    public ResponseEntity<Booking> cancelBooking(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                bookingService.cancelBooking(bookingId)
        );
    }

    // Complete booking
    @PutMapping("/{bookingId}/complete")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Booking> completeBooking(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                bookingService.completeBooking(bookingId)
        );
    }

    // Search bookings
    @GetMapping("/search")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Booking>> searchBookings(
            @RequestParam String keyword) {

        return ResponseEntity.ok(
                bookingService.searchBookings(keyword)
        );
    }
    
 // Get available bookings for trip creation.
    @GetMapping("/available-for-trip")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Booking>> getAvailableBookingsForTrip(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate travelDate,

            @RequestParam
            QueueDirection direction
    ) {

        return ResponseEntity.ok(
                bookingService.getAvailableBookingsForTrip(
                        travelDate,
                        direction
                )
        );
    }
}