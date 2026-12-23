package com.transport_management.service;

import com.transport_management.dto.DriverResponse;
import com.transport_management.entity.Driver;
import com.transport_management.entity.DriverImage;
import com.transport_management.enums.DriverImageType;
import com.transport_management.enums.DriverStatus;

import java.util.List;
import java.util.Optional;

import org.springframework.web.multipart.MultipartFile;

public interface DriverService {

    // CRUD operations
	List<DriverResponse> getAllDrivers();

	Optional<DriverResponse> getDriverById(Long driverId);

    DriverResponse createDriver(Driver driver);

    Driver updateDriver(Long driverId, Driver driver);

    void deleteDriver(Long driverId);

    Driver restoreDriver(Long driverId);

    // existing operations
    Optional<Driver> getDriverByUserId(Long userId);

    List<Driver> getAvailableDrivers();

    List<Driver> getDriversByStatus(DriverStatus status);

    Driver updateDriverStatus(Long driverId, DriverStatus status);

    List<Driver> searchDrivers(String keyword);
    
    DriverImage uploadDriverImage(
            Long driverId,
            MultipartFile image,
            DriverImageType imageType
    );
    
}