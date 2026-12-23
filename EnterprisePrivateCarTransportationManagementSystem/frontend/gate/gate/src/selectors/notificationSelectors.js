export const selectNotificationsState = (state) => state.gate.notifications;
export const selectNotifications = (state) => state.gate.notifications.notifications;
export const selectUnreadNotificationCount = (state) => (state.gate.notifications.notifications || []).filter((item) => !item.isRead).length;
