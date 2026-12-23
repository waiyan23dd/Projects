
package com.transport_management.serviceImpl;

import com.transport_management.entity.Booking;
import com.transport_management.entity.BookingContact;
import com.transport_management.entity.User;

import com.transport_management.enums.BookingFareType;
import com.transport_management.enums.BookingPaymentPolicy;
import com.transport_management.enums.BookingPaymentStatus;
import com.transport_management.enums.BookingSource;
import com.transport_management.enums.BookingStatus;
import com.transport_management.enums.NotificationType;
import com.transport_management.enums.QueueDirection;
import com.transport_management.enums.VehicleStatus;

import com.transport_management.repository.BookingRepository;
import com.transport_management.repository.UserRepository;
import com.transport_management.repository.VehicleRepository;

import com.transport_management.service.BookingService;
import com.transport_management.service.EmailService;
import com.transport_management.service.FareService;
import com.transport_management.service.NotificationService;
import com.transport_management.enums.QueueStatus;
import com.transport_management.repository.VehicleQueueRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;


@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleQueueRepository vehicleQueueRepository;
    private final EmailService emailService;
    private final FareService fareService;
    private final NotificationService notificationService;

    // Myanmar timezone
    private static final ZoneId MYANMAR_ZONE =
            ZoneId.of("Asia/Yangon");

    // Maximum advance booking period
    private static final int MAX_ADVANCE_BOOKING_DAYS = 7;

    // Same-day booking cutoff time
    private static final LocalTime SAME_DAY_BOOKING_CUTOFF =
            LocalTime.of(14, 0);

    // Maximum passengers per vehicle
    private static final int MAX_PASSENGERS_PER_VEHICLE = 4;

    // =========================================
    // CREATE BOOKING
    // =========================================

    @Override
    public Booking createBooking(Booking booking) {

        User loggedInUser = getLoggedInUser();

        String role = loggedInUser.getRole().name();

        User customer;

        // Validate required booking information,
        // travel date and passenger capacity.
        validateBooking(booking);

        // CUSTOMER creates online booking
        if ("CUSTOMER".equals(role)) {

            customer = loggedInUser;
            
            if (booking.getBookingSource() != BookingSource.ONLINE) {
                throw new RuntimeException(
                        "Customers can only create online bookings"
                );
            }

            if (booking.getPaymentPolicy()
                    != BookingPaymentPolicy.PREPAID) {

                throw new RuntimeException(
                        "Online bookings require prepaid payment"
                );
            }

        }

        // GATE creates phone booking
        else if ("GATE".equals(role)) {

            if (booking.getCustomer() == null ||
                    booking.getCustomer().getUserId() == null) {

                throw new RuntimeException(
                        "Please select a customer"
                );
            }

            customer = userRepository.findById(
                    booking.getCustomer().getUserId()
            ).filter(user -> user.getDeletedAt() == null)
                    .orElseThrow(() ->
                            new RuntimeException("Customer not found")
                    );

            if (!"CUSTOMER".equals(customer.getRole().name())) {
                throw new RuntimeException(
                        "Selected user is not a customer"
                );
            }

            if (booking.getBookingSource() != BookingSource.PHONE) {
                throw new RuntimeException(
                        "Gate staff can only create phone bookings"
                );
            }

            if (booking.getPaymentPolicy()
                    != BookingPaymentPolicy.PAY_AT_GATE) {

                throw new RuntimeException(
                        "Phone bookings require payment at gate"
                );
            }

        } else {

            throw new AccessDeniedException(
                    "You are not authorized to create bookings"
            );
        }

        // Validate fare type
        validateFareType(booking);

        // Calculate initial fare on backend
        BigDecimal initialFare = fareService.calculateFare(
                booking.getDirection(),
                booking.getTravelDate(),
                booking.getPassengerCount(),
                booking.getFareType()
        );

        booking.setTotalFare(initialFare);

        // Set customer
        booking.setCustomer(customer);

        // New booking is not assigned to a trip
        booking.setTrip(null);

        // Initial booking status
        booking.setBookingStatus(BookingStatus.PENDING);

        // Initial payment status
        booking.setPaymentStatus(BookingPaymentStatus.UNPAID);

        // Generate booking number
        booking.setBookingNumber(generateBookingNumber());

        // Set booking contact relationship
        BookingContact contact = booking.getContact();

        contact.setBooking(booking);
        booking.setContact(contact);

        // Save booking
        // No confirmation email is sent here.
        Booking savedBooking = bookingRepository.save(booking);

        // Notify customer
        notificationService.createNotification(
                customer.getUserId(),
                "Booking Submitted",
                "Your booking #" + savedBooking.getBookingNumber()
                        + " has been submitted successfully. We will arrive within 30 minutes at your travel date at 8 am",
                NotificationType.BOOKING,
                savedBooking.getBookingId()
        );

        // Notify Gate Staff only when customer creates an online booking
        if ("CUSTOMER".equals(role)) {

            List<User> gateStaff = userRepository.findAllByDeletedAtIsNull()
                    .stream()
                    .filter(user -> user.getRole() != null
                            && "GATE".equals(user.getRole().name()))
                    .toList();

            for (User gate : gateStaff) {

                notificationService.createNotification(
                        gate.getUserId(),
                        "New Online Booking",
                        "A new online booking #" + savedBooking.getBookingNumber()
                                + " has been submitted and requires processing.",
                        NotificationType.BOOKING,
                        savedBooking.getBookingId()
                );
            }
        }

        return savedBooking;
    }

    // =========================================
    // VALIDATE BOOKING
    // =========================================

    
			
	private void validateBooking(Booking booking) {
	
	    if (booking.getBookingSource() == null) {
	        throw new RuntimeException("Booking source is required");
	    }
	
	    if (booking.getPaymentPolicy() == null) {
	        throw new RuntimeException("Payment policy is required");
	    }
	
	    if (booking.getTravelDate() == null) {
	        throw new RuntimeException("Travel date is required");
	    }
	
	    // =====================================
	    // VALIDATE TRAVEL DATE
	    // =====================================
	
	    LocalDate today = LocalDate.now(MYANMAR_ZONE);
	
	    LocalDate lastAllowedTravelDate =
	            today.plusDays(MAX_ADVANCE_BOOKING_DAYS);
	
	    if (booking.getTravelDate().isBefore(today)) {
	        throw new IllegalArgumentException(
	                "Travel date cannot be in the past."
	        );
	    }
	
	    if (booking.getTravelDate().isAfter(lastAllowedTravelDate)) {
	        throw new IllegalArgumentException(
	                "Bookings are allowed only within the next 7 days."
	        );
	    }
	
	    // =====================================
	    // VALIDATE DIRECTION
	    // =====================================
	
	    if (booking.getDirection() == null) {
	        throw new RuntimeException(
	                "Booking direction is required"
	        );
	    }
	
	    // =====================================
	    // VALIDATE PASSENGER COUNT
	    // =====================================
	
	    if (booking.getPassengerCount() == null ||
	            booking.getPassengerCount() < 1 ||
	            booking.getPassengerCount() > 4) {
	
	        throw new RuntimeException(
	                "Passenger count must be between 1 and 4"
	        );
	    }
	
	    // =====================================
	    // VALIDATE FARE TYPE
	    // =====================================
	
	    if (booking.getFareType() == null) {
	        throw new RuntimeException(
	                "Booking fare type is required"
	        );
	    }
	
	    // =====================================
	    // VALIDATE CONTACT
	    // =====================================
	
	    BookingContact contact = booking.getContact();
	
	    if (contact == null) {
	        throw new RuntimeException(
	                "Booking contact information is required"
	        );
	    }
	
	    if (contact.getContactName() == null ||
	            contact.getContactName().isBlank() ||
	            contact.getContactPhone() == null ||
	            contact.getContactPhone().isBlank() ||
	            contact.getPickupAddress() == null ||
	            contact.getPickupAddress().isBlank() ||
	            contact.getDropoffAddress() == null ||
	            contact.getDropoffAddress().isBlank()) {
	
	        throw new RuntimeException(
	                "Please provide complete contact information"
	        );
	    }
	
	    // =====================================
	    // VALIDATE PASSENGER CAPACITY
	    // =====================================
	
	    validatePassengerCapacity(
	            booking.getTravelDate(),
	            booking.getDirection(),
	            booking.getFareType(),
	            booking.getPassengerCount()
	    );
	
	    // =====================================
	    // SAME-DAY BOOKING RULE
	    // =====================================
	
	    LocalTime currentMyanmarTime =
	            LocalTime.now(MYANMAR_ZONE);

	    if (booking.getTravelDate().isEqual(today)
	            && !currentMyanmarTime.isBefore(
	                    SAME_DAY_BOOKING_CUTOFF
	            )) {

	        throw new IllegalArgumentException(
	                "Same-day bookings are closed after 2:00 PM. "
	                        + "Please select another travel date."
	        );
	    }
	}



    // =========================================
    // VALIDATE PASSENGER CAPACITY
    // =========================================

//    private void validatePassengerCapacity(
//            LocalDate travelDate,
//            QueueDirection direction,
//            int additionalPassengers
//    ) {
//
//        // Count vehicles that are not deleted
//        // and are not under maintenance.
//        //
//        // AVAILABLE and IN_USE vehicles are included.
//
//        long totalVehicles =
//                vehicleRepository.countCapacityEligibleVehicles(
//                        VehicleStatus.MAINTENANCE
//                );
//
//        if (totalVehicles <= 0) {
//
//            throw new IllegalArgumentException(
//                    "No eligible vehicles are currently available for booking."
//            );
//        }
//
//        // Calculate maximum passenger capacity
//        long maximumCapacity =
//                totalVehicles * MAX_PASSENGERS_PER_VEHICLE;
//
//        // Count passengers in existing non-cancelled bookings
//        // for the same date and direction.
//        //
//        // PENDING, CONFIRMED and COMPLETED bookings count.
//        // CANCELLED bookings do not count.
//
//        Long existingPassengers =
//                bookingRepository.sumPassengersByTravelDateAndDirection(
//                        travelDate,
//                        direction,
//                        BookingStatus.CANCELLED
//                );
//
//        long currentPassengers =
//                existingPassengers == null ? 0L : existingPassengers;
//
//        // Add passengers from the new booking.
//        // For confirmation, pass 0 because the pending booking
//        // is already included in the existing passenger count.
//        long requestedTotal =
//                currentPassengers + additionalPassengers;
//
//        if (requestedTotal > maximumCapacity) {
//
//            long remainingCapacity =
//                    Math.max(0, maximumCapacity - currentPassengers);
//
//            throw new IllegalArgumentException(
//                    "Passenger capacity is full. "
//                            + "Maximum capacity: " + maximumCapacity
//                            + " passengers. "
//                            + "Already booked: " + currentPassengers
//                            + " passengers. "
//                            + "Remaining capacity: " + remainingCapacity
//                            + " passengers."
//            );
//        }
//    }
//	
	private void validatePassengerCapacity(
	        LocalDate travelDate,
	        QueueDirection direction,
	        BookingFareType fareType,
	        int additionalPassengers
	) {
	
	    String currentLocation;
	
	    if (direction == QueueDirection.MANDALAY_TO_PYIN_OO_LWIN) {
	        currentLocation = "MANDALAY";
	    } else {
	        currentLocation = "PYIN_OO_LWIN";
	    }
	
	    // Count available vehicles at departure location
	    long availableVehicles =
	            vehicleRepository.countCapacityEligibleVehicles(
	                    VehicleStatus.AVAILABLE,
	                    currentLocation
	            );

	    long inUseVehicles =
	            vehicleRepository.countCapacityEligibleVehicles(
	                    VehicleStatus.IN_USE,
	                    currentLocation
	            );

	    long totalVehicles = availableVehicles + inUseVehicles;
	
	    if (totalVehicles <= 0) {
	        throw new IllegalArgumentException(
	                "No available vehicles at the departure location."
	        );
	    }
	
	    // Calculate maximum capacity
	    long maximumCapacity =
	            totalVehicles * MAX_PASSENGERS_PER_VEHICLE;
	
	    // Count existing reserved capacity
	    Long existingCapacity =
	            bookingRepository.sumReservedCapacityByTravelDateAndDirection(
	                    travelDate,
	                    direction,
	                    BookingStatus.CANCELLED,
	                    BookingFareType.WHOLE_CAR
	            );
	
	    long currentCapacity =
	            existingCapacity == null ? 0L : existingCapacity;
	
	    // WHOLE_CAR reserves 4 seats
	    // PER_PASSENGER reserves actual passenger count
	    long requestedCapacity = 0;

	    if (additionalPassengers > 0) {

	        requestedCapacity =
	                fareType == BookingFareType.WHOLE_CAR
	                        ? MAX_PASSENGERS_PER_VEHICLE
	                        : additionalPassengers;
	    }
	
	    long requestedTotal = currentCapacity + requestedCapacity;
	
	    if (requestedTotal > maximumCapacity) {
	
	        long remainingCapacity =
	                Math.max(0, maximumCapacity - currentCapacity);
	
	        throw new IllegalArgumentException(
	                "Passenger capacity is full. "
	                        + "Maximum capacity: " + maximumCapacity
	                        + ". Already reserved: " + currentCapacity
	                        + ". Remaining capacity: " + remainingCapacity
	        );
	    }
	}
	
    // =========================================
    // VALIDATE FARE TYPE
    // =========================================

    private void validateFareType(Booking booking) {

        if (booking.getFareType() == null) {

            throw new IllegalArgumentException(
                    "Booking fare type is required."
            );
        }

        if (booking.getPassengerCount() == null
                || booking.getPassengerCount() < 1
                || booking.getPassengerCount() > 4) {

            throw new IllegalArgumentException(
                    "Passenger count must be between 1 and 4."
            );
        }

        // PER_PASSENGER is allowed for one passenger.
        // WHOLE_CAR is also allowed for 1–4 passengers.
    }

    // =========================================
    // GENERATE BOOKING NUMBER
    // =========================================

    private String generateBookingNumber() {

        String bookingNumber;

        do {

            bookingNumber = "BK-" +
                    UUID.randomUUID()
                            .toString()
                            .substring(0, 8)
                            .toUpperCase();

        } while (bookingRepository.existsByBookingNumber(
                bookingNumber
        ));

        return bookingNumber;
    }

    // =========================================
    // GET LOGGED-IN USER
    // =========================================

    private User getLoggedInUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getPrincipal())) {

            throw new AccessDeniedException(
                    "Please login first"
            );
        }

        return userRepository.findByEmailAndDeletedAtIsNull(
                authentication.getName()
        ).orElseThrow(() ->
                new RuntimeException("User not found")
        );
    }

    // =========================================
    // GET BOOKING BY NUMBER
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public Optional<Booking> getBookingByNumber(String bookingNumber) {

        Optional<Booking> result =
                bookingRepository.findByBookingNumberAndDeletedAtIsNull(
                        bookingNumber
                );

        result.ifPresent(this::validateBookingOwnership);

        return result;
    }

    // =========================================
    // GET BOOKING BY ID
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public Booking getBookingById(Long bookingId) {

        Booking booking = getBooking(bookingId);

        validateBookingOwnership(booking);

        return booking;
    }

    // =========================================
    // CHECK BOOKING OWNERSHIP
    // =========================================

    private void validateBookingOwnership(Booking booking) {

        User loggedInUser = getLoggedInUser();

        if ("CUSTOMER".equals(loggedInUser.getRole().name()) &&
                !booking.getCustomer().getUserId()
                        .equals(loggedInUser.getUserId())) {

            throw new AccessDeniedException(
                    "You are not authorized to access this booking"
            );
        }
    }

    // =========================================
    // GET BOOKINGS BY CUSTOMER
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Booking> getBookingsByCustomer(Long customerId) {

        return bookingRepository
                .findAllByCustomerUserIdAndDeletedAtIsNull(customerId);
    }

    // =========================================
    // GET BOOKINGS BY TRAVEL DATE
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Booking> getBookingsByTravelDate(LocalDate travelDate) {

        if (travelDate == null) {

            throw new RuntimeException(
                    "Travel date is required"
            );
        }

        return bookingRepository
                .findAllByTravelDateAndDeletedAtIsNull(travelDate);
    }

    // =========================================
    // GET BOOKINGS BY STATUS
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Booking> getBookingsByStatus(BookingStatus status) {

        if (status == null) {

            throw new RuntimeException(
                    "Booking status is required"
            );
        }

        return bookingRepository
                .findAllByBookingStatusAndDeletedAtIsNull(status);
    }

    // =========================================
    // GET MY BOOKINGS
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Booking> getMyBookings() {

        User loggedInUser = getLoggedInUser();

        if (!"CUSTOMER".equals(loggedInUser.getRole().name())) {

            throw new AccessDeniedException(
                    "Only customers can access their bookings"
            );
        }

        return bookingRepository
                .findAllByCustomerUserIdAndDeletedAtIsNull(
                        loggedInUser.getUserId()
                );
    }

    // =========================================
    // CONFIRM BOOKING
    // =========================================

    @Override
    public Booking confirmBooking(Long bookingId) {

        // Only GATE staff can confirm bookings
        User loggedInUser = getLoggedInUser();

        if (!"GATE".equals(loggedInUser.getRole().name())) {

            throw new AccessDeniedException(
                    "Only gate staff can confirm bookings."
            );
        }

        Booking booking = getBooking(bookingId);

        // Only pending bookings can be confirmed
        if (booking.getBookingStatus() != BookingStatus.PENDING) {

            throw new RuntimeException(
                    "Only pending bookings can be confirmed."
            );
        }

        // Payment must be verified first
        if (booking.getPaymentStatus() != BookingPaymentStatus.PAID) {

            throw new RuntimeException(
                    "Payment must be verified before confirming booking."
            );
        }

        // =====================================
        // CHECK CAPACITY AGAIN BEFORE CONFIRMING
        // =====================================

        // This pending booking is already included
        // in the passenger total.
        // Therefore, additionalPassengers = 0.

        validatePassengerCapacity(
                booking.getTravelDate(),
                booking.getDirection(),
                booking.getFareType(),
                0
        );

        // Update booking status
        booking.setBookingStatus(BookingStatus.CONFIRMED);

        Booking confirmedBooking = bookingRepository.save(booking);

        // Notify customer only for online bookings
        if (confirmedBooking.getBookingSource() == BookingSource.ONLINE
                && confirmedBooking.getCustomer() != null) {

            notificationService.createNotification(
                    confirmedBooking.getCustomer().getUserId(),
                    "Booking Confirmed",
                    "Your booking #" + confirmedBooking.getBookingNumber()
                            + " has been confirmed successfully.",
                    NotificationType.BOOKING,
                    confirmedBooking.getBookingId()
            );
        }

        // Send email only AFTER the database transaction commits
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {

                        try {

                            emailService.sendBookingConfirmationEmail(
                                    confirmedBooking
                            );

                        } catch (Exception exception) {

                            log.error(
                                    "Failed to send confirmation email for booking {}",
                                    confirmedBooking.getBookingNumber(),
                                    exception
                            );
                        }
                    }
                }
        );

        return confirmedBooking;
    }

    // =========================================
    // CANCEL BOOKING
    // =========================================

    @Override
    public Booking cancelBooking(Long bookingId) {

        User loggedInUser = getLoggedInUser();

        Booking booking = getBooking(bookingId);

        // Check customer ownership
        validateBookingOwnership(booking);

        if (booking.getBookingStatus() == BookingStatus.COMPLETED ||
                booking.getBookingStatus() == BookingStatus.CANCELLED) {

            throw new RuntimeException(
                    "This booking cannot be cancelled"
            );
        }

        booking.setBookingStatus(BookingStatus.CANCELLED);

        Booking cancelledBooking = bookingRepository.save(booking);

        // Notify customer
        notificationService.createNotification(
                cancelledBooking.getCustomer().getUserId(),
                "Booking Cancelled",
                "Your booking #" + cancelledBooking.getBookingNumber()
                        + " has been cancelled.",
                NotificationType.BOOKING,
                cancelledBooking.getBookingId()
        );

        // If customer cancels, notify Gate Staff
        if ("CUSTOMER".equals(loggedInUser.getRole().name())) {

            List<User> gateStaff = userRepository.findAllByDeletedAtIsNull()
                    .stream()
                    .filter(user -> user.getRole() != null
                            && "GATE".equals(user.getRole().name()))
                    .toList();

            for (User gate : gateStaff) {

                notificationService.createNotification(
                        gate.getUserId(),
                        "Booking Cancelled",
                        "Customer has cancelled booking #"
                                + cancelledBooking.getBookingNumber() + ".",
                        NotificationType.BOOKING,
                        cancelledBooking.getBookingId()
                );
            }
        }

        return cancelledBooking;
    }

    // =========================================
    // COMPLETE BOOKING
    // =========================================

    @Override
    public Booking completeBooking(Long bookingId) {

        Booking booking = getBooking(bookingId);

        if (booking.getBookingStatus() != BookingStatus.CONFIRMED) {

            throw new RuntimeException(
                    "Only confirmed bookings can be completed"
            );
        }

        booking.setBookingStatus(BookingStatus.COMPLETED);

        return bookingRepository.save(booking);
    }

    // =========================================
    // SEARCH BOOKINGS
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Booking> searchBookings(String keyword) {

        List<Booking> bookings =
                bookingRepository.findAllByDeletedAtIsNull();

        if (keyword == null || keyword.isBlank()) {
            return bookings;
        }

        String search = keyword.toLowerCase().trim();

        return bookings.stream()
                .filter(booking -> {

                    BookingContact contact = booking.getContact();

                    return
                            (booking.getBookingNumber() != null &&
                                    booking.getBookingNumber()
                                            .toLowerCase()
                                            .contains(search))

                            ||

                            (contact != null &&
                                    contact.getContactName() != null &&
                                    contact.getContactName()
                                            .toLowerCase()
                                            .contains(search))

                            ||

                            (contact != null &&
                                    contact.getContactPhone() != null &&
                                    contact.getContactPhone()
                                            .contains(search));
                })
                .toList();
    }

    // =========================================
    // PRIVATE GET BOOKING
    // =========================================

    private Booking getBooking(Long bookingId) {

        return bookingRepository.findById(bookingId)
                .filter(booking ->
                        booking.getDeletedAt() == null
                )
                .orElseThrow(() ->
                        new RuntimeException("Booking not found")
                );
    }

    // =========================================
    // GET AVAILABLE BOOKINGS FOR TRIP
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Booking> getAvailableBookingsForTrip(
            LocalDate travelDate,
            QueueDirection direction
    ) {

        if (travelDate == null || direction == null) {

            throw new IllegalArgumentException(
                    "Travel date and direction are required."
            );
        }

        return bookingRepository
                .findAllByTravelDateAndDirectionAndBookingStatusAndTripIsNullAndDeletedAtIsNull(
                        travelDate,
                        direction,
                        BookingStatus.CONFIRMED
                );
    }
}
