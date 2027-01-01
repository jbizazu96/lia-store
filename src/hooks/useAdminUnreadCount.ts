import {useEffect, useState} from "react";
import {adminNotificationClientService} from "@/services/admin/adminNotificationClientService";
import {listenForNotificationMutations} from "@/services/notification/notificationSync";

const CHECK_AGAIN_MS = 60_000;

/**
 * Admin notifications are readable only through protected functions, so the
 * count refreshes when the administrator returns to the page, at most once a minute.
 */
export function useAdminUnreadCount(): number {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let checkedAt = 0;
    const load = () => {
      if (document.visibilityState !== "visible" || Date.now() - checkedAt < CHECK_AGAIN_MS) return;
      checkedAt = Date.now();
      void adminNotificationClientService.countUnread()
        .then((result) => setUnreadCount(result.unreadCount))
        .catch((error) => {
          checkedAt = 0;
          console.error("Failed to count admin notifications:", error);
        });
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
