package com.transport_management.entity;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.transport_management.entity.base.BaseEntity;

import com.transport_management.enums.BookingFareType;
import com.transport_management.enums.BookingPaymentPolicy;
import com.transport_management.enums.BookingPaymentStatus;
import com.transport_management.enums.BookingSource;
import com.transport_management.enums.BookingStatus;
import com.transport_management.enums.QueueDirection;

import jakarta.persistence.*;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "bookings")
public class Booking extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "booking_id")
    private Long bookingId;

    @Column(name = "booking_number", unique = true, nullable = false)
    private String bookingNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id")
    private Trip trip;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "direction", nullable = false)
    private QueueDirection direction;

    @NotNull
    @Column(name = "travel_date", nullable = false)
    private LocalDate travelDate;

    @NotNull
    @Min(1)
    @Max(4)
    @Column(name = "passenger_count", nullable = false)
    private Integer passengerCount;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "fare_type", nullable = false)
    private BookingFareType fareType;

    // Calculated by BookingService; the client must not provide this value.
    @Column(name = "total_fare", precision = 12, scale = 2, nullable = false)
    private BigDecimal totalFare;

    @Enumerated(EnumType.STRING)
    @Column(name = "booking_source", nullable = false)
    private BookingSource bookingSource;

    @Enumerated(EnumType.STRING)
    @Column(name = "booking_status", nullable = false)
    private BookingStatus bookingStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_policy", nullable = false)
    private BookingPaymentPolicy paymentPolicy;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false)
    private BookingPaymentStatus paymentStatus;

    @Column(name = "special_request", columnDefinition = "TEXT")
    private String specialRequest;

    @OneToOne(
            mappedBy = "booking",
            cascade = CascadeType.ALL,
            orphanRemoval = true,
            fetch = FetchType.LAZY
    )
    @JsonManagedReference
    private BookingContact contact;
}