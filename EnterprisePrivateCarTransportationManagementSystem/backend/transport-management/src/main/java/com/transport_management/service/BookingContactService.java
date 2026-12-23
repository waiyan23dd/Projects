package com.transport_management.service;

import java.util.List;
import java.util.Optional;

import com.transport_management.entity.BookingContact;

public interface BookingContactService {

    BookingContact createBookingContact(BookingContact bookingContact);

    BookingContact updateBookingContact(Long contactId, BookingContact bookingContact);

    Optional<BookingContact> getBookingContactById(Long contactId);

    Optional<BookingContact> getBookingContactByBookingId(Long bookingId);

    List<BookingContact> getAllBookingContacts();

    void deleteBookingContact(Long contactId);
}