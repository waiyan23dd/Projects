package com.transport_management.service;

import com.transport_management.dto.DriverTripResponse;
import com.transport_management.entity.Trip;
import com.transport_management.enums.TripStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TripService {

    Trip createTrip(Trip trip);

    Trip updateTrip(Long tripId, Trip trip);

    Optional<Trip> getTripById(Long tripId);

    Optional<Trip> getTripByBookingId(Long bookingId);

    List<Trip> getAllTrips();

    List<DriverTripResponse> getTripsByDriver(Long driverId);

    List<Trip> getTripsByVehicle(Long vehicleId);

    List<Trip> getTripsByDate(LocalDate tripDate);

    List<Trip> getTripsByStatus(TripStatus status);

    Trip startTrip(Long tripId);

    Trip completeTrip(Long tripId);

    Trip cancelTrip(Long tripId);

    void deleteTrip(Long tripId);
    
    Trip reassignAfterBreakdown(Long brokenTripId);
//    
//    Trip autoReassignTrips(Long brokenTripId);
}