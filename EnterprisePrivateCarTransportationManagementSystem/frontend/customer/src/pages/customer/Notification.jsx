import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";

import axiosClient from "../../api/axioClient";
import "./../../assets/css/notification.css";

export default function Notification() {

    const { t } = useTranslation();
    const navigate = useNavigate();

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);
    const [lastNotificationId, setLastNotificationId] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);

    const itemsPerPage = 5;

    const totalPages = Math.ceil(notifications.length / itemsPerPage);

    const startIndex = (currentPage - 1) * itemsPerPage;

    const currentNotifications = notifications.slice(
        startIndex,
        startIndex + itemsPerPage
    );
    // GET NOTIFICATIONS
    const fetchNotifications = async () => {
        try {
            const response = await axiosClient.get(
                "/notifications/my-notifications"
            );

            setNotifications(response.data || []);

        } catch (error) {
            console.error("Failed to fetch notifications:", error);
            toast.error(t("Failed to load notifications."));
        } finally {
            setLoading(false);
        }
    };

    // GET UNREAD COUNT
    const fetchUnreadCount = async () => {
        try {
            const response = await axiosClient.get(
                "/notifications/unread-count"
            );

            setUnreadCount(Number(response.data) || 0);

        } catch (error) {
            console.error("Failed to fetch unread count:", error);
        }
    };
    // const checkNewNotifications = async () => {
    //     try {
    //         const response = await axiosClient.get(
    //             "/notifications/my-notifications"
    //         );

    //         const latestNotifications = response.data || [];

    //         if (latestNotifications.length === 0) return;

    //         const latestNotification = latestNotifications[0];

    //         // First check: save the latest notification ID
    //         if (lastNotificationId === null) {
    //             setLastNotificationId(latestNotification.notificationId);
    //             return;
    //         }

    //         // Check whether a new notification has arrived
    //         if (
    //             latestNotification.notificationId !== lastNotificationId
    //         ) {
    //             setLastNotificationId(latestNotification.notificationId);

    //             toast.info(
    //                 <div className="d-flex align-items-start gap-2">
    //                     <i className="bi bi-bell-fill fs-4"></i>

    //                     <div>
    //                         <strong>{latestNotification.title}</strong>
    //                         <div>{latestNotification.message}</div>
    //                     </div>
    //                 </div>,
    //                 {
    //                     position: "top-right",
    //                     autoClose: 5000,
    //                     onClick: () => navigate("/notifications")
    //                 }
    //             );

    //             // Update notification list
    //             setNotifications(latestNotifications);

    //             // Update unread count
    //             fetchUnreadCount();
    //         }

    //     } catch (error) {
    //         console.error("Failed to check new notifications:", error);
    //     }
    // };
    //  useEffect(() => {
    //     const interval = setInterval(() => {
    //         checkNewNotifications();
    //     }, 5000);

    //     return () => clearInterval(interval);
    // }, [lastNotificationId]);
    useEffect(() => {
        fetchNotifications();
        fetchUnreadCount();
    }, []);

    // MARK ONE AS READ
    const handleMarkAsRead = async (notificationId) => {
        try {
            await axiosClient.put(
                `/notifications/${notificationId}/read`
            );

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.notificationId === notificationId
                        ? { ...notification, isRead: true }
                        : notification
                )
            );

            setUnreadCount((previous) => Math.max(0, previous - 1));

            window.dispatchEvent(new Event("notifications-updated"));

        } catch (error) {
            console.error("Failed to mark notification as read:", error);
            toast.error(t("Failed to update notification."));
        }
    };  

    // MARK ALL AS READ
    const handleMarkAllAsRead = async () => {
        try {
            await axiosClient.put("/notifications/read-all");

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    isRead: true
                }))
            );

            setUnreadCount(0);

            window.dispatchEvent(new Event("notifications-updated"));

            toast.success(t("All notifications marked as read."));

        } catch (error) {
            console.error("Failed to mark all as read:", error);
            toast.error(t("Failed to update notifications."));
        }
    };

    // REFRESH
    const handleRefresh = () => {
        setLoading(true);
        fetchNotifications();
        fetchUnreadCount();
    };

    // ICON BY NOTIFICATION TYPE
    const getNotificationIcon = (type) => {
        switch (type) {
            case "BOOKING":
                return "bi-calendar-check";

            case "PAYMENT":
                return "bi-credit-card";

            case "TRIP":
                return "bi-car-front";

            default:
                return "bi-bell";
        }
    };

    // COLOR BY NOTIFICATION TYPE
    const getNotificationColor = (type) => {
        switch (type) {
            case "BOOKING":
                return "booking";

            case "PAYMENT":
                return "payment";

            case "TRIP":
                return "trip";

            default:
                return "default";
        }
    };

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // NOTIFICATION CLICK
    const handleNotificationClick = async (notification) => {

        if (!notification.isRead) {
            await handleMarkAsRead(notification.notificationId);
        }

        // Navigate based on notification type
        if (notification.notificationType === "BOOKING") {
            navigate("/my-bookings");
        } else if (notification.notificationType === "PAYMENT") {
            navigate("/payment-history");
        } else if (notification.notificationType === "TRIP") {
            navigate("/my-bookings");
        }
    };

    return (
        <div className="notification-page">

            <div className="notification-container">

                {/* HEADER */}
                <div className="notification-header">

                    <div>
                        <h2>
                            <i className="bi bi-bell me-2"></i>
                            {t("Notifications")}
                        </h2>

                        <p>
                            {t("Stay updated with your booking and trip activities.")}
                        </p>
                    </div>

                    <div className="notification-header-actions">

                        <span className="unread-count">
                            {unreadCount} {t("Unread")}
                        </span>

                        <button
                            className="notification-refresh-btn"
                            onClick={handleRefresh}
                            title={t("Refresh")}
                        >
                            <i className="bi bi-arrow-clockwise"></i>
                        </button>

                        {unreadCount > 0 && (
                            <button
                                className="mark-all-btn"
                                onClick={handleMarkAllAsRead}
                            >
                                <i className="bi bi-check2-all"></i>
                                {t("Mark all as read")}
                            </button>
                        )}

                    </div>

                </div>

                {/* NOTIFICATION LIST */}
                <div className="notification-list">

                    {loading ? (

                        <div className="notification-loading">
                            <div className="spinner-border text-success"></div>
                            <p>{t("Loading notifications...")}</p>
                        </div>

                    ) : notifications.length === 0 ? (

                        <div className="notification-empty">

                            <div className="empty-icon">
                                <i className="bi bi-bell-slash"></i>
                            </div>

                            <h4>{t("No notifications yet")}</h4>

                            <p>
                                {t("You will see updates about your bookings, payments and trips here.")}
                            </p>

                        </div>

                    ) : (

                        currentNotifications.map((notification) => (

                            <div
                                key={notification.notificationId}
                                className={`notification-item ${
                                    !notification.isRead ? "unread" : ""
                                }`}
                                onClick={() =>
                                    handleNotificationClick(notification)
                                }
                            >

                                {/* ICON */}
                                <div
                                    className={`notification-icon ${getNotificationColor(
                                        notification.notificationType
                                    )}`}
                                >
                                    <i
                                        className={`bi ${getNotificationIcon(
                                            notification.notificationType
                                        )}`}
                                    ></i>
                                </div>

                                {/* CONTENT */}
                                <div className="notification-content">

                                    <div className="notification-title-row">

                                        <h5>{notification.title}</h5>

                                        {!notification.isRead && (
                                            <span className="unread-dot"></span>
                                        )}

                                    </div>

                                    <p>{notification.message}</p>

                                    <span className="notification-date">
                                        <i className="bi bi-clock me-1"></i>
                                        {formatDate(notification.createdAt)}
                                    </span>

                                </div>

                                {/* ACTION */}
                                {!notification.isRead && (
                                    <button
                                        className="mark-read-btn"
                                        title={t("Mark as read")}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            handleMarkAsRead(
                                                notification.notificationId
                                            );
                                        }}
                                    >
                                        <i className="bi bi-check2"></i>
                                    </button>
                                )}

                            </div>

                        ))

                    )}

                </div>
                {/* PAGINATION */}
                {!loading && notifications.length > itemsPerPage && (
                    <div className="notification-pagination">

                        <span className="pagination-info">
                            {t("Showing")} {startIndex + 1} -{" "}
                            {Math.min(startIndex + itemsPerPage, notifications.length)}{" "}
                            {t("of")} {notifications.length}
                        </span>

                        <div className="pagination-buttons">

                            <button
                                className="pagination-btn"
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage((prev) => prev - 1)}
                            >
                                <i className="bi bi-chevron-left"></i>
                            </button>

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map((page) => (
                                <button
                                    key={page}
                                    className={`pagination-btn ${
                                        currentPage === page ? "active" : ""
                                    }`}
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                className="pagination-btn"
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage((prev) => prev + 1)}
                            >
                                <i className="bi bi-chevron-right"></i>
                            </button>

                        </div>
                    </div>
                )}
            </div>

        </div>
    );
}