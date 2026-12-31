import {groupCallables} from "../groupCallables";
import {
  clearAdminNotifications,
  getAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "../adminNotifications";

export const adminNotifications = groupCallables({
  clearAdminNotifications,
  getAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
});
