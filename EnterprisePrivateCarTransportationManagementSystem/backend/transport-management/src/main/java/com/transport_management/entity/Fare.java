package com.transport_management.entity;

import com.transport_management.entity.base.BaseEntity;
import com.transport_management.enums.QueueDirection;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "fares")
public class Fare extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "fare_id")
    private Long fareId;

    @Enumerated(EnumType.STRING)
    @Column(name = "direction", nullable = false)
    private QueueDirection direction;

    @Column(name = "whole_car_fare", precision = 12, scale = 2, nullable = false)
    private BigDecimal wholeCarFare;

    @Column(name = "price_per_passenger", precision = 12, scale = 2, nullable = false)
    private BigDecimal pricePerPassenger;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "effective_to")
    private LocalDate effectiveTo;

    @Column(name = "active", nullable = false)
    private Boolean active = true;
}