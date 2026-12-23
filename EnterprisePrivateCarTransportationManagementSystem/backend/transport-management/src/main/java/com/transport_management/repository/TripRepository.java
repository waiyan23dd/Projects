package com.transport_management.repository;

import com.transport_management.entity.Trip;
import com.transport_management.enums.TripStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TripRepository extends JpaRepository<Trip, Long> {

    Optional<Trip> findByTripIdAndDeletedAtIsNull(Long tripId);

    Optional<Trip> findByBookings_BookingIdAndDeletedAtIsNull(
            Long bookingId
    );

    List<Trip> findAllByDeletedAtIsNull();

    // get trips by driver
    List<Trip> findAllByVehicleQueue_Vehicle_Driver_DriverIdAndDeletedAtIsNull(
            Long driverId
    );

    // get trips by vehicle
    List<Trip> findAllByVehicleQueue_Vehicle_VehicleIdAndDeletedAtIsNull(
            Long vehicleId
    );

    // get trips by status
    List<Trip> findAllByTripStatusAndDeletedAtIsNull(
            TripStatus status
    );

    // get trips by scheduled departure time
    List<Trip> findAllByScheduledDepartureTimeBetweenAndDeletedAtIsNull(
            LocalDateTime start,
            LocalDateTime end
    );

    // get trips with bookings and related information by driver
    @Query("""
    	    SELECT DISTINCT t
    	    FROM Trip t
    	    LEFT JOIN FETCH t.bookings b
    	    LEFT JOIN FETCH b.customer
    	    LEFT JOIN FETCH b.contact
    	    LEFT JOIN FETCH t.vehicleQueue q
    	    LEFT JOIN FETCH q.vehicle v
    	    LEFT JOIN FETCH v.driver d
    	    LEFT JOIN FETCH d.user
    	    WHERE d.driverId = :driverId
    	    AND t.deletedAt IS NULL
    	""")
    	List<Trip> findTripsByDriverId(
    	    @Param("driverId") Long driverId
    	);
    
    
    // get trip with bookings and related information by trip id
    @Query("""
    	    SELECT DISTINCT t
    	    FROM Trip t
    	    LEFT JOIN FETCH t.bookings b
    	    LEFT JOIN FETCH b.customer
    	    LEFT JOIN FETCH b.contact
    	    LEFT JOIN FETCH t.vehicleQueue q
    	    LEFT JOIN FETCH q.vehicle v
    	    LEFT JOIN FETCH v.driver d
    	    LEFT JOIN FETCH d.user
    	    WHERE t.tripId = :tripId
    	    AND t.deletedAt IS NULL
    	""")
    	Optional<Trip> findTripWithBookingsById(
    	    @Param("tripId") Long tripId
    	);
    
    
 // Get all trips with bookings, vehicle, driver and driver user
    @Query("""
        SELECT DISTINCT t
        FROM Trip t
        LEFT JOIN FETCH t.bookings b
        LEFT JOIN FETCH t.vehicleQueue q
        LEFT JOIN FETCH q.vehicle v
        LEFT JOIN FETCH v.driver d
        LEFT JOIN FETCH d.user
        WHERE t.deletedAt IS NULL
    """)
    List<Trip> findAllTripsWithBookings();
    
    Optional<Trip> findByVehicleQueue_QueueIdAndDeletedAtIsNull(
    		Long queueId
    		);

    // Includes soft-deleted trips because vehicle_queue_id is unique in the database.
    boolean existsByVehicleQueue_QueueId(Long queueId);

}