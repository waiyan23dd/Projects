package com.transport_management.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.transport_management.entity.base.BaseEntity;
import com.transport_management.enums.TripStatus;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "trips")
public class Trip extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "trip_id")
    private Long tripId;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @OneToMany(mappedBy = "trip", fetch = FetchType.LAZY)
    private List<Booking> bookings = new ArrayList<>();
    
    @Transient
    private Integer totalPassengers = 0;

    // Owning side of VehicleQueue relationship.
    @NotNull
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "vehicle_queue_id",
        unique = true,
        nullable = false
    )
    private VehicleQueue vehicleQueue;

    @NotNull
    @Column(name = "scheduled_departure_time", nullable = false)
    private LocalDateTime scheduledDepartureTime;

    @Column(name = "actual_departure_time")
    private LocalDateTime actualDepartureTime;

    @Column(name = "actual_arrival_time")
    private LocalDateTime actualArrivalTime;

    // To record and handle forgetting start_trip.
    @Column(name = "start_missed", nullable = false)
    private Boolean startMissed = false;

    @Column(name = "start_reported_at")
    private LocalDateTime startReportedAt;

    @Column(name = "start_note", columnDefinition = "TEXT")
    private String startNote;

    @DecimalMin("0.00")
    @Column(name = "driver_pay", precision = 12, scale = 2)
    private BigDecimal driverPay;

    @Enumerated(EnumType.STRING)
    @Column(name = "trip_status", nullable = false)
    private TripStatus tripStatus;

    @Column(columnDefinition = "TEXT")
    private String notes;
}