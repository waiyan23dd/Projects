package com.transport_management.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.transport_management.entity.BookingContact;
import com.transport_management.service.BookingContactService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/booking-contacts")
@RequiredArgsConstructor
public class BookingContactController {

    private final BookingContactService bookingContactService;

    // create booking contact
    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'GATE')")
    public ResponseEntity<?> createBookingContact(
            @RequestBody BookingContact bookingContact) {

        return ResponseEntity.ok(
                bookingContactService.createBookingContact(bookingContact));
    }

    // update booking contact
    @PutMapping("/{contactId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'GATE')")
    public ResponseEntity<?> updateBookingContact(
            @PathVariable Long contactId,
            @RequestBody BookingContact bookingContact) {

        return ResponseEntity.ok(
                bookingContactService.updateBookingContact(contactId, bookingContact));
    }

    // get all booking contacts
    @GetMapping
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getAllBookingContacts() {

        return ResponseEntity.ok(
                bookingContactService.getAllBookingContacts());
    }

    // get booking contact by id
    @GetMapping("/{contactId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getBookingContactById(
            @PathVariable Long contactId) {

        return bookingContactService.getBookingContactById(contactId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // get booking contact by booking id
    @GetMapping("/booking/{bookingId}")
    @PreAuthorize("hasAnyRole('GATE', 'DRIVER')")
    public ResponseEntity<?> getBookingContactByBookingId(
            @PathVariable Long bookingId) {

        return bookingContactService.getBookingContactByBookingId(bookingId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // delete booking contact
    @DeleteMapping("/{contactId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> deleteBookingContact(
            @PathVariable Long contactId) {

        bookingContactService.deleteBookingContact(contactId);

        return ResponseEntity.noContent().build();
    }
}