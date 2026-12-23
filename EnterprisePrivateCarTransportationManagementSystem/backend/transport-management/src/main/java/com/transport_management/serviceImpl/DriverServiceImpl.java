package com.transport_management.serviceImpl;

import com.transport_management.dto.DriverImageResponse;
import com.transport_management.dto.DriverResponse;
import com.transport_management.entity.Driver;
import com.transport_management.entity.DriverImage;
import com.transport_management.entity.User;
import com.transport_management.entity.Vehicle;
import com.transport_management.enums.DriverImageType;
import com.transport_management.enums.DriverStatus;
import com.transport_management.enums.UserRole;
import com.transport_management.enums.VehicleStatus;
import com.transport_management.exception.ResourceNotFoundException;
import com.transport_management.repository.DriverImageRepository;
import com.transport_management.repository.DriverRepository;
import com.transport_management.repository.UserRepository;
import com.transport_management.repository.VehicleRepository;
import com.transport_management.service.DriverService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class DriverServiceImpl implements DriverService {

    private final DriverRepository driverRepository;
    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverImageRepository driverImageRepository;

    // Convert Driver entity to DriverResponse DTO
    private DriverResponse toDriverResponse(Driver driver) {

        return new DriverResponse(
                driver.getDriverId(),

                driver.getUser().getUserId(),
                driver.getUser().getUsername(),
                driver.getUser().getFullName(),
                driver.getUser().getEmail(),
                driver.getUser().getPhone(),

                driver.getVehicle().getVehicleId(),
                driver.getVehicle().getVehicleNumber(),
                driver.getVehicle().getVehicleModel(),

                driver.getLicenseNumber(),
                driver.getLicenseExpiryDate(),
                driver.getExperienceYears(),
                driver.getEmergencyContact(),
                driver.getStatus(),

                driver.getDriverImages() == null
                        ? List.of()
                        : driver.getDriverImages().stream()
                                .map(image -> new DriverImageResponse(
                                        image.getDriverImageId(),
                                        image.getImageType(),
                                        image.getImageUrl()
                                ))
                                .toList()
        );
    }

    // Get all drivers
    @Override
    @Transactional(readOnly = true)
    public List<DriverResponse> getAllDrivers() {

        return driverRepository.findAllByDeletedAtIsNull()
                .stream()
                .map(this::toDriverResponse)
                .toList();
    }

    // Get driver by ID
    @Override
    @Transactional(readOnly = true)
    public Optional<DriverResponse> getDriverById(Long driverId) {

        return driverRepository.findById(driverId)
                .filter(driver -> driver.getDeletedAt() == null)
                .map(this::toDriverResponse);
    }

    // Create driver
    @Override
    @Transactional
    public DriverResponse createDriver(Driver driver) {

        // 1. Validate Driver account
        if (driver.getUser() == null
                || driver.getUser().getUserId() == null) {

            throw new RuntimeException(
                    "Please select a driver account"
            );
        }

        Long userId = driver.getUser().getUserId();

        User user = userRepository.findById(userId)
                .filter(existing -> existing.getDeletedAt() == null)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found")
                );

        if (user.getRole() != UserRole.DRIVER) {
            throw new RuntimeException(
                    "Selected user is not a DRIVER account"
            );
        }

        if (driverRepository.existsByUserUserIdAndDeletedAtIsNull(userId)) {
            throw new RuntimeException(
                    "This user is already registered as a driver"
            );
        }

        // 2. Validate Vehicle
        if (driver.getVehicle() == null
                || driver.getVehicle().getVehicleId() == null) {

            throw new RuntimeException(
                    "Please select a vehicle"
            );
        }

        Long vehicleId = driver.getVehicle().getVehicleId();

        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .filter(existing -> existing.getDeletedAt() == null)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Vehicle not found")
                );

        if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw new RuntimeException(
                    "Vehicle is not available"
            );
        }

        if (driverRepository.existsByVehicle_VehicleIdAndDeletedAtIsNull(vehicleId)) {
            throw new RuntimeException(
                    "This vehicle is already assigned to another driver"
            );
        }

        // 3. Assign relationships
        driver.setUser(user);
        driver.setVehicle(vehicle);

        // 4. Set default Driver status
        if (driver.getStatus() == null) {
            driver.setStatus(DriverStatus.AVAILABLE);
        }

        // 5. Save Driver
        Driver savedDriver = driverRepository.save(driver);

        // 6. Return DriverResponse
        return toDriverResponse(savedDriver);
    }

    // Update driver
    @Override
    public Driver updateDriver(Long driverId, Driver updatedDriver) {

        Driver driver = driverRepository.findById(driverId)
                .filter(existing -> existing.getDeletedAt() == null)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Driver not found with ID: " + driverId
                        )
                );

        driver.setLicenseNumber(updatedDriver.getLicenseNumber());
        driver.setLicenseExpiryDate(updatedDriver.getLicenseExpiryDate());
        driver.setExperienceYears(updatedDriver.getExperienceYears());
        driver.setEmergencyContact(updatedDriver.getEmergencyContact());

        if (updatedDriver.getStatus() != null) {
            driver.setStatus(updatedDriver.getStatus());
        }

        // Do not change the linked User or Vehicle here.

        return driverRepository.save(driver);
    }

    // Soft delete driver
    @Override
    public void deleteDriver(Long driverId) {

        Driver driver = driverRepository.findById(driverId)
                .filter(existing -> existing.getDeletedAt() == null)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Driver not found with ID: " + driverId
                        )
                );

        driver.setDeletedAt(LocalDateTime.now());

        driverRepository.save(driver);
    }

    // Restore driver
    @Override
    public Driver restoreDriver(Long driverId) {

        Driver driver = driverRepository.findById(driverId)
                .filter(existing -> existing.getDeletedAt() != null)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Deleted driver not found with ID: " + driverId
                        )
                );

        driver.setDeletedAt(null);

        return driverRepository.save(driver);
    }

    // Get driver by User ID
    @Override
    @Transactional(readOnly = true)
    public Optional<Driver> getDriverByUserId(Long userId) {

        return driverRepository.findByUserUserIdAndDeletedAtIsNull(userId);
    }

    // Get available drivers
    @Override
    @Transactional(readOnly = true)
    public List<Driver> getAvailableDrivers() {

        return driverRepository.findAllByDeletedAtIsNull()
                .stream()
                .filter(driver ->
                        driver.getStatus() == DriverStatus.AVAILABLE
                )
                .toList();
    }

    // Get drivers by status
    @Override
    @Transactional(readOnly = true)
    public List<Driver> getDriversByStatus(DriverStatus status) {

        return driverRepository.findAllByDeletedAtIsNull()
                .stream()
                .filter(driver -> driver.getStatus() == status)
                .toList();
    }

    // Update driver status
    @Override
    public Driver updateDriverStatus(Long driverId, DriverStatus status) {

        Driver driver = driverRepository.findById(driverId)
                .filter(existing -> existing.getDeletedAt() == null)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Driver not found with ID: " + driverId
                        )
                );

        driver.setStatus(status);

        return driverRepository.save(driver);
    }

    // Search drivers
    @Override
    @Transactional(readOnly = true)
    public List<Driver> searchDrivers(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return driverRepository.findAllByDeletedAtIsNull();
        }

        String searchKeyword = keyword.trim().toLowerCase(Locale.ROOT);

        return driverRepository.findAllByDeletedAtIsNull()
                .stream()
                .filter(driver -> {

                    boolean licenseMatch =
                            driver.getLicenseNumber() != null
                            && driver.getLicenseNumber()
                                    .toLowerCase(Locale.ROOT)
                                    .contains(searchKeyword);

                    boolean nameMatch =
                            driver.getUser() != null
                            && driver.getUser().getFullName() != null
                            && driver.getUser().getFullName()
                                    .toLowerCase(Locale.ROOT)
                                    .contains(searchKeyword);

                    boolean phoneMatch =
                            driver.getUser() != null
                            && driver.getUser().getPhone() != null
                            && driver.getUser().getPhone()
                                    .contains(searchKeyword);

                    return licenseMatch || nameMatch || phoneMatch;
                })
                .toList();
    }

    // Upload driver image
    @Override
    @Transactional
    public DriverImage uploadDriverImage(
            Long driverId,
            MultipartFile image,
            DriverImageType imageType) {

        try {

            if (image == null || image.isEmpty()) {
                throw new IllegalArgumentException(
                        "Please select an image."
                );
            }

            String contentType = image.getContentType();

            if (contentType == null ||
                    !List.of(
                            "image/jpeg",
                            "image/png",
                            "image/webp"
                    ).contains(contentType)) {

                throw new IllegalArgumentException(
                        "Only JPG, PNG and WEBP images are allowed."
                );
            }

            Driver driver = driverRepository.findById(driverId)
                    .filter(existing -> existing.getDeletedAt() == null)
                    .orElseThrow(() ->
                            new ResourceNotFoundException(
                                    "Driver not found"
                            )
                    );

            String extension = switch (contentType) {
                case "image/jpeg" -> ".jpg";
                case "image/png" -> ".png";
                case "image/webp" -> ".webp";
                default -> throw new IllegalArgumentException(
                        "Invalid image type"
                );
            };

            String fileName = java.util.UUID.randomUUID() + extension;

            Path uploadPath = Paths.get("uploads", "drivers")
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadPath);

            Path filePath = uploadPath.resolve(fileName).normalize();

            if (!filePath.startsWith(uploadPath)) {
                throw new IllegalArgumentException(
                        "Invalid file path"
                );
            }

            Files.copy(image.getInputStream(), filePath);

            String imageUrl = "/uploads/drivers/" + fileName;

            DriverImage driverImage = new DriverImage();
            driverImage.setDriver(driver);
            driverImage.setImageType(imageType);
            driverImage.setImageUrl(imageUrl);

            return driverImageRepository.save(driverImage);

        } catch (IOException e) {

            throw new RuntimeException(
                    "Failed to upload driver image.",
                    e
            );
        }
    }
}