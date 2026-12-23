package com.transport_management.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.transport_management.entity.Driver;

import java.util.Optional;
import java.util.List;

@Repository
public interface DriverRepository extends JpaRepository<Driver, Long> {

    @EntityGraph(attributePaths = {"driverImages"})
    Optional<Driver> findByUserUserIdAndDeletedAtIsNull(Long userId);

    Optional<Driver> findByLicenseNumberAndDeletedAtIsNull(String licenseNumber);

    @EntityGraph(attributePaths = {"driverImages","vehicle", "user"})
    List<Driver> findAllByDeletedAtIsNull();

    boolean existsByLicenseNumber(String licenseNumber);

    boolean existsByVehicle_VehicleIdAndDeletedAtIsNull(Long vehicleId);

    boolean existsByUserUserIdAndDeletedAtIsNull(Long userId);
}