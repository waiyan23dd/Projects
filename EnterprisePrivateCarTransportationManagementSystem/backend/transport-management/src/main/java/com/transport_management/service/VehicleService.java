package com.transport_management.service;

import com.transport_management.entity.Vehicle;
import com.transport_management.enums.VehicleStatus;

import java.util.List;
import java.util.Optional;

import org.springframework.web.multipart.MultipartFile;

public interface VehicleService {

    Vehicle createVehicle(Vehicle vehicle);

    Optional<Vehicle> getVehicleByNumber(String vehicleNumber);

    Optional<Vehicle> getVehicleByDriver(Long driverId);

    List<Vehicle> getAllVehicles();

    List<Vehicle> getAvailableVehicles();

    List<Vehicle> getVehiclesByStatus(VehicleStatus status);

    Vehicle updateVehicleStatus(Long vehicleId, VehicleStatus status);

    List<Vehicle> searchVehicles(String keyword);
    
    Vehicle updateVehicle(Long vehicleId, Vehicle vehicle);

	Vehicle uploadVehicleImage(Long vehicleId, MultipartFile image);
	Vehicle getVehicleWithDriver(Long vehicleId);
	List<Vehicle> getVehiclesByType(String vehicleType);
	List<String> getAllVehicleTypes();
	
	Vehicle updateCurrentLocation(Long vehicleId, String currentLocation);
}