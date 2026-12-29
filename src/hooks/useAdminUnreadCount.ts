import {useEffect, useState} from "react";
import {adminNotificationClientService} from "@/services/admin/adminNotificationClientService";
import {listenForNotificationMutations} from "@/services/notification/notificationSync";

/**
 * Admin notifications are readable only through protected functions, so the
 * count refreshes when the administrator returns to the page.
 */
export function useAdminUnreadCount(): number {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const load = () => {
      if (document.visibilityState !== "visible") return;
      void adminNotificationClientService.getNotifications()
        .then((result) => setUnreadCount(result.unreadCount))
        .catch((error) => console.error("Failed to count admin notifications:", error));
    };

    load();
    document.addEventListener("visibilitychange", load);
    window.addEventListener("focus", load);
    return () => {
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("focus", load);
    };
  }, []);

  useEffect(() => listenForNotificationMutations("admin", (mutation) => {
    setUnreadCount((current) => mutation.action === "read-one" ? Math.max(0, current - 1) : 0);
  }), []);

  return unreadCount;
}
