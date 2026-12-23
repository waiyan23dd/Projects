package com.transport_management.service;

import com.transport_management.entity.VehicleQueue;
import com.transport_management.enums.QueueStatus;
import com.transport_management.enums.QueueDirection;

import java.time.LocalDate;
import java.util.List;

public interface VehicleQueueService {

    VehicleQueue addToQueue(VehicleQueue vehicleQueue);

    List<VehicleQueue> getDailyQueue(LocalDate queueDate);

    List<VehicleQueue> getVehicleQueue(Long vehicleId);

    VehicleQueue callNextVehicle(
            LocalDate queueDate,
            QueueDirection direction
    );

    VehicleQueue updateQueueStatus(
            Long queueId,
            QueueStatus status
    );

    VehicleQueue markVehicleDeparted(Long queueId);

    void removeFromQueue(Long queueId);
    List<VehicleQueue> getAllQueues();
    
}