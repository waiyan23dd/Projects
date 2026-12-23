package com.transport_management.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.transport_management.entity.VehicleQueue;
import com.transport_management.enums.QueueDirection;
import com.transport_management.enums.QueueStatus;


import java.time.LocalDate;
import java.util.List;

@Repository
public interface VehicleQueueRepository
        extends JpaRepository<VehicleQueue, Long> {

    List<VehicleQueue> findAllByQueueDateAndDeletedAtIsNull(
            LocalDate queueDate
    );

    List<VehicleQueue> findAllByVehicle_VehicleIdAndDeletedAtIsNull(
            Long vehicleId
    );

    List<VehicleQueue> findAllByDeletedAtIsNull();

    // Get subsequent queues for breakdown reassignment.
    List<VehicleQueue>
    findAllByQueueDateAndQueueDirectionAndQueueNumberGreaterThanAndDeletedAtIsNullOrderByQueueNumberAsc(
            LocalDate queueDate,
            QueueDirection direction,
            Integer queueNumber
    );

    // Include soft-deleted records when generating queue numbers.
    @Query("""
        SELECT COALESCE(MAX(q.queueNumber), 0)
        FROM VehicleQueue q
        WHERE q.queueDate = :queueDate
        AND q.queueDirection = :direction
        """)
    Integer findMaxQueueNumber(
            @Param("queueDate") LocalDate queueDate,
            @Param("direction") QueueDirection direction
    );

    // Check whether a vehicle already has an active queue on this date.
    boolean existsByVehicle_VehicleIdAndQueueDateAndDeletedAtIsNull(
            Long vehicleId,
            LocalDate queueDate
    );
    @Query("""
    	    SELECT q
    	    FROM VehicleQueue q
    	    JOIN FETCH q.vehicle
    	    WHERE q.deletedAt IS NULL
    	    ORDER BY q.queueDate DESC, q.queueNumber ASC
    	""")
    	List<VehicleQueue> findAllQueues();
    
    
 // Count vehicles assigned to a specific date and direction.
 // Exclude cancelled and deleted queues.
	 @Query("""
	     SELECT COUNT(q)
	     FROM VehicleQueue q
	     WHERE q.queueDate = :queueDate
	     AND q.queueDirection = :direction
	     AND q.queueStatus <> :cancelledStatus
	     AND q.deletedAt IS NULL
	 """)
	 long countEligibleVehiclesByDateAndDirection(
	         @Param("queueDate") LocalDate queueDate,
	         @Param("direction") QueueDirection direction,
	         @Param("cancelledStatus") QueueStatus cancelledStatus
	 );
}

