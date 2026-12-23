package com.transport_management.controller;

import com.transport_management.entity.Driver;
import com.transport_management.entity.DriverImage;
import com.transport_management.enums.DriverImageType;
import com.transport_management.enums.DriverStatus;
import com.transport_management.service.DriverService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;

import java.util.Map;

@RestController
@RequestMapping("/api/drivers")
@RequiredArgsConstructor
public class DriverController {

    private final DriverService driverService;

    @PostMapping(
            value = "/{driverId}/images",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> uploadDriverImage(
            @PathVariable Long driverId,
            @RequestPart("image") MultipartFile image,
            @RequestParam("imageType") DriverImageType imageType) {

        DriverImage savedImage = driverService.uploadDriverImage(
                driverId,
                image,
                imageType
        );

        return ResponseEntity.ok(savedImage);
    }
    
    // get all drivers
    @GetMapping("/all")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getAllDrivers() {
        return ResponseEntity.ok(driverService.getAllDrivers());
    }

    // get driver by id
    @GetMapping("/{driverId}")
    @PreAuthorize("hasAnyRole('GATE', 'DRIVER')")
    public ResponseEntity<?> getDriverById(@PathVariable Long driverId) {
        return ResponseEntity.of(driverService.getDriverById(driverId));
    }

    // get driver by user id
    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getDriverByUserId(@PathVariable Long userId) {
        return ResponseEntity.ok(
            driverService.getDriverByUserId(userId).orElse(null)
        );
    }

    // get available drivers
    @GetMapping("/available")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getAvailableDrivers() {
        return ResponseEntity.ok(driverService.getAvailableDrivers());
    }

    // get drivers by status
    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> getDriversByStatus(@PathVariable DriverStatus status) {
        return ResponseEntity.ok(driverService.getDriversByStatus(status));
    }

    // search drivers
    @GetMapping("/search")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> searchDrivers(@RequestParam String keyword) {
        return ResponseEntity.ok(driverService.searchDrivers(keyword));
    }

    // create driver
    @PostMapping("/create")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> createDriver(@RequestBody Driver driver) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(driverService.createDriver(driver));
    }

    // update driver
    @PutMapping("/{driverId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> updateDriver(
            @PathVariable Long driverId,
            @RequestBody Driver driver) {

        return ResponseEntity.ok(driverService.updateDriver(driverId, driver));
    }

    // update driver status
    @PatchMapping("/{driverId}/status")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> updateDriverStatus(
            @PathVariable Long driverId,
            @RequestParam DriverStatus status) {

        return ResponseEntity.ok(
                driverService.updateDriverStatus(driverId, status));
    }

    // soft delete driver
    @DeleteMapping("/{driverId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> deleteDriver(@PathVariable Long driverId) {
        driverService.deleteDriver(driverId);

        return ResponseEntity.ok(
                Map.of("message", "Driver deleted successfully"));
    }

    // restore driver
    @PatchMapping("/{driverId}/restore")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<?> restoreDriver(@PathVariable Long driverId) {
        return ResponseEntity.ok(driverService.restoreDriver(driverId));
    }
}