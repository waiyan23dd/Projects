
package com.transport_management.repository;

import com.transport_management.entity.Booking;
import com.transport_management.enums.BookingFareType;
import com.transport_management.enums.BookingStatus;
import com.transport_management.enums.PaymentStatus;
import com.transport_management.enums.QueueDirection;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByBookingNumberAndDeletedAtIsNull(
            String bookingNumber
    );

    List<Booking> findAllByCustomerUserIdAndDeletedAtIsNull(
            Long customerId
    );

    List<Booking> findAllByDeletedAtIsNull();

    List<Booking> findAllByTravelDateAndDeletedAtIsNull(
            LocalDate travelDate
    );

    List<Booking> findAllByBookingStatusAndDeletedAtIsNull(
            BookingStatus bookingStatus
    );

    boolean existsByBookingNumber(String bookingNumber);

    List<Booking> findAllByTravelDateAndDirectionAndBookingStatusAndPaymentStatusAndDeletedAtIsNull(
            LocalDate travelDate,
            QueueDirection direction,
            BookingStatus bookingStatus,
            PaymentStatus paymentStatus
    );

    // =========================================
    // SUM PASSENGERS FOR CAPACITY VALIDATION
    // =========================================

    // ကိုယ်တိုင် Query ရေးဖို့ အသုံးပြုတဲ့ Annotation , sum က Booking တွေရဲ့ Passenger အရေအတွက်ကို ပေါင်းပေး
    // sum က return null ပြန်ရင် COALESCE(null) = 0 
    // : => declare a named parameter like @Param("travelDate")
    @Query("""
    	    SELECT COALESCE(
    	        SUM(
    	            CASE
    	                WHEN b.fareType = :wholeCarType
    	                THEN 4
    	                ELSE b.passengerCount
    	            END
    	        ), 0
    	    )
    	    FROM Booking b
    	    WHERE b.travelDate = :travelDate
    	    AND b.direction = :direction
    	    AND b.bookingStatus <> :cancelledStatus
    	    AND b.deletedAt IS NULL
    	""")
    	Long sumReservedCapacityByTravelDateAndDirection(
    	        @Param("travelDate") LocalDate travelDate,
    	        @Param("direction") QueueDirection direction,
    	        @Param("cancelledStatus") BookingStatus cancelledStatus,
    	        @Param("wholeCarType") BookingFareType wholeCarType
    	);
    
    

    // =========================================
    // GET CONFIRMED BOOKINGS NOT ASSIGNED TO TRIP
    // =========================================

    List<Booking>
    findAllByTravelDateAndDirectionAndBookingStatusAndTripIsNullAndDeletedAtIsNull(
            LocalDate travelDate,
            QueueDirection direction,
            BookingStatus bookingStatus
    );
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT b
        FROM Booking b
        WHERE b.travelDate = :travelDate
        AND b.direction = :direction
        AND b.deletedAt IS NULL
    """)
    List<Booking> findBookingsForUpdate(
            @Param("travelDate") LocalDate travelDate,
            @Param("direction") QueueDirection direction
    );
}
