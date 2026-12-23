package com.transport_management.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.transport_management.entity.base.BaseEntity;
import com.transport_management.enums.QueueStatus;
import com.transport_management.enums.QueueDirection;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(
    name = "vehicle_queue",
    uniqueConstraints = {
        @UniqueConstraint(
            columnNames = {
                "queue_date",
                "queue_direction",
                "queue_number"
            }
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class VehicleQueue extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long queueId;

    // Many queue records can belong to one vehicle.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vehicle_id", nullable = false)
    private Vehicle vehicle;

    // Inverse side of Trip relationship.
    @JsonIgnore
    @OneToOne(mappedBy = "vehicleQueue", fetch = FetchType.LAZY)
    private Trip trip;

    @Column(name = "queue_number", nullable = false)
    private Integer queueNumber;

    @Column(name = "queue_date", nullable = false)
    private LocalDate queueDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "queue_direction", nullable = false)
    private QueueDirection queueDirection;

    private LocalTime arrivalTime;

    private LocalTime calledTime;

    private LocalTime departureTime;

    @Enumerated(EnumType.STRING)
    @Column(name = "queue_status", nullable = false)
    private QueueStatus queueStatus;
}