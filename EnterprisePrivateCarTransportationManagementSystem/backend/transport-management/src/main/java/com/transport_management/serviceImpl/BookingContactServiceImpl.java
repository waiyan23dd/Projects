package com.transport_management.serviceImpl;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.transport_management.entity.BookingContact;
import com.transport_management.repository.BookingContactRepository;
import com.transport_management.service.BookingContactService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class BookingContactServiceImpl implements BookingContactService {

    private final BookingContactRepository bookingContactRepository;

    @Override
    public BookingContact createBookingContact(BookingContact bookingContact) {

        if (bookingContact.getBooking() == null
                || bookingContact.getBooking().getBookingId() == null) {
            throw new IllegalArgumentException("Booking is required.");
        }

        if (bookingContactRepository
                .findByBooking_BookingIdAndDeletedAtIsNull(
                        bookingContact.getBooking().getBookingId())
                .isPresent()) {
            throw new IllegalStateException(
                    "A contact already exists for this booking.");
        }

        return bookingContactRepository.save(bookingContact);
    }

    @Override
    public BookingContact updateBookingContact(
            Long contactId, BookingContact updatedContact) {

        BookingContact existingContact = getExistingContact(contactId);

        existingContact.setContactName(updatedContact.getContactName());
        existingContact.setContactPhone(updatedContact.getContactPhone());
        existingContact.setPickupAddress(updatedContact.getPickupAddress());
        existingContact.setDropoffAddress(updatedContact.getDropoffAddress());

        return bookingContactRepository.save(existingContact);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<BookingContact> getBookingContactById(Long contactId) {
        return bookingContactRepository
                .findByContactIdAndDeletedAtIsNull(contactId);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<BookingContact> getBookingContactByBookingId(Long bookingId) {
        return bookingContactRepository
                .findByBooking_BookingIdAndDeletedAtIsNull(bookingId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingContact> getAllBookingContacts() {
        return bookingContactRepository.findAll()
                .stream()
                .filter(contact -> contact.getDeletedAt() == null)
                .toList();
    }

    @Override
    public void deleteBookingContact(Long contactId) {

        BookingContact contact = getExistingContact(contactId);

        contact.setDeletedAt(java.time.LocalDateTime.now());

        bookingContactRepository.save(contact);
    }

    private BookingContact getExistingContact(Long contactId) {
        return bookingContactRepository
                .findByContactIdAndDeletedAtIsNull(contactId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Booking contact not found with ID: " + contactId));
    }
}  