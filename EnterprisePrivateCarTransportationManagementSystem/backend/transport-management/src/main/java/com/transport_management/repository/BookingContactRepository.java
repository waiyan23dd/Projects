package com.transport_management.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.transport_management.entity.BookingContact;

public interface BookingContactRepository
        extends JpaRepository<BookingContact, Long> {

    Optional<BookingContact> findByContactIdAndDeletedAtIsNull(Long contactId);

    Optional<BookingContact> findByBooking_BookingIdAndDeletedAtIsNull(Long bookingId);

}