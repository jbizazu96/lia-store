import {groupCallables} from "../groupCallables";
import {
  deactivateNotificationDevice,
  getNotificationDeviceStatus,
  registerNotificationDevice,
  sendTestNotification,
} from "../notificationDevice";

export const notificationDevice = groupCallables({
  deactivateNotificationDevice,
  getNotificationDeviceStatus,
  registerNotificationDevice,
  sendTestNotification,
});
