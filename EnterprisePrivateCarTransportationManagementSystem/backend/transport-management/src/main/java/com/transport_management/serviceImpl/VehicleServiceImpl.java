package com.transport_management.serviceImpl;

import com.transport_management.entity.Vehicle;
import com.transport_management.enums.VehicleStatus;
import com.transport_management.repository.VehicleRepository;
import com.transport_management.service.VehicleService;
import com.transport_management.service.base.BaseService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
@Transactional
public class VehicleServiceImpl extends BaseService<Vehicle>
        implements VehicleService {

    private final VehicleRepository vehicleRepository;

    public VehicleServiceImpl(VehicleRepository vehicleRepository) {
        super(vehicleRepository);
        this.vehicleRepository = vehicleRepository;
    }

    // create vehicle
    @Override
    public Vehicle createVehicle(Vehicle vehicle) {

        if (vehicle == null) {
            throw new IllegalArgumentException("Vehicle data is required.");
        }

        if (vehicle.getVehicleNumber() == null
                || vehicle.getVehicleNumber().isBlank()) {
            throw new IllegalArgumentException("Vehicle number is required.");
        }

        String vehicleNumber = vehicle.getVehicleNumber().trim().toUpperCase();

        if (vehicleRepository.existsByVehicleNumberAndDeletedAtIsNull(vehicleNumber)) {
            throw new IllegalArgumentException("Vehicle number already exists.");
        }

        if (vehicle.getSeatCapacity() == null
                || vehicle.getSeatCapacity() < 1
                || vehicle.getSeatCapacity() > 4) {
            throw new IllegalArgumentException(
                    "Seat capacity must be between 1 and 4.");
        }

        String currentLocation = normalizeLocation(vehicle.getCurrentLocation());

        vehicle.setVehicleNumber(vehicleNumber);
        vehicle.setCurrentLocation(currentLocation);
        vehicle.setStatus(VehicleStatus.AVAILABLE);
        vehicle.setDriver(null);

        return vehicleRepository.save(vehicle);
    }

    // get vehicle by number
    @Override
    @Transactional(readOnly = true)
    public Optional<Vehicle> getVehicleByNumber(String vehicleNumber) {

        if (vehicleNumber == null || vehicleNumber.isBlank()) {
            throw new IllegalArgumentException("Vehicle number is required.");
        }

        return vehicleRepository.findByVehicleNumberAndDeletedAtIsNull(
                vehicleNumber.trim().toUpperCase());
    }

    // get vehicle by driver id
    @Override
    @Transactional(readOnly = true)
    public Optional<Vehicle> getVehicleByDriver(Long driverId) {

        if (driverId == null) {
            throw new IllegalArgumentException("Driver ID is required.");
        }

        return vehicleRepository.findByDriver_DriverIdAndDeletedAtIsNull(driverId);
    }
    @Override
    public Vehicle getVehicleWithDriver(Long vehicleId) {
        return vehicleRepository.findByIdWithDriver(vehicleId)
                .orElseThrow(() ->
                        new RuntimeException("Vehicle not found with ID: " + vehicleId)
                );
    }

    // get all vehicles
    @Override
    @Transactional(readOnly = true)
    public List<Vehicle> getAllVehicles() {
        return vehicleRepository.findAllByDeletedAtIsNull();
    }

    // get available vehicles
    @Override
    @Transactional(readOnly = true)
    public List<Vehicle> getAvailableVehicles() {
        return vehicleRepository.findAllByStatusAndDeletedAtIsNull(
                VehicleStatus.AVAILABLE);
    }

    // get vehicles by status
    @Override
    @Transactional(readOnly = true)
    public List<Vehicle> getVehiclesByStatus(VehicleStatus status) {

        if (status == null) {
            throw new IllegalArgumentException("Vehicle status is required.");
        }

        return vehicleRepository.findAllByStatusAndDeletedAtIsNull(status);
    }

    // update vehicle status
    @Override
    public Vehicle updateVehicleStatus(Long vehicleId, VehicleStatus status) {

        if (status == null) {
            throw new IllegalArgumentException("Vehicle status is required.");
        }

        Vehicle vehicle = findById(vehicleId);
        vehicle.setStatus(status);

        return vehicleRepository.save(vehicle);
    }
 // update vehicle
    @Override
    public Vehicle updateVehicle(Long vehicleId, Vehicle updatedVehicle) {

        if (updatedVehicle == null) {
            throw new IllegalArgumentException("Vehicle data is required.");
        }

        Vehicle vehicle = findById(vehicleId);

        if (updatedVehicle.getVehicleNumber() == null
                || updatedVehicle.getVehicleNumber().isBlank()) {
            throw new IllegalArgumentException("Vehicle number is required.");
        }

        String vehicleNumber = updatedVehicle.getVehicleNumber()
                .trim().toUpperCase();

        if (!vehicle.getVehicleNumber().equalsIgnoreCase(vehicleNumber)) {

            Optional<Vehicle> existingVehicle =
                    vehicleRepository.findByVehicleNumberAndDeletedAtIsNull(vehicleNumber);

            if (existingVehicle.isPresent()) {
                throw new IllegalArgumentException("Vehicle number already exists.");
            }
        }

        if (updatedVehicle.getSeatCapacity() == null
                || updatedVehicle.getSeatCapacity() < 1
                || updatedVehicle.getSeatCapacity() > 4) {
            throw new IllegalArgumentException(
                    "Seat capacity must be between 1 and 4.");
        }

        vehicle.setVehicleNumber(vehicleNumber);
        vehicle.setVehicleModel(updatedVehicle.getVehicleModel());
        vehicle.setVehicleType(updatedVehicle.getVehicleType());
        vehicle.setColor(updatedVehicle.getColor());
        vehicle.setSeatCapacity(updatedVehicle.getSeatCapacity());
        vehicle.setManufactureYear(updatedVehicle.getManufactureYear());
        vehicle.setImageUrl(updatedVehicle.getImageUrl());

        return vehicleRepository.save(vehicle);
    }

    // search vehicles
    @Override
    @Transactional(readOnly = true)
    public List<Vehicle> searchVehicles(String keyword) {

        String search = keyword == null
                ? ""
                : keyword.toLowerCase().trim();

        return vehicleRepository.findAllByDeletedAtIsNull()
                .stream()
                .filter(vehicle ->
                        contains(vehicle.getVehicleNumber(), search)
                        || contains(vehicle.getVehicleModel(), search)
                        || contains(vehicle.getVehicleType(), search)
                        || contains(vehicle.getColor(), search))
                .toList();
    }

    private boolean contains(String value, String keyword) {

        return value != null
                && value.toLowerCase().contains(keyword);
    }
    
    @Override
    public List<Vehicle> getVehiclesByType(String vehicleType) {
        return vehicleRepository.findByVehicleTypeIgnoreCase(vehicleType);
    }
    
    
    @Override
    @Transactional(readOnly = true)
    public List<String> getAllVehicleTypes() {
        return vehicleRepository.findAllDistinctVehicleTypes();
    }

    @Override
    public Vehicle updateCurrentLocation(Long vehicleId, String currentLocation) {
        Vehicle vehicle = findById(vehicleId);

        if (vehicle.getStatus() == VehicleStatus.IN_USE) {
            throw new IllegalStateException(
                    "Cannot manually change the location while the vehicle is in use."
            );
        }

        vehicle.setCurrentLocation(normalizeLocation(currentLocation));
        return vehicleRepository.save(vehicle);
    }

    private String normalizeLocation(String location) {
        if (location == null || location.isBlank()) {
            throw new IllegalArgumentException(
                    "Vehicle current location is required."
            );
        }

        String normalized = location.trim().toUpperCase();

        if (!normalized.equals("MANDALAY")
                && !normalized.equals("PYIN_OO_LWIN")) {
            throw new IllegalArgumentException(
                    "Invalid vehicle location. Use MANDALAY or PYIN_OO_LWIN."
            );
        }

        return normalized;
    }
    
    @Override
   public Vehicle uploadVehicleImage(Long vehicleId, MultipartFile image) {

    if (image == null || image.isEmpty()) {
        throw new IllegalArgumentException("Please select an image.");
    }

    String contentType = image.getContentType();

    if (contentType == null ||
            !contentType.matches("image/(jpeg|png|webp)")) {
        throw new IllegalArgumentException(
                "Only JPG, PNG and WEBP images are allowed.");
    }

    Vehicle vehicle = findById(vehicleId);

    try {
        String uploadDirectory = "uploads/vehicles";

        Path uploadPath = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        Files.createDirectories(uploadPath);

        String originalFilename = image.getOriginalFilename();
        String extension = ".jpg";

        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(
                    originalFilename.lastIndexOf(".")).toLowerCase();
        }

        String fileName = UUID.randomUUID() + extension;

        Path filePath = uploadPath.resolve(fileName).normalize();

        if (!filePath.startsWith(uploadPath)) {
            throw new IllegalArgumentException("Invalid image path.");
        }

        Files.copy(image.getInputStream(), filePath);

        vehicle.setImageUrl("/uploads/vehicles/" + fileName);

        return vehicleRepository.save(vehicle);

    } catch (IOException e) {
        throw new RuntimeException("Unable to upload vehicle image.", e);
    }
    
}
}