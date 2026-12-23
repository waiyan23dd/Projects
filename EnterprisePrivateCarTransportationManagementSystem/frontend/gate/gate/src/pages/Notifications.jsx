import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectGateData } from "../selectors";
import { useTranslation } from "react-i18next";
import { Bell, CheckCheck } from "lucide-react";
import axiosClient from "../api/axiosClient";
import { loadNotifications } from "../reducers/notificationsReducer";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";

export default function Notifications() {
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const { notifications } = useSelector(selectGateData);

    const refresh = () => dispatch(loadNotifications());

    useEffect(() => {
        refresh();
    }, []);

    const mark = async (id) => {
        try {
            await axiosClient.put(`/notifications/${id}/read`);
            refresh();
        } catch (e) {
            alert(
                e.response?.data?.message ||
                "Unable to mark notification"
            );
        }
    };

    const all = async () => {
        try {
            await axiosClient.put("/notifications/read-all");
            refresh();
        } catch (e) {
            alert(
                e.response?.data?.message ||
                "Unable to update notifications"
            );
        }
    };

    return (
        <div>
            <PageHeader
                title="Notifications"
                description="Booking, payment and trip updates for gate staff"
                onRefresh={refresh}
                action={
                    <button
                        className="secondary-btn"
                        onClick={all}
                    >
                        <CheckCheck size={16} />
                        {t("Mark All Read")}
                    </button>
                }
            />

            <div className="notification-list">
                {notifications.map((n) => (
                    <article
                        className={`notification-card ${n.isRead ? "read" : ""}`}
                        key={n.notificationId}
                    >
                        <div className="notification-icon">
                            <Bell size={18} />
                        </div>

                        <div className="notification-content">
                            <div className="notification-title-row">
                                <h3>{n.title}</h3>
                                <StatusBadge status={n.notificationType} />
                            </div>

                            <p>{n.message}</p>

                            <small>
                                {n.createdAt
                                    ? new Date(n.createdAt).toLocaleString()
                                    : ""}
                            </small>
                        </div>

                        {!n.isRead && (
                            <button
                                className="secondary-btn small-btn"
                                onClick={() => mark(n.notificationId)}
                            >
                                {t("Mark as Read")}
                            </button>
                        )}
                    </article>
                ))}

                {!notifications.length && (
                    <div className="panel empty-cell">
                        {t("No notifications")}
                    </div>
                )}
            </div>
        </div>
    );
}