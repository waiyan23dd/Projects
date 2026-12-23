package com.transport_management.controller;

import com.transport_management.entity.Vehicle;
import com.transport_management.enums.VehicleStatus;
import com.transport_management.service.VehicleService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.RequestPart;
import java.util.Map;

@RestController
@RequestMapping("/api/vehicles")
@RequiredArgsConstructor
public class VehicleController {

    private final VehicleService vehicleService;

    // get all vehicles
    @GetMapping("/all")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Vehicle>> getAllVehicles() {
        return ResponseEntity.ok(
                vehicleService.getAllVehicles()
        );
    }

    // get vehicle by vehicle number
    @GetMapping("/number/{vehicleNumber}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Vehicle> getVehicleByNumber(
            @PathVariable String vehicleNumber) {

        return ResponseEntity.of(
                vehicleService.getVehicleByNumber(vehicleNumber)
        );
    }

    // get vehicle by driver id
    @GetMapping("/driver/{driverId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Vehicle> getVehicleByDriver(
            @PathVariable Long driverId) {

        return ResponseEntity.of(
                vehicleService.getVehicleByDriver(driverId)
        );
    }

    // get available vehicles
    @GetMapping("/available")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Vehicle>> getAvailableVehicles() {
        return ResponseEntity.ok(
                vehicleService.getAvailableVehicles()
        );
    }

    // get vehicles by status
    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Vehicle>> getVehiclesByStatus(
            @PathVariable VehicleStatus status) {

        return ResponseEntity.ok(
                vehicleService.getVehiclesByStatus(status)
        );
    }

    // search vehicles
    @GetMapping("/search")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Vehicle>> searchVehicles(
            @RequestParam String keyword) {

        return ResponseEntity.ok(
                vehicleService.searchVehicles(keyword)
        );
    }

    // create vehicle
    @PostMapping("/create")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Vehicle> createVehicle(
            @RequestBody Vehicle vehicle) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(vehicleService.createVehicle(vehicle));
    }


    // Manually correct vehicle location after Gate Staff confirms its actual location.
    @PatchMapping("/{vehicleId}/location")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Vehicle> updateVehicleLocation(
            @PathVariable Long vehicleId,
            @RequestParam String currentLocation) {

        return ResponseEntity.ok(
                vehicleService.updateCurrentLocation(vehicleId, currentLocation)
        );
    }

    // update vehicle status
    @PatchMapping("/{vehicleId}/status")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Vehicle> updateVehicleStatus(
            @PathVariable Long vehicleId,
            @RequestParam VehicleStatus status) {

        return ResponseEntity.ok(
                vehicleService.updateVehicleStatus(vehicleId, status)
        );
    }
 // update vehicle
    @PutMapping("/{vehicleId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Vehicle> updateVehicle(
            @PathVariable Long vehicleId,
            @RequestBody Vehicle vehicle) {

        return ResponseEntity.ok(
                vehicleService.updateVehicle(vehicleId, vehicle)
        );
    }
    @PostMapping(
            value = "/{vehicleId}/image",
            consumes = "multipart/form-data"
    )
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> uploadVehicleImage(
            @PathVariable Long vehicleId,
            @RequestPart("image") MultipartFile image) {
 
        Vehicle vehicle = vehicleService.uploadVehicleImage(
                vehicleId, image);

        return ResponseEntity.ok(
                Map.of(
                        "message", "Vehicle image uploaded successfully.",
                        "imageUrl", vehicle.getImageUrl()
                )
        );
    }
    @GetMapping("/types")
    public ResponseEntity<List<String>> getAllVehicleTypes() {
        return ResponseEntity.ok(vehicleService.getAllVehicleTypes());
    }
}