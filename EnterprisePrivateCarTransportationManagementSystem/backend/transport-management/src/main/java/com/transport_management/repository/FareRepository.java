package com.transport_management.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.transport_management.entity.Fare;
import com.transport_management.enums.QueueDirection;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FareRepository extends JpaRepository<Fare, Long> {

    List<Fare> findAllByDirectionAndDeletedAtIsNull(
            QueueDirection direction
    );

    List<Fare> findAllByDeletedAtIsNull();

    Optional<Fare> findFirstByDirectionAndActiveTrueAndEffectiveFromLessThanEqualAndDeletedAtIsNullOrderByEffectiveFromDesc(
            QueueDirection direction,
            LocalDate travelDate
    );

    List<Fare> findAllByDirectionAndActiveTrueAndEffectiveFromLessThanEqualAndDeletedAtIsNullOrderByEffectiveFromDesc(
            QueueDirection direction,
            LocalDate travelDate
    );

    Optional<Fare> findByFareIdAndDeletedAtIsNull(Long fareId);
}