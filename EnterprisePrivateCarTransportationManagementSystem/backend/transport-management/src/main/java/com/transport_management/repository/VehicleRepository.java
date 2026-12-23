
package com.transport_management.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.transport_management.entity.Vehicle;
import com.transport_management.enums.VehicleStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    Optional<Vehicle> findByVehicleNumberAndDeletedAtIsNull(
            String vehicleNumber
    );

    List<Vehicle> findAllByDeletedAtIsNull();

    List<Vehicle> findAllByStatusAndDeletedAtIsNull(
            VehicleStatus status
    );

    boolean existsByVehicleNumberAndDeletedAtIsNull(
            String vehicleNumber
    );

    Optional<Vehicle> findByDriver_DriverIdAndDeletedAtIsNull(
            Long driverId
    );

    // =========================================
    // COUNT VEHICLES ELIGIBLE FOR BOOKING CAPACITY
    // =========================================

    @Query("""
    	    SELECT COUNT(v)
    	    FROM Vehicle v
    	    WHERE v.deletedAt IS NULL
    	    AND v.status = :status
    	    AND v.currentLocation = :currentLocation
    	""")
    	long countCapacityEligibleVehicles(
    	        @Param("status") VehicleStatus status,
    	        @Param("currentLocation") String currentLocation
    	);

    // =========================================
    // GET VEHICLE WITH DRIVER
    // =========================================

    @Query("""
        SELECT v
        FROM Vehicle v
        LEFT JOIN FETCH v.driver
        WHERE v.vehicleId = :vehicleId
    """)
    Optional<Vehicle> findByIdWithDriver(
            @Param("vehicleId") Long vehicleId
    );
    
    List<Vehicle> findByVehicleTypeIgnoreCase(String vehicleType);
 // Get distinct vehicle types for dropdown
    @Query("""
        SELECT DISTINCT v.vehicleType
        FROM Vehicle v
        WHERE v.vehicleType IS NOT NULL
        AND v.deletedAt IS NULL
        ORDER BY v.vehicleType
    """)
    List<String> findAllDistinctVehicleTypes();
}