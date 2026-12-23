
package com.transport_management.serviceImpl;

import com.transport_management.dto.DriverBookingResponse;
import com.transport_management.dto.DriverTripResponse;

import com.transport_management.entity.Booking;
import com.transport_management.entity.BookingContact;
import com.transport_management.entity.Trip;
import com.transport_management.entity.Vehicle;
import com.transport_management.entity.VehicleQueue;

import com.transport_management.enums.BookingFareType;
import com.transport_management.enums.BookingPaymentStatus;
import com.transport_management.enums.BookingStatus;
import com.transport_management.enums.BookingSource;
import com.transport_management.enums.NotificationType;
import com.transport_management.enums.PaymentStatus;
import com.transport_management.enums.QueueStatus;
import com.transport_management.enums.QueueDirection;
import com.transport_management.enums.TripStatus;
import com.transport_management.enums.VehicleStatus;

import com.transport_management.repository.BookingRepository;
import com.transport_management.repository.PaymentRepository;
import com.transport_management.repository.TripRepository;
import com.transport_management.repository.VehicleQueueRepository;
import com.transport_management.repository.VehicleRepository;
import com.transport_management.service.TripService;
import com.transport_management.service.FareService;
import com.transport_management.service.NotificationService;
import com.transport_management.service.EmailService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class TripServiceImpl implements TripService {

    // ==========================================
    // DEPENDENCY INJECTIONS
    // ==========================================

    private final TripRepository tripRepository;
    private final BookingRepository bookingRepository;
    private final VehicleQueueRepository vehicleQueueRepository;
    private final FareService fareService;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;
    private final VehicleRepository vehicleRepository;
    private final EmailService emailService;

    // ==========================================
    // CREATE TRIP
    // ==========================================

    @Override
    public Trip createTrip(Trip trip) {

        if (trip == null) {
            throw new IllegalArgumentException(
                    "Trip information is required."
            );
        }

        if (trip.getScheduledDepartureTime() == null) {
            throw new IllegalArgumentException(
                    "Scheduled departure time is required."
            );
        }

        if (trip.getVehicleQueue() == null
                || trip.getVehicleQueue().getQueueId() == null) {

            throw new IllegalArgumentException(
                    "Vehicle queue is required."
            );
        }

        if (trip.getBookings() == null || trip.getBookings().isEmpty()) {
            throw new IllegalArgumentException(
                    "At least one booking is required."
            );
        }

        List<Booking> requestedBookings =
                new ArrayList<>(trip.getBookings());

        VehicleQueue vehicleQueue = vehicleQueueRepository
                .findById(trip.getVehicleQueue().getQueueId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Vehicle queue not found."
                        )
                );

        if (vehicleQueue.getDeletedAt() != null) {
            throw new IllegalArgumentException(
                    "Vehicle queue is unavailable."
            );
        }

        if (vehicleQueue.getTrip() != null) {
            throw new IllegalStateException(
                    "This vehicle queue already has a trip."
            );
        }

        if (vehicleQueue.getQueueStatus() != QueueStatus.CALLED) {
            throw new IllegalStateException(
                    "Vehicle must be called before creating a trip."
            );
        }

        if (!trip.getScheduledDepartureTime()
                .toLocalDate()
                .equals(vehicleQueue.getQueueDate())) {

            throw new IllegalArgumentException(
                    "Scheduled departure date must match vehicle queue date."
            );
        }

        Vehicle vehicle = vehicleQueue.getVehicle();

        if (vehicle == null) {
            throw new IllegalStateException(
                    "Vehicle information is missing from the queue."
            );
        }

        if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw new IllegalStateException(
                    "Vehicle is not available."
            );
        }

        trip.setVehicleQueue(vehicleQueue);
        trip.setTripStatus(TripStatus.PENDING);
        trip.setBookings(new ArrayList<>());

        Trip savedTrip = tripRepository.save(trip);

        List<Booking> bookings = validateAndAttachBookings(
                requestedBookings,
                savedTrip,
                vehicleQueue
        );

        validatePassengerCount(
                calculatePassengerCount(bookings),
                vehicle
        );

        applyFinalFareRules(bookings);

        savedTrip.setBookings(bookings);

        bookingRepository.saveAll(bookings);

        savedTrip = tripRepository.save(savedTrip);

        notifyOnlineCustomers(
                savedTrip,
                "Trip Assigned",
                "Your booking has been assigned to a vehicle trip."
        );

        scheduleTripAssignmentEmails(savedTrip);

        return savedTrip;
    }

    // ==========================================
    // UPDATE TRIP
    // ==========================================

    @Override
    public Trip updateTrip(Long tripId, Trip trip) {

        if (trip == null) {
            throw new IllegalArgumentException(
                    "Trip information is required."
            );
        }

        Trip existing = getExistingTrip(tripId);

        if (existing.getTripStatus() != TripStatus.PENDING) {
            throw new IllegalStateException(
                    "Only pending trips can be updated."
            );
        }

        if (trip.getBookings() != null) {

            if (trip.getBookings().isEmpty()) {
                throw new IllegalArgumentException(
                        "At least one booking is required."
                );
            }

            List<Booking> oldBookings =
                    new ArrayList<>(existing.getBookings());

            List<Booking> updatedBookings = validateAndAttachBookings(
                    trip.getBookings(),
                    existing,
                    existing.getVehicleQueue()
            );

            validatePassengerCount(
                    calculatePassengerCount(updatedBookings),
                    existing.getVehicleQueue().getVehicle()
            );

            Set<Long> updatedBookingIds = new HashSet<>();

            for (Booking booking : updatedBookings) {
                updatedBookingIds.add(booking.getBookingId());
            }

            for (Booking oldBooking : oldBookings) {

                if (!updatedBookingIds.contains(
                        oldBooking.getBookingId())) {

                    oldBooking.setTrip(null);

                    restoreInitialFare(oldBooking);

                    bookingRepository.save(oldBooking);
                }
            }

            applyFinalFareRules(updatedBookings);

            existing.setBookings(updatedBookings);
        }

        if (trip.getScheduledDepartureTime() != null) {

            if (!trip.getScheduledDepartureTime()
                    .toLocalDate()
                    .equals(existing.getVehicleQueue().getQueueDate())) {

                throw new IllegalArgumentException(
                        "Scheduled departure date must match vehicle queue date."
                );
            }

            existing.setScheduledDepartureTime(
                    trip.getScheduledDepartureTime()
            );
        }

        if (trip.getNotes() != null) {
            existing.setNotes(trip.getNotes());
        }

        return tripRepository.save(existing);
    }

    // ==========================================
    // GET TRIP BY ID
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public Optional<Trip> getTripById(Long tripId) {

        Optional<Trip> result =
                tripRepository.findTripWithBookingsById(tripId);

        result.ifPresent(trip -> {

            System.out.println("===== GET TRIP BY ID DEBUG =====");

            System.out.println("Trip ID: " + trip.getTripId());

            VehicleQueue queue = trip.getVehicleQueue();

            if (queue != null && queue.getVehicle() != null) {

                Vehicle vehicle = queue.getVehicle();

                System.out.println(
                        "Vehicle: " + vehicle.getVehicleNumber()
                );

                if (vehicle.getDriver() != null
                        && vehicle.getDriver().getUser() != null) {

                    System.out.println(
                            "Driver: "
                                    + vehicle.getDriver()
                                            .getUser()
                                            .getFullName()
                    );

                } else {
                    System.out.println("Driver: NULL");
                }
            }

            System.out.println("===============================");
        });

        return result;
    }

    // ==========================================
    // GET TRIP BY BOOKING ID
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public Optional<Trip> getTripByBookingId(Long bookingId) {

        return tripRepository
                .findByBookings_BookingIdAndDeletedAtIsNull(bookingId);
    }

    // ==========================================
    // GET ALL TRIPS
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public List<Trip> getAllTrips() {

        List<Trip> trips = tripRepository.findAllTripsWithBookings();

        for (Trip trip : trips) {

            System.out.println("========== TRIP DEBUG ==========");
            System.out.println("Trip ID: " + trip.getTripId());
            System.out.println("Bookings found: " + trip.getBookings().size());

            int totalPassengers = trip.getBookings()
                    .stream()
                    .mapToInt(booking -> booking.getPassengerCount() == null
                            ? 0
                            : booking.getPassengerCount())
                    .sum();

            System.out.println("Calculated passengers: " + totalPassengers);

            trip.setTotalPassengers(totalPassengers);

            System.out.println("Final totalPassengers: " + trip.getTotalPassengers());
            System.out.println("================================");
        }

        return trips;
    }

    // ==========================================
    // GET TRIPS BY DRIVER
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public List<DriverTripResponse> getTripsByDriver(Long driverId) {

        List<Trip> trips = tripRepository.findTripsByDriverId(driverId);

        return trips.stream()
                .map(this::convertToDriverTripResponse)
                .toList();
    }

    // ==========================================
    // CONVERT TRIP TO DRIVER RESPONSE
    // ==========================================

    private DriverTripResponse convertToDriverTripResponse(Trip trip) {

        VehicleQueue queue = trip.getVehicleQueue();

        List<DriverBookingResponse> bookings = trip.getBookings()
                .stream()
                .map(this::convertToDriverBookingResponse)
                .toList();

        int totalPassengers = calculatePassengerCount(
                trip.getBookings()
        );

        return new DriverTripResponse(
                trip.getTripId(),

                queue != null
                        ? queue.getQueueDate()
                        : null,

                trip.getScheduledDepartureTime() != null
                        ? trip.getScheduledDepartureTime().toLocalTime()
                        : null,

                queue != null && queue.getQueueDirection() != null
                        ? queue.getQueueDirection().name()
                        : null,

                totalPassengers,

                trip.getTripStatus() != null
                        ? trip.getTripStatus().name()
                        : null,

                bookings
        );
    }

    // ==========================================
    // CONVERT BOOKING TO DRIVER RESPONSE
    // ==========================================

    private DriverBookingResponse convertToDriverBookingResponse(
            Booking booking
    ) {

        BookingContact contact = booking.getContact();

        String customerName = booking.getCustomer() != null
                ? booking.getCustomer().getFullName()
                : null;

        return new DriverBookingResponse(
                booking.getBookingId(),
                booking.getBookingNumber(),
                customerName,

                contact != null
                        ? contact.getContactName()
                        : null,

                contact != null
                        ? contact.getContactPhone()
                        : null,

                contact != null
                        ? contact.getPickupAddress()
                        : null,

                contact != null
                        ? contact.getDropoffAddress()
                        : null,

                booking.getPassengerCount(),

                booking.getBookingStatus() != null
                        ? booking.getBookingStatus().name()
                        : null,

                booking.getSpecialRequest()
        );
    }

    // ==========================================
    // GET TRIPS BY VEHICLE
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public List<Trip> getTripsByVehicle(Long vehicleId) {

        return tripRepository
                .findAllByVehicleQueue_Vehicle_VehicleIdAndDeletedAtIsNull(
                        vehicleId
                );
    }

    // ==========================================
    // GET TRIPS BY DATE
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public List<Trip> getTripsByDate(LocalDate tripDate) {

        if (tripDate == null) {
            throw new IllegalArgumentException(
                    "Trip date is required."
            );
        }

        LocalDateTime start = tripDate.atStartOfDay();
        LocalDateTime end = tripDate.plusDays(1).atStartOfDay();

        return tripRepository
                .findAllByScheduledDepartureTimeBetweenAndDeletedAtIsNull(
                        start,
                        end.minusNanos(1)
                );
    }

    // ==========================================
    // GET TRIPS BY STATUS
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public List<Trip> getTripsByStatus(TripStatus status) {

        if (status == null) {
            throw new IllegalArgumentException(
                    "Trip status is required."
            );
        }

        return tripRepository
                .findAllByTripStatusAndDeletedAtIsNull(status);
    }

    // ==========================================
    // START TRIP
    // ==========================================

    @Override
    public Trip startTrip(Long tripId) {

        Trip trip = getExistingTrip(tripId);

        if (trip.getTripStatus() != TripStatus.PENDING) {
            throw new IllegalStateException(
                    "Only pending trips can be started."
            );
        }

        VehicleQueue queue = trip.getVehicleQueue();

        if (queue == null || queue.getVehicle() == null) {
            throw new IllegalStateException(
                    "A vehicle must be assigned through the vehicle queue."
            );
        }

        if (queue.getQueueStatus() != QueueStatus.CALLED) {
            throw new IllegalStateException(
                    "The vehicle must be called before starting the trip."
            );
        }

        Vehicle vehicle = queue.getVehicle();

        if (vehicle.getDriver() == null) {
            throw new IllegalStateException(
                    "A driver must be assigned to this vehicle before starting."
            );
        }

        if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw new IllegalStateException(
                    "Vehicle is not available."
            );
        }

        String expectedDepartureLocation = getDepartureLocation(
                queue.getQueueDirection()
        );

        if (vehicle.getCurrentLocation() == null
                || !vehicle.getCurrentLocation()
                        .equalsIgnoreCase(expectedDepartureLocation)) {
            throw new IllegalStateException(
                    "Vehicle location does not match the trip direction. Expected: "
                            + expectedDepartureLocation + "."
            );
        }

        if (trip.getBookings() == null
                || trip.getBookings().isEmpty()) {

            throw new IllegalStateException(
                    "At least one booking is required to start a trip."
            );
        }

        validatePassengerCount(
                calculatePassengerCount(trip.getBookings()),
                vehicle
        );

        validateBookingsReadyForTrip(trip.getBookings());

        LocalDateTime departureTime = LocalDateTime.now();

        trip.setActualDepartureTime(departureTime);
        trip.setTripStatus(TripStatus.IN_PROGRESS);

        queue.setDepartureTime(departureTime.toLocalTime());
        queue.setQueueStatus(QueueStatus.DEPARTED);

        vehicle.setStatus(VehicleStatus.IN_USE);

        Trip savedTrip = tripRepository.save(trip);

        notifyOnlineCustomers(
                savedTrip,
                "Trip Started",
                "Your trip has started. Have a safe journey!"
        );

        return savedTrip;
    }

    // ==========================================
    // COMPLETE TRIP
    // ==========================================

    @Override
    public Trip completeTrip(Long tripId) {

        Trip trip = getExistingTrip(tripId);

        if (trip.getTripStatus() == TripStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Trip is already completed."
            );
        }

        if (trip.getTripStatus() == TripStatus.CANCELLED) {
            throw new IllegalStateException(
                    "Cancelled trips cannot be completed."
            );
        }

        if (trip.getTripStatus() != TripStatus.IN_PROGRESS
                && trip.getTripStatus() != TripStatus.PENDING) {

            throw new IllegalStateException(
                    "Only pending or in-progress trips can be completed."
            );
        }

        VehicleQueue queue = trip.getVehicleQueue();

        if (queue == null || queue.getVehicle() == null) {
            throw new IllegalStateException(
                    "Vehicle queue or vehicle information is missing."
            );
        }

        if (trip.getBookings() == null
                || trip.getBookings().isEmpty()) {

            throw new IllegalStateException(
                    "At least one booking is required to complete the trip."
            );
        }

        Vehicle vehicle = queue.getVehicle();

        validateBookingsReadyForTrip(trip.getBookings());

        LocalDateTime arrivalTime = LocalDateTime.now();

        if (trip.getTripStatus() == TripStatus.PENDING) {

            if (queue.getQueueStatus() != QueueStatus.CALLED) {
                throw new IllegalStateException(
                        "Only a called vehicle can complete a trip without a recorded start."
                );
            }

            trip.setStartMissed(true);
            trip.setStartReportedAt(arrivalTime);

            trip.setStartNote(
                    "Driver forgot to start trip and reported at destination."
            );

            trip.setActualDepartureTime(null);

        } else {

            if (queue.getQueueStatus() != QueueStatus.DEPARTED) {
                throw new IllegalStateException(
                        "Queue must be departed before completing an in-progress trip."
                );
            }
        }

        trip.setActualArrivalTime(arrivalTime);
        trip.setTripStatus(TripStatus.COMPLETED);

        for (Booking booking : trip.getBookings()) {

            if (booking.getBookingStatus() == BookingStatus.CONFIRMED) {
                booking.setBookingStatus(BookingStatus.COMPLETED);
            }
        }

        // Update the vehicle location only after confirmed trip completion.
        vehicle.setCurrentLocation(getArrivalLocation(queue.getQueueDirection()));
        vehicle.setStatus(VehicleStatus.AVAILABLE);
        vehicleRepository.save(vehicle);

        Trip savedTrip = tripRepository.save(trip);

        notifyOnlineCustomers(
                savedTrip,
                "Trip Completed",
                "Your trip has been completed successfully. Thank you for travelling with us!"
        );

        return savedTrip;
    }

    private String getDepartureLocation(QueueDirection direction) {
        if (direction == QueueDirection.MANDALAY_TO_PYIN_OO_LWIN) {
            return "MANDALAY";
        }

        if (direction == QueueDirection.PYIN_OO_LWIN_TO_MANDALAY) {
            return "PYIN_OO_LWIN";
        }

        throw new IllegalArgumentException("Invalid queue direction.");
    }

    private String getArrivalLocation(QueueDirection direction) {
        if (direction == QueueDirection.MANDALAY_TO_PYIN_OO_LWIN) {
            return "PYIN_OO_LWIN";
        }

        if (direction == QueueDirection.PYIN_OO_LWIN_TO_MANDALAY) {
            return "MANDALAY";
        }

        throw new IllegalArgumentException("Invalid queue direction.");
    }

    // ==========================================
    // CANCEL TRIP
    // ==========================================

    @Override
    public Trip cancelTrip(Long tripId) {

        Trip trip = getExistingTrip(tripId);

        if (trip.getTripStatus() == TripStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Completed trips cannot be cancelled."
            );
        }

        if (trip.getTripStatus() == TripStatus.CANCELLED) {
            throw new IllegalStateException(
                    "Trip is already cancelled."
            );
        }

        if (trip.getTripStatus() == TripStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "A trip in progress cannot be cancelled."
            );
        }

        VehicleQueue queue = trip.getVehicleQueue();

        if (queue != null) {

            if (queue.getQueueStatus() == QueueStatus.DEPARTED) {
                throw new IllegalStateException(
                        "A departed vehicle queue cannot be cancelled."
                );
            }

            queue.setQueueStatus(QueueStatus.CANCELLED);
        }

        List<Booking> bookings = new ArrayList<>(trip.getBookings());

        for (Booking booking : bookings) {

            booking.setTrip(null);

            restoreInitialFare(booking);

            bookingRepository.save(booking);
        }

        trip.setBookings(new ArrayList<>());
        trip.setTripStatus(TripStatus.CANCELLED);

        return tripRepository.save(trip);
    }

    // ==========================================
    // DELETE TRIP
    // ==========================================

    @Override
    public void deleteTrip(Long tripId) {

        Trip trip = getExistingTrip(tripId);

        if (trip.getTripStatus() == TripStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "Cannot delete a trip that is in progress."
            );
        }

        if (trip.getTripStatus() == TripStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Completed trips cannot be deleted."
            );
        }

        VehicleQueue queue = trip.getVehicleQueue();

        if (queue != null) {

            if (queue.getQueueStatus() == QueueStatus.DEPARTED) {
                throw new IllegalStateException(
                        "Cannot delete a trip with a departed queue."
                );
            }

            queue.setQueueStatus(QueueStatus.CANCELLED);
        }

        List<Booking> bookings = new ArrayList<>(trip.getBookings());

        for (Booking booking : bookings) {

            booking.setTrip(null);

            restoreInitialFare(booking);

            bookingRepository.save(booking);
        }

        trip.setBookings(new ArrayList<>());
        trip.setTripStatus(TripStatus.CANCELLED);
        trip.setDeletedAt(LocalDateTime.now());

        tripRepository.save(trip);
    }

    // ==========================================
    // APPLY FINAL FARE RULES
    // ==========================================

    private void applyFinalFareRules(List<Booking> bookings) {

        if (bookings == null || bookings.isEmpty()) {
            throw new IllegalArgumentException(
                    "At least one booking is required."
            );
        }

        boolean containsWholeCarBooking = bookings.stream()
                .anyMatch(booking ->
                        booking.getFareType() == BookingFareType.WHOLE_CAR
                );

        if (containsWholeCarBooking && bookings.size() > 1) {
            throw new IllegalArgumentException(
                    "A whole-car booking must use a separate vehicle and cannot be grouped."
            );
        }

        if (containsWholeCarBooking) {

            Booking booking = bookings.get(0);

            BigDecimal finalFare = fareService.calculateFare(
                    booking.getDirection(),
                    booking.getTravelDate(),
                    booking.getPassengerCount(),
                    BookingFareType.WHOLE_CAR
            );

            updateBookingFare(booking, finalFare);

            return;
        }

        if (bookings.size() == 1
                && bookings.get(0).getPassengerCount() == 1) {

            Booking booking = bookings.get(0);

            BigDecimal finalFare = fareService.calculateFare(
                    booking.getDirection(),
                    booking.getTravelDate(),
                    booking.getPassengerCount(),
                    BookingFareType.WHOLE_CAR
            );

            updateBookingFare(booking, finalFare);

            return;
        }

        for (Booking booking : bookings) {

            if (booking.getFareType() != BookingFareType.PER_PASSENGER) {
                throw new IllegalArgumentException(
                        "Only per-passenger bookings can be grouped together."
                );
            }

            BigDecimal finalFare = fareService.calculateFare(
                    booking.getDirection(),
                    booking.getTravelDate(),
                    booking.getPassengerCount(),
                    BookingFareType.PER_PASSENGER
            );

            updateBookingFare(booking, finalFare);
        }
    }

    // ==========================================
    // RESTORE INITIAL BOOKING FARE
    // ==========================================

    private void restoreInitialFare(Booking booking) {

        BigDecimal initialFare = fareService.calculateFare(
                booking.getDirection(),
                booking.getTravelDate(),
                booking.getPassengerCount(),
                booking.getFareType()
        );

        updateBookingFare(booking, initialFare);
    }

    // ==========================================
    // UPDATE BOOKING FARE
    // ==========================================

    private void updateBookingFare(
            Booking booking,
            BigDecimal newFare
    ) {

        if (newFare == null || newFare.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Invalid booking fare."
            );
        }

        BigDecimal oldFare = booking.getTotalFare();

        List<com.transport_management.entity.Payment> payments =
                paymentRepository
                        .findAllByBookingBookingIdAndDeletedAtIsNull(
                                booking.getBookingId()
                        );

        if (oldFare != null && oldFare.compareTo(newFare) != 0) {

            payments.stream()
                    .filter(payment ->
                            payment.getPaymentStatus() == PaymentStatus.PENDING
                    )
                    .forEach(payment ->
                            payment.setPaymentStatus(PaymentStatus.FAILED)
                    );
        }

        BigDecimal paidAmount = payments.stream()
                .filter(payment ->
                        payment.getPaymentStatus() == PaymentStatus.COMPLETED
                )
                .map(payment -> payment.getAmount())
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (paidAmount.compareTo(newFare) > 0) {
            throw new IllegalStateException(
                    "The new fare is lower than the amount already paid for booking "
                            + booking.getBookingNumber()
                            + ". Process a refund before changing this trip grouping."
            );
        }

        booking.setTotalFare(newFare);

        if (paidAmount.compareTo(newFare) == 0) {

            booking.setPaymentStatus(BookingPaymentStatus.PAID);

        } else {

            booking.setPaymentStatus(BookingPaymentStatus.UNPAID);

            if (booking.getBookingStatus() == BookingStatus.CONFIRMED) {
                booking.setBookingStatus(BookingStatus.PENDING);
            }
        }

        bookingRepository.save(booking);
    }

    // ==========================================
    // VALIDATE AND ATTACH BOOKINGS
    // ==========================================

    private List<Booking> validateAndAttachBookings(
            List<Booking> requestedBookings,
            Trip trip,
            VehicleQueue vehicleQueue
    ) {

        List<Booking> bookings = new ArrayList<>();
        Set<Long> bookingIds = new HashSet<>();

        for (Booking requestedBooking : requestedBookings) {

            if (requestedBooking == null
                    || requestedBooking.getBookingId() == null) {

                throw new IllegalArgumentException(
                        "Booking ID is required."
                );
            }

            Long bookingId = requestedBooking.getBookingId();

            if (!bookingIds.add(bookingId)) {
                throw new IllegalArgumentException(
                        "Duplicate booking ID: " + bookingId
                );
            }

            Booking booking = bookingRepository.findById(bookingId)
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "Booking not found: " + bookingId
                            )
                    );

            if (booking.getDeletedAt() != null) {
                throw new IllegalArgumentException(
                        "Cannot use a deleted booking."
                );
            }

            if (booking.getBookingStatus() != BookingStatus.CONFIRMED) {

                throw new IllegalArgumentException(
                        "Only confirmed bookings can be assigned to a trip."
                );
            }

            if (booking.getTrip() != null
                    && !booking.getTrip().getTripId().equals(
                            trip.getTripId())) {

                throw new IllegalArgumentException(
                        "Booking " + bookingId
                                + " already belongs to another trip."
                );
            }

            if (booking.getDirection() != vehicleQueue.getQueueDirection()) {
                throw new IllegalArgumentException(
                        "Booking direction does not match vehicle queue direction."
                );
            }

            if (booking.getTravelDate() == null
                    || !booking.getTravelDate().equals(
                            vehicleQueue.getQueueDate())) {

                throw new IllegalArgumentException(
                        "Booking travel date does not match vehicle queue date."
                );
            }

            booking.setTrip(trip);

            bookings.add(booking);
        }

        return bookings;
    }

    // ==========================================
    // CALCULATE PASSENGER COUNT
    // ==========================================

    private int calculatePassengerCount(List<Booking> bookings) {

        if (bookings == null || bookings.isEmpty()) {
            return 0;
        }

        return bookings.stream()
                .mapToInt(booking -> {

                    if (booking.getPassengerCount() == null) {
                        throw new IllegalArgumentException(
                                "Booking passenger count is required."
                        );
                    }

                    return booking.getPassengerCount();
                })
                .sum();
    }

    // ==========================================
    // VALIDATE PASSENGER COUNT
    // ==========================================

    private void validatePassengerCount(
            Integer passengerCount,
            Vehicle vehicle
    ) {

        if (passengerCount == null
                || passengerCount < 1
                || passengerCount > 4) {

            throw new IllegalArgumentException(
                    "Total passengers must be between 1 and 4."
            );
        }

        if (vehicle == null
                || vehicle.getSeatCapacity() == null
                || passengerCount > vehicle.getSeatCapacity()) {

            throw new IllegalArgumentException(
                    "Passenger count exceeds vehicle seat capacity."
            );
        }
    }

    // ==========================================
    // VALIDATE BOOKINGS BEFORE START/COMPLETION
    // ==========================================

    private void validateBookingsReadyForTrip(List<Booking> bookings) {

        if (bookings == null || bookings.isEmpty()) {
            throw new IllegalStateException(
                    "At least one booking is required."
            );
        }

        for (Booking booking : bookings) {

            if (booking.getBookingStatus() != BookingStatus.CONFIRMED) {
                throw new IllegalStateException(
                        "Every booking must be confirmed before the trip starts or completes."
                );
            }

            if (booking.getPaymentStatus() != BookingPaymentStatus.PAID) {
                throw new IllegalStateException(
                        "Every booking must be fully paid before the trip starts or completes."
                );
            }
        }
    }

    // ==========================================
    // GET EXISTING TRIP
    // ==========================================

    private Trip getExistingTrip(Long tripId) {

        if (tripId == null) {
            throw new IllegalArgumentException(
                    "Trip ID is required."
            );
        }

        return tripRepository
                .findTripWithBookingsById(tripId)
                .filter(trip -> trip.getDeletedAt() == null)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Trip not found with ID: " + tripId
                        )
                );
    }

    // ==========================================
    // NOTIFY ONLINE CUSTOMERS
    // ==========================================

    private void notifyOnlineCustomers(
            Trip trip,
            String title,
            String message
    ) {

        Set<Long> notifiedCustomerIds = new HashSet<>();

        for (Booking booking : trip.getBookings()) {

            if (booking.getBookingSource() != BookingSource.ONLINE
                    || booking.getCustomer() == null) {
                continue;
            }

            Long customerId = booking.getCustomer().getUserId();

            if (customerId == null || !notifiedCustomerIds.add(customerId)) {
                continue;
            }

            notificationService.createNotification(
                    customerId,
                    title,
                    message,
                    NotificationType.TRIP,
                    trip.getTripId()
            );
        }
    }

    private void scheduleTripAssignmentEmails(Trip trip) {

        if (trip == null || trip.getBookings() == null || trip.getBookings().isEmpty()) {
            return;
        }

        VehicleQueue queue = trip.getVehicleQueue();
        Vehicle vehicle = queue == null ? null : queue.getVehicle();
        var driver = vehicle == null ? null : vehicle.getDriver();
        var driverUser = driver == null ? null : driver.getUser();

        String driverName = driverUser == null ? null : driverUser.getFullName();
        String driverPhone = driverUser == null ? null : driverUser.getPhone();
        String vehicleNumber = vehicle == null ? null : vehicle.getVehicleNumber();
        String vehicleModel = vehicle == null ? null : vehicle.getVehicleModel();
        String vehicleColor = vehicle == null ? null : vehicle.getColor();
        String departureTime = trip.getScheduledDepartureTime() == null
                ? null
                : trip.getScheduledDepartureTime().toString();

        List<TripAssignmentEmailData> emailData = new ArrayList<>();

        for (Booking booking : trip.getBookings()) {
            if (booking == null || booking.getCustomer() == null) {
                continue;
            }

            String customerEmail = booking.getCustomer().getEmail();
            if (customerEmail == null || customerEmail.isBlank()) {
                continue;
            }

            BookingContact contact = booking.getContact();
            String customerName = contact != null && contact.getContactName() != null
                    ? contact.getContactName()
                    : booking.getCustomer().getFullName();

            emailData.add(new TripAssignmentEmailData(
                    customerEmail,
                    customerName,
                    booking.getBookingNumber(),
                    booking.getDirection() == null ? null : booking.getDirection().name(),
                    booking.getTravelDate() == null ? null : booking.getTravelDate().toString(),
                    booking.getPassengerCount(),
                    departureTime,
                    driverName,
                    driverPhone,
                    vehicleNumber,
                    vehicleModel,
                    vehicleColor
            ));
        }

        if (emailData.isEmpty()) {
            return;
        }

        Runnable sendEmails = () -> {
            for (TripAssignmentEmailData data : emailData) {
                try {
                    emailService.sendTripAssignmentEmail(
                            data.customerEmail(),
                            data.customerName(),
                            data.bookingNumber(),
                            data.direction(),
                            data.travelDate(),
                            data.passengerCount(),
                            data.scheduledDepartureTime(),
                            data.driverName(),
                            data.driverPhone(),
                            data.vehicleNumber(),
                            data.vehicleModel(),
                            data.vehicleColor()
                    );
                } catch (Exception exception) {
                    log.error(
                            "Failed to send trip assignment email for booking {}",
                            data.bookingNumber(),
                            exception
                    );
                }
            }
        };

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            sendEmails.run();
                        }
                    }
            );
        } else {
            sendEmails.run();
        }
    }

    // ==========================================
    // REASSIGN TRIPS AFTER VEHICLE BREAKDOWN
    // ==========================================



	@Override
	public Trip reassignAfterBreakdown(Long brokenTripId) {
	
	    // Only the interrupted trip's bookings are reassigned.
	    Trip brokenTrip = getExistingTrip(brokenTripId);
	
	    if (brokenTrip.getTripStatus() != TripStatus.PENDING
	            && brokenTrip.getTripStatus() != TripStatus.IN_PROGRESS) {
	        throw new IllegalStateException(
	                "Only pending or in-progress trips can be reassigned after a breakdown."
	        );
	    }
	
	    VehicleQueue brokenQueue = brokenTrip.getVehicleQueue();
	    if (brokenQueue == null || brokenQueue.getVehicle() == null) {
	        throw new IllegalStateException("Broken trip vehicle information is missing.");
	    }
	
	    boolean breakdownBeforeDeparture = brokenTrip.getTripStatus() == TripStatus.PENDING;
	
	    if (breakdownBeforeDeparture && brokenQueue.getQueueStatus() != QueueStatus.CALLED) {
	        throw new IllegalStateException("A pending trip must have a CALLED queue.");
	    }
	    if (!breakdownBeforeDeparture && brokenQueue.getQueueStatus() != QueueStatus.DEPARTED) {
	        throw new IllegalStateException("An in-progress trip must have a DEPARTED queue.");
	    }
	
	    List<Booking> brokenBookings = brokenTrip.getBookings() == null
	            ? new ArrayList<>()
	            : new ArrayList<>(brokenTrip.getBookings());
	
	    if (brokenBookings.isEmpty()) {
	        throw new IllegalStateException("The broken trip has no bookings to reassign.");
	    }
	
	    LocalDate travelDate = brokenQueue.getQueueDate();
	    var direction = brokenQueue.getQueueDirection();
	    Integer brokenQueueNumber = brokenQueue.getQueueNumber();
	
	    if (travelDate == null || direction == null || brokenQueueNumber == null) {
	        throw new IllegalStateException("Broken trip queue information is incomplete.");
	    }
	
	    // Validate the entire booking group before searching for a replacement.
	    for (Booking booking : brokenBookings) {
	        if (booking.getDeletedAt() != null
	                || booking.getBookingStatus() != BookingStatus.CONFIRMED
	                || !travelDate.equals(booking.getTravelDate())
	                || booking.getDirection() != direction) {
	            throw new IllegalStateException(
	                    "Broken trip contains a booking that cannot be reassigned. Booking ID: "
	                            + booking.getBookingId()
	            );
	        }
	    }
	
	    int passengerCount = calculatePassengerCount(brokenBookings);
	
	    List<VehicleQueue> subsequentQueues =
	            vehicleQueueRepository
	                    .findAllByQueueDateAndQueueDirectionAndQueueNumberGreaterThanAndDeletedAtIsNullOrderByQueueNumberAsc(
	                            travelDate,
	                            direction,
	                            brokenQueueNumber
	                    );
	
	    VehicleQueue destinationQueue = null;
	    Vehicle destinationVehicle = null;
	
	    for (VehicleQueue queue : subsequentQueues) {
	
	    System.out.println("\n========== REASSIGN DEBUG ==========");
	    System.out.println("Queue ID: " + queue.getQueueId());
	    System.out.println("Queue Number: " + queue.getQueueNumber());
	    System.out.println("Queue Status: " + queue.getQueueStatus());
	
	    if (queue.getVehicle() == null) {
	        System.out.println("SKIPPED: Vehicle is NULL");
	        continue;
	    }
	
	    Vehicle candidateVehicle = vehicleRepository
	            .findByIdWithDriver(queue.getVehicle().getVehicleId())
	            .orElse(null);
	
	    if (candidateVehicle == null) {
	        System.out.println("SKIPPED: Vehicle not found");
	        continue;
	    }
	
	    System.out.println("Vehicle Number: " + candidateVehicle.getVehicleNumber());
	    System.out.println("Vehicle Status: " + candidateVehicle.getStatus());
	    System.out.println("Vehicle Location: " + candidateVehicle.getCurrentLocation());
	    System.out.println("Seat Capacity: " + candidateVehicle.getSeatCapacity());
	    System.out.println("Required Passengers: " + passengerCount);
	
	    System.out.println("Driver: " + candidateVehicle.getDriver());
	
	    if (candidateVehicle.getDriver() != null) {
	        System.out.println("Driver User: " +
	                candidateVehicle.getDriver().getUser());
	    }
	
	    if (queue.getQueueStatus() != QueueStatus.CALLED) {
	        System.out.println("SKIPPED: Queue is not CALLED");
	        continue;
	    }
	
	    if (queue.getVehicle().getVehicleId().equals(
	            brokenQueue.getVehicle().getVehicleId())) {
	        System.out.println("SKIPPED: Same broken vehicle");
	        continue;
	    }
	
	    if (tripRepository.existsByVehicleQueue_QueueId(queue.getQueueId())) {
	        System.out.println("SKIPPED: Queue already has a Trip");
	        continue;
	    }
	
	    if (candidateVehicle.getStatus() != VehicleStatus.AVAILABLE) {
	        System.out.println("SKIPPED: Vehicle is not AVAILABLE");
	        continue;
	    }
	
	    if (candidateVehicle.getCurrentLocation() == null
	            || !candidateVehicle.getCurrentLocation()
	                    .equalsIgnoreCase(getDepartureLocation(direction))) {
	        System.out.println("SKIPPED: Vehicle location mismatch");
	        continue;
	    }
	
	    if (candidateVehicle.getDriver() == null
	            || candidateVehicle.getDriver().getUser() == null) {
	        System.out.println("SKIPPED: Driver or Driver User is missing");
	        continue;
	    }
	
	    if (candidateVehicle.getSeatCapacity() == null
	            || candidateVehicle.getSeatCapacity() < passengerCount) {
	        System.out.println("SKIPPED: Not enough seat capacity");
	        continue;
	    }
	
	    destinationQueue = queue;
	    destinationVehicle = candidateVehicle;
	
	    System.out.println("SELECTED REPLACEMENT QUEUE: " + queue.getQueueId());
	
	    break;
	}
    if (destinationQueue == null || destinationVehicle == null) {
        throw new IllegalStateException(
                "No subsequent unassigned vehicle queue is available with an available vehicle, "
                        + "assigned driver, and enough passenger capacity."
        );
    }

    // Create a new Trip only for the selected queue. Existing Trips are never modified.
    Trip destinationTrip = new Trip();
    destinationTrip.setVehicleQueue(destinationQueue);
    destinationTrip.setScheduledDepartureTime(
            travelDate.atTime(
                    destinationQueue.getCalledTime() != null
                            ? destinationQueue.getCalledTime()
                            : java.time.LocalTime.MIDNIGHT
            )
    );
    destinationTrip.setTripStatus(TripStatus.PENDING);
    destinationTrip.setStartMissed(false);
    destinationTrip.setBookings(new ArrayList<>());
    destinationTrip.setNotes(
            "Created as a replacement trip after vehicle breakdown."
    );
    destinationTrip = tripRepository.save(destinationTrip);

    // Move only the broken Trip's booking group to the newly created Trip.
    for (Booking booking : brokenBookings) {
        booking.setTrip(destinationTrip);
    }
    destinationTrip.setBookings(new ArrayList<>(brokenBookings));
    brokenTrip.setBookings(new ArrayList<>());

    // Mark the original trip and vehicle as interrupted / maintenance.
    brokenTrip.setTripStatus(TripStatus.INTERRUPTED);
    String existingNotes = brokenTrip.getNotes() == null ? "" : brokenTrip.getNotes();
    brokenTrip.setNotes(
            existingNotes
                    + (existingNotes.isBlank() ? "" : "\n")
                    + "Vehicle breakdown. Its bookings were reassigned to a new unassigned vehicle queue."
    );

    brokenQueue.getVehicle().setStatus(VehicleStatus.MAINTENANCE);
    if (breakdownBeforeDeparture) {
        brokenQueue.setQueueStatus(QueueStatus.CANCELLED);
    }

    bookingRepository.saveAll(brokenBookings);
    tripRepository.save(destinationTrip);
    Trip savedBrokenTrip = tripRepository.save(brokenTrip);
    String bookingIds = brokenBookings.stream()
            .map(booking -> String.valueOf(booking.getBookingId()))
            .collect(Collectors.joining(", "));
    
    
    //==============================
    // borken noti send
    //=======================// 
    
    notifyOnlineCustomers(
            destinationTrip,
            "Trip Reassigned",
            "Your vehicle experienced a breakdown. Your booking has been assigned to a replacement vehicle."
    );
    scheduleTripAssignmentEmails(destinationTrip);

    return savedBrokenTrip;
}



    private record TripAssignmentEmailData(
            String customerEmail,
            String customerName,
            String bookingNumber,
            String direction,
            String travelDate,
            Integer passengerCount,
            String scheduledDepartureTime,
            String driverName,
            String driverPhone,
            String vehicleNumber,
            String vehicleModel,
            String vehicleColor
    ) {}
}
