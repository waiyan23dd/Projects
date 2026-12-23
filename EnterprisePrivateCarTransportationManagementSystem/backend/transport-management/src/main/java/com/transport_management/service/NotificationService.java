package com.transport_management.service;

import com.transport_management.entity.Notification;
import com.transport_management.enums.NotificationType;

import java.util.List;

public interface NotificationService {

    Notification createNotification(
            Long userId,
            String title,
            String message,
            NotificationType notificationType,
            Long referenceId
    );

    List<Notification> getMyNotifications();

    Long getUnreadCount();

    Notification markAsRead(Long notificationId);

    void markAllAsRead();

}