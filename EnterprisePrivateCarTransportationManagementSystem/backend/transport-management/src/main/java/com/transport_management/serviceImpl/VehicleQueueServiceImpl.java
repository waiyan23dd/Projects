package com.transport_management.serviceImpl;

import com.transport_management.entity.Vehicle;
import com.transport_management.entity.VehicleQueue;
import com.transport_management.enums.QueueDirection;
import com.transport_management.enums.QueueStatus;
import com.transport_management.enums.VehicleStatus;
import com.transport_management.repository.VehicleQueueRepository;
import com.transport_management.repository.VehicleRepository;
import com.transport_management.service.VehicleQueueService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class VehicleQueueServiceImpl implements VehicleQueueService {

    private final VehicleQueueRepository vehicleQueueRepository;
    private final VehicleRepository vehicleRepository;

    @Override
    public List<VehicleQueue> getAllQueues() {

        // gets all non-deleted vehicle queues
        return vehicleQueueRepository.findAllQueues();
    }
    // ==========================================
    // ADD VEHICLE TO DAILY QUEUE
    // ==========================================

    @Override
    public VehicleQueue addToQueue(VehicleQueue vehicleQueue) {

        if (vehicleQueue == null) {
            throw new IllegalArgumentException(
                    "Queue information is required."
            );
        }

        if (vehicleQueue.getVehicle() == null
                || vehicleQueue.getVehicle().getVehicleId() == null) {
            throw new IllegalArgumentException(
                    "Vehicle is required."
            );
        }

        if (vehicleQueue.getQueueDirection() == null) {
            throw new IllegalArgumentException(
                    "Queue direction is required."
            );
        }

        LocalDate queueDate = vehicleQueue.getQueueDate() == null
                ? LocalDate.now()
                : vehicleQueue.getQueueDate();

        if (queueDate.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException(
                    "Queue date cannot be in the past."
            );
        }

        Vehicle vehicle = vehicleRepository
                .findById(vehicleQueue.getVehicle().getVehicleId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Vehicle not found.")
                );

        if (vehicle.getDeletedAt() != null) {
            throw new IllegalArgumentException(
                    "Vehicle is unavailable."
            );
        }

        if (vehicle.getStatus() != VehicleStatus.AVAILABLE) {
            throw new IllegalStateException(
                    "Only available vehicles can be added to the queue."
            );
        }

        // A vehicle can only join a queue at its current physical location.
        String expectedLocation = getDepartureLocation(
                vehicleQueue.getQueueDirection()
        );

        if (vehicle.getCurrentLocation() == null
                || !vehicle.getCurrentLocation().equalsIgnoreCase(expectedLocation)) {
            throw new IllegalStateException(
                    "Vehicle is currently at " + vehicle.getCurrentLocation()
                            + " and cannot join the "
                            + vehicleQueue.getQueueDirection()
                            + " queue. Expected location: " + expectedLocation + "."
            );
        }

     // A vehicle cannot have multiple active queues on the same date.
     // DEPARTED queues are allowed because the vehicle may return
     // after completing its previous trip.
     List<VehicleQueue> dailyQueues =
             vehicleQueueRepository
                     .findAllByQueueDateAndDeletedAtIsNull(queueDate);

     boolean alreadyQueued = dailyQueues.stream()
             .anyMatch(queue ->
                     queue.getVehicle() != null
                             && queue.getVehicle().getVehicleId()
                                     .equals(vehicle.getVehicleId())
                             && (queue.getQueueStatus() == QueueStatus.WAITING
                                 || queue.getQueueStatus() == QueueStatus.CALLED)
             );

     if (alreadyQueued) {
         throw new IllegalStateException(
                 "This vehicle already has a waiting or called queue for this date."
         );
     }

        // Get the next number using all records, including soft-deleted
        // records, because the database unique constraint still applies.
        Integer maxQueueNumber =
                vehicleQueueRepository.findMaxQueueNumber(
                        queueDate,
                        vehicleQueue.getQueueDirection()
                );

        int nextQueueNumber =
                (maxQueueNumber == null ? 0 : maxQueueNumber) + 1;

        vehicleQueue.setVehicle(vehicle);
        vehicleQueue.setQueueDate(queueDate);
        vehicleQueue.setQueueNumber(nextQueueNumber);
        vehicleQueue.setArrivalTime(LocalTime.now());
        vehicleQueue.setCalledTime(null);
        vehicleQueue.setDepartureTime(null);
        vehicleQueue.setQueueStatus(QueueStatus.WAITING);

        return vehicleQueueRepository.save(vehicleQueue);
    }

    // ==========================================
    // GET DAILY QUEUE
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public List<VehicleQueue> getDailyQueue(LocalDate queueDate) {

        if (queueDate == null) {
            queueDate = LocalDate.now();
        }

        return vehicleQueueRepository
                .findAllByQueueDateAndDeletedAtIsNull(queueDate)
                .stream()
                .sorted(
                        Comparator.comparing(
                                VehicleQueue::getQueueDirection
                        ).thenComparing(
                                VehicleQueue::getQueueNumber
                        )
                )
                .toList();
    }

    // ==========================================
    // GET VEHICLE QUEUE HISTORY
    // ==========================================

    @Override
    @Transactional(readOnly = true)
    public List<VehicleQueue> getVehicleQueue(Long vehicleId) {

        if (vehicleId == null) {
            throw new IllegalArgumentException(
                    "Vehicle ID is required."
            );
        }

        return vehicleQueueRepository
                .findAllByVehicle_VehicleIdAndDeletedAtIsNull(vehicleId)
                .stream()
                .sorted(
                        Comparator.comparing(
                                VehicleQueue::getQueueDate
                        ).reversed()
                                .thenComparing(
                                        VehicleQueue::getQueueNumber
                                )
                )
                .toList();
    }

    // ==========================================
    // CALL NEXT VEHICLE FOR A DIRECTION
    // ==========================================

    @Override
    public VehicleQueue callNextVehicle(
            LocalDate queueDate,
            QueueDirection direction
    ) {

        if (queueDate == null) {
            queueDate = LocalDate.now();
        }

        if (direction == null) {
            throw new IllegalArgumentException(
                    "Queue direction is required."
            );
        }

        List<VehicleQueue> waitingQueues = getDailyQueue(queueDate)
                .stream()
                .filter(queue ->
                        queue.getQueueDirection() == direction
                )
                .filter(queue ->
                        queue.getQueueStatus() == QueueStatus.WAITING
                )
                .toList();

        if (waitingQueues.isEmpty()) {
            throw new IllegalStateException(
                    "There are no waiting vehicles for this direction."
            );
        }

        VehicleQueue nextQueue = waitingQueues.stream()
                .min(
                        Comparator.comparing(
                                VehicleQueue::getQueueNumber
                        )
                )
                .orElseThrow();

        nextQueue.setQueueStatus(QueueStatus.CALLED);
        nextQueue.setCalledTime(LocalTime.now());

        return vehicleQueueRepository.save(nextQueue);
    }

    // ==========================================
    // UPDATE QUEUE STATUS
    // ==========================================

    @Override
    public VehicleQueue updateQueueStatus(
            Long queueId,
            QueueStatus status
    ) {

        if (status == null) {
            throw new IllegalArgumentException(
                    "Queue status is required."
            );
        }

        VehicleQueue queue = getExistingQueue(queueId);

        QueueStatus currentStatus = queue.getQueueStatus();

        if (currentStatus == QueueStatus.DEPARTED
                || currentStatus == QueueStatus.CANCELLED) {
            throw new IllegalStateException(
                    "This queue entry can no longer be updated."
            );
        }

        // WAITING -> CALLED
        if (status == QueueStatus.CALLED) {

            if (currentStatus != QueueStatus.WAITING) {
                throw new IllegalStateException(
                        "Only waiting vehicles can be called."
                );
            }

            queue.setCalledTime(LocalTime.now());
            queue.setQueueStatus(QueueStatus.CALLED);

            return vehicleQueueRepository.save(queue);
        }

        // CALLED -> DEPARTED
        if (status == QueueStatus.DEPARTED) {

            if (currentStatus != QueueStatus.CALLED) {
                throw new IllegalStateException(
                        "Only called vehicles can depart."
                );
            }

            if (queue.getTrip() == null) {
                throw new IllegalStateException(
                        "A trip must be assigned before the vehicle departs."
                );
            }

            queue.setDepartureTime(LocalTime.now());
            queue.setQueueStatus(QueueStatus.DEPARTED);

            // Vehicle status is not changed here.
            // TripServiceImpl.startTrip() should set it to IN_USE.

            return vehicleQueueRepository.save(queue);
        }

        // WAITING/CALLED -> CANCELLED
        if (status == QueueStatus.CANCELLED) {

            if (currentStatus != QueueStatus.WAITING
                    && currentStatus != QueueStatus.CALLED) {
                throw new IllegalStateException(
                        "Only waiting or called queues can be cancelled."
                );
            }

            if (queue.getTrip() != null) {
                throw new IllegalStateException(
                        "A vehicle assigned to a trip cannot be cancelled."
                );
            }

            queue.setQueueStatus(QueueStatus.CANCELLED);

            return vehicleQueueRepository.save(queue);
        }

        throw new IllegalArgumentException(
                "Invalid queue status transition."
        );
    }

    // ==========================================
    // MARK VEHICLE DEPARTED
    // ==========================================

    @Override
    public VehicleQueue markVehicleDeparted(Long queueId) {

        VehicleQueue queue = getExistingQueue(queueId);

        if (queue.getQueueStatus() != QueueStatus.CALLED) {
            throw new IllegalStateException(
                    "Only called vehicles can depart."
            );
        }

        if (queue.getTrip() == null) {
            throw new IllegalStateException(
                    "A trip must be assigned before the vehicle departs."
            );
        }

        queue.setDepartureTime(LocalTime.now());
        queue.setQueueStatus(QueueStatus.DEPARTED);

        // Do not set VehicleStatus.IN_USE here.
        // TripServiceImpl.startTrip() handles that transition.

        return vehicleQueueRepository.save(queue);
    }

    // ==========================================
    // REMOVE VEHICLE FROM QUEUE
    // ==========================================

    @Override
    public void removeFromQueue(Long queueId) {

        VehicleQueue queue = getExistingQueue(queueId);

        if (queue.getQueueStatus() == QueueStatus.DEPARTED) {
            throw new IllegalStateException(
                    "A departed vehicle cannot be removed."
            );
        }

        if (queue.getQueueStatus() == QueueStatus.CANCELLED) {
            throw new IllegalStateException(
                    "This queue has already been cancelled."
            );
        }

        if (queue.getTrip() != null) {
            throw new IllegalStateException(
                    "A vehicle assigned to a trip cannot be removed."
            );
        }

        queue.setQueueStatus(QueueStatus.CANCELLED);
        queue.setDeletedAt(LocalDateTime.now());

        vehicleQueueRepository.save(queue);
    }

    private String getDepartureLocation(QueueDirection direction) {
        if (direction == QueueDirection.MANDALAY_TO_PYIN_OO_LWIN) {
            return "MANDALAY";
        }

        if (direction == QueueDirection.PYIN_OO_LWIN_TO_MANDALAY) {
            return "PYIN_OO_LWIN";
        }

        throw new IllegalArgumentException("Invalid queue direction.");
    }

    // ==========================================
    // FIND EXISTING QUEUE
    // ==========================================

    private VehicleQueue getExistingQueue(Long queueId) {

        if (queueId == null) {
            throw new IllegalArgumentException(
                    "Queue ID is required."
            );
        }

        VehicleQueue queue = vehicleQueueRepository.findById(queueId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Queue not found.")
                );

        if (queue.getDeletedAt() != null) {
            throw new IllegalArgumentException(
                    "Queue not found."
            );
        }

        return queue;
    }
}