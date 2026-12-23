package com.transport_management.controller;

import com.transport_management.entity.VehicleQueue;
import com.transport_management.enums.QueueDirection;
import com.transport_management.enums.QueueStatus;
import com.transport_management.service.VehicleQueueService;

import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/vehicle-queues")
@RequiredArgsConstructor
public class VehicleQueueController {

    private final VehicleQueueService vehicleQueueService;
    
    @GetMapping("/all")
    public ResponseEntity<List<VehicleQueue>> getAllQueues() {

        // gets all vehicle queues
        List<VehicleQueue> queues = vehicleQueueService.getAllQueues();

        return ResponseEntity.ok(queues);
    }
    
    // add vehicle to queue
    @PostMapping
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<VehicleQueue> addToQueue(
            @RequestBody VehicleQueue vehicleQueue) {

        VehicleQueue savedQueue =
                vehicleQueueService.addToQueue(vehicleQueue);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedQueue);
    }

    // get daily queue
    @GetMapping("/daily")
    @PreAuthorize("hasAnyRole('GATE', 'DRIVER')")
    public ResponseEntity<List<VehicleQueue>> getDailyQueue(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate queueDate) {

        return ResponseEntity.ok(
                vehicleQueueService.getDailyQueue(queueDate)
        );
    }

    // get queue by vehicle
    @GetMapping("/vehicle/{vehicleId}")
    @PreAuthorize("hasAnyRole('GATE', 'DRIVER')")
    public ResponseEntity<List<VehicleQueue>> getVehicleQueue(
            @PathVariable Long vehicleId) {

        return ResponseEntity.ok(
                vehicleQueueService.getVehicleQueue(vehicleId)
        );
    }

    // call next vehicle by direction
    @PutMapping("/call-next")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<VehicleQueue> callNextVehicle(

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate queueDate,

            @RequestParam QueueDirection direction) {

        return ResponseEntity.ok(
                vehicleQueueService.callNextVehicle(
                        queueDate,
                        direction
                )
        );
    }

    // update queue status
    @PatchMapping("/{queueId}/status")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<VehicleQueue> updateQueueStatus(

            @PathVariable Long queueId,

            @RequestParam QueueStatus status) {

        return ResponseEntity.ok(
                vehicleQueueService.updateQueueStatus(
                        queueId,
                        status
                )
        );
    }

    // remove vehicle from queue
    @DeleteMapping("/{queueId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Void> removeFromQueue(
            @PathVariable Long queueId) {

        vehicleQueueService.removeFromQueue(queueId);

        return ResponseEntity.noContent().build();
    }
}