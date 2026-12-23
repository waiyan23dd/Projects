package com.transport_management.repository;

import com.transport_management.entity.Notification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findAllByUserUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(
            Long userId
    );

    Optional<Notification> findByNotificationIdAndUserUserIdAndDeletedAtIsNull(
            Long notificationId,
            Long userId
    );

    Long countByUserUserIdAndIsReadFalseAndDeletedAtIsNull(
            Long userId
    );

}