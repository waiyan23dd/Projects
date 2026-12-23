package com.transport_management.entity;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.transport_management.entity.base.BaseEntity;
import com.transport_management.enums.VehicleStatus;

import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "vehicles")
@Getter
@Setter
@NoArgsConstructor
public class Vehicle extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long vehicleId;

    @Column(unique = true, nullable = false)
    private String vehicleNumber;

    private String vehicleModel;

    private String vehicleType;

    private String color;

    @NotNull
    @Min(1)
    @Max(4)
    private Integer seatCapacity;

    private Integer manufactureYear;

    @Enumerated(EnumType.STRING)
    private VehicleStatus status;

    @Column(name = "image_url", length = 500)
    private String imageUrl;
    
    @OneToOne(mappedBy = "vehicle", fetch = FetchType.LAZY)
    private Driver driver;
    
    @Column(name = "current_location", nullable = false)
    private String currentLocation;

    // One Vehicle has many VehicleQueues
    @JsonIgnore
    @OneToMany(mappedBy = "vehicle", fetch = FetchType.LAZY)
    private List<VehicleQueue> vehicleQueues = new ArrayList<>();
}