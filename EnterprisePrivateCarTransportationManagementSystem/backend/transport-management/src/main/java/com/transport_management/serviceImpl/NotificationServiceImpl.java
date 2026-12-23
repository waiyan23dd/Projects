package com.transport_management.serviceImpl;

import com.transport_management.entity.Notification;
import com.transport_management.entity.User;
import com.transport_management.enums.NotificationType;
import com.transport_management.repository.NotificationRepository;
import com.transport_management.repository.UserRepository;
import com.transport_management.service.NotificationService;

import jakarta.persistence.EntityNotFoundException;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    // =========================================
    // GET LOGGED-IN USER
    // =========================================

    private User getLoggedInUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("User is not authenticated.");
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new EntityNotFoundException("User not found.")
                );
    }

    // =========================================
    // CREATE NOTIFICATION
    // =========================================

    @Override
    public Notification createNotification(
            Long userId,
            String title,
            String message,
            NotificationType notificationType,
            Long referenceId
    ) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new EntityNotFoundException("User not found.")
                );

        Notification notification = new Notification();

        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setNotificationType(notificationType);
        notification.setReferenceId(referenceId);
        notification.setIsRead(false);

        return notificationRepository.save(notification);
    }

    // =========================================
    // GET MY NOTIFICATIONS
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Notification> getMyNotifications() {

        User loggedInUser = getLoggedInUser();

        return notificationRepository
                .findAllByUserUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(
                        loggedInUser.getUserId()
                );
    }

    // =========================================
    // GET UNREAD COUNT
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public Long getUnreadCount() {

        User loggedInUser = getLoggedInUser();

        return notificationRepository
                .countByUserUserIdAndIsReadFalseAndDeletedAtIsNull(
                        loggedInUser.getUserId()
                );
    }

    // =========================================
    // MARK AS READ
    // =========================================

    @Override
    public Notification markAsRead(Long notificationId) {

        User loggedInUser = getLoggedInUser();

        Notification notification = notificationRepository
                .findByNotificationIdAndUserUserIdAndDeletedAtIsNull(
                        notificationId,
                        loggedInUser.getUserId()
                )
                .orElseThrow(() ->
                        new EntityNotFoundException("Notification not found.")
                );

        notification.setIsRead(true);

        return notificationRepository.save(notification);
    }

    // =========================================
    // MARK ALL AS READ
    // =========================================

    @Override
    public void markAllAsRead() {

        User loggedInUser = getLoggedInUser();

        List<Notification> notifications = notificationRepository
                .findAllByUserUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(
                        loggedInUser.getUserId()
                );

        notifications.forEach(notification ->
                notification.setIsRead(true)
        );

        notificationRepository.saveAll(notifications);
    }
}