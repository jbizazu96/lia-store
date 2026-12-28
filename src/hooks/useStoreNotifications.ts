"use client";

import {useCallback, useEffect, useState} from "react";
import {useCursorPages} from "@/hooks/useCursorPages";
import {notificationService} from "@/services/notification/notificationService";

export const STORE_NOTIFICATIONS_PAGE_SIZE = 15;
export type NotificationFilter = "all" | "unread";

/** Notifications for one filter, one page at a time, with the counts for both. */
export function useStoreNotifications(uid: string, filter: NotificationFilter) {
  const [counts, setCounts] = useState<Record<NotificationFilter, number> | null>(null);

  const fetchPage = useCallback(async (cursor?: {createdAt: Date; id: string}) => {
    const result = await notificationService.getNotifications(uid, {pageSize: STORE_NOTIFICATIONS_PAGE_SIZE, cursor, unreadOnly: filter === "unread"});
    return {items: result.notifications, nextCursor: result.hasMore ? result.nextCursor : null};
  }, [filter, uid]);
  const pages = useCursorPages(fetchPage);

  const refreshCounts = useCallback(async () => {
    try {
      const [all, unread] = await Promise.all([notificationService.getTotalCount(uid), notificationService.getUnreadCount(uid)]);
      setCounts({all, unread});
    } catch (error) {
      console.error("Unable to count notifications:", error);
    }
  }, [uid]);

  useEffect(() => {
    queueMicrotask(() => void refreshCounts());
  }, [refreshCounts]);

  return {...pages, counts, refreshCounts};
}
