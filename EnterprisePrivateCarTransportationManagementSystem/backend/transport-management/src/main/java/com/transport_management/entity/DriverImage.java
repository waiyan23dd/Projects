package com.transport_management.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.transport_management.entity.base.BaseEntity;
import com.transport_management.enums.DriverImageType;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "driver_images")
public class DriverImage extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "driver_image_id")
    private Long driverImageId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "driver_id", nullable = false)
    private Driver driver;

    @Enumerated(EnumType.STRING)
    @Column(name = "image_type", nullable = false)
    private DriverImageType imageType;

    @Column(name = "image_url", nullable = false)
    private String imageUrl;
}