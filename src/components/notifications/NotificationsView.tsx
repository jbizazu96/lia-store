"use client";

import {useEffect, useRef, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Bell, CheckCheck, Settings, Trash2} from "lucide-react";
import {StorePagination} from "@/components/store/StorePagination";
import {focusRing} from "@/components/store/StoreFormFields";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {STORE_NOTIFICATIONS_PAGE_SIZE, useStoreNotifications, type NotificationFilter} from "@/hooks/useStoreNotifications";
import {useUnreadNotifications} from "@/hooks/useUnreadNotifications";
import {withoutSitePrefix} from "@/config/sites";
import {toSafeLiaPath} from "@/services/notification/notificationDeepLink";
import {notificationService} from "@/services/notification/notificationService";
import type {Notification} from "@/services/notification/notificationTypes";
import {groupByDay} from "@/utils/notificationDays";
import {NotificationRow} from "./NotificationRow";

const actionButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors disabled:opacity-50 ${focusRing}`;

interface NotificationsViewProps {
  uid: string;
  title: string;
  /** What shows up here, while there is nothing. */
  emptyText: string;
  settingsHref?: string;
}

/** The notifications page of the store and driver sites. */
export function NotificationsView({uid, title, emptyText, settingsHref}: NotificationsViewProps) {
  const router = useRouter();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const topRef = useRef<HTMLDivElement>(null);
  const {items, setItems, page, hasNext, loading, failedPage, loadPage, counts, refreshCounts} = useStoreNotifications(uid, filter);
  const unread = counts?.unread ?? 0;

  /* A new one shows by itself on the first page. Each new number is looked at once. */
  const liveUnread = useUnreadNotifications();
  const seenUnread = useRef(0);
  useEffect(() => {
    if (counts === null || loading || busy || liveUnread === seenUnread.current) return;
    const isNew = liveUnread > counts.unread;
    seenUnread.current = liveUnread;
    if (!isNew) return;
    queueMicrotask(() => {
      if (page === 1) void loadPage(1);
      void refreshCounts();
    });
  }, [busy, counts, liveUnread, loadPage, loading, page, refreshCounts]);

  const changePage = async (targetPage: number) => {
    await loadPage(targetPage);
    topRef.current?.scrollIntoView({block: "start"});
  };

  /* Runs one change, then shows the list as it is now. */
  const run = async (change: () => Promise<void>, failure: string, success: string, nextPage: number) => {
    setBusy(true);
    setActionError("");
    try {
      await change();
      showSuccess(success);
    } catch (error) {
      console.error(failure, error);
      setActionError(failure);
    }
    await Promise.all([loadPage(nextPage), refreshCounts()]);
    setBusy(false);
  };

  const open = async (notification: Notification) => {
    if (!notification.read) {
      try {
        await notificationService.markAsRead(uid, notification.id);
        setItems((current) => current.map((item) => item.id === notification.id ? {...item, read: true} : item));
        void refreshCounts();
      } catch (error) {
        /* Still open it; it simply stays unread. */
        console.error("Unable to mark a notification as read:", error);
      }
    }
    const path = toSafeLiaPath(notification.deepLink);
    if (path) router.push(withoutSitePrefix(path));
  };

  const remove = async (notification: Notification) => {
    if (!await confirm({title: "Delete notification?", message: "This notification will be permanently removed.", confirmLabel: "Delete", cancelLabel: "Keep notification", destructive: true})) return;
    await run(() => notificationService.deleteNotification(uid, notification.id), "The notification could not be deleted. Please try again.", "Notification deleted.", page);
  };

  const clearAll = async () => {
    if (!await confirm({title: "Clear all notifications?", message: "All your notifications will be permanently removed.", confirmLabel: "Clear all", cancelLabel: "Keep notifications", destructive: true})) return;
    await run(() => notificationService.clearAllNotifications(uid), "Some notifications could not be cleared. Please try again.", "All notifications cleared.", 1);
  };

  const markAllRead = () => run(() => notificationService.markAllAsRead(uid), "Some notifications could not be marked as read. Please try again.", "All notifications marked as read.", 1);

  if (loading && items.length === 0 && counts === null) return <PageContentSkeleton />;

  const tabs: Array<{value: NotificationFilter; label: string}> = [{value: "all", label: "All"}, {value: "unread", label: "Unread"}];

  return (
    <div ref={topRef} className="mx-auto max-w-4xl scroll-mt-20 md:scroll-mt-8 space-y-5">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{unread > 0 ? `${unread.toLocaleString("en-US")} unread` : "You’re all caught up"}</p>
        </div>
        {(counts?.all ?? 0) > 0 && <div className="order-last flex w-full gap-2 sm:order-none sm:w-auto">
          {unread > 0 && <button type="button" disabled={busy} onClick={() => void markAllRead()} className={`${actionButton} flex-1 whitespace-nowrap hover:bg-slate-50 sm:flex-none`}><CheckCheck aria-hidden="true" className="h-4 w-4" /> Mark all read</button>}
          <button type="button" disabled={busy} onClick={() => void clearAll()} className={`${actionButton} flex-1 whitespace-nowrap hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:flex-none`}><Trash2 aria-hidden="true" className="h-4 w-4" /> Clear all</button>
        </div>}
        {settingsHref && <Link href={settingsHref} aria-label="Notification settings" title="Notification settings" className={`${actionButton} w-11 shrink-0 !px-0 hover:bg-slate-50`}><Settings aria-hidden="true" className="h-4 w-4" /></Link>}
      </header>

      <div role="group" aria-label="Filter notifications" className="flex gap-2">
        {tabs.map((tab) => {
          const selected = tab.value === filter;
          return (
            <button key={tab.value} type="button" aria-pressed={selected} onClick={() => setFilter(tab.value)} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${focusRing} ${selected ? "border-orange-600 bg-orange-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-800"}`}>
              {tab.label}
              {counts && <span className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums ${selected ? "bg-white text-orange-700" : "bg-slate-100 text-slate-600"}`}>{counts[tab.value].toLocaleString("en-US")}</span>}
            </button>
          );
        })}
      </div>

      {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{actionError}</p>}
      {failedPage !== null && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          <p>Notifications could not be loaded.</p>
          <button type="button" onClick={() => void changePage(failedPage)} className={`h-11 rounded-xl bg-white px-4 font-semibold hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}

      {items.length > 0 ? (
        <div aria-busy={loading} className={`space-y-5 transition-opacity ${loading ? "opacity-50" : ""}`}>
          {groupByDay(items, new Date()).map((day) => (
            <section key={day.label} aria-label={day.label}>
              <h3 className="mb-2 px-1 text-sm font-semibold text-slate-700">{day.label}</h3>
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                {day.items.map((notification) => <NotificationRow key={notification.id} notification={notification} isToday={day.label === "Today"} onOpen={() => void open(notification)} onDelete={() => void remove(notification)} />)}
              </ul>
            </section>
          ))}
        </div>
      ) : loading ? <PageContentSkeleton cards={0} rows={5} /> : failedPage === null && (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Bell aria-hidden="true" className="h-7 w-7" /></span>
          <h3 className="mt-4 font-semibold text-slate-900">{filter === "unread" ? "Nothing unread" : "No notifications yet"}</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">{filter === "unread" ? "New notifications will show up here." : emptyText}</p>
        </section>
      )}

      {items.length > 0 && (page > 1 || hasNext) && (
        <StorePagination
          label="Notification pages"
          page={page}
          pageSize={STORE_NOTIFICATIONS_PAGE_SIZE}
          visibleCount={items.length}
          totalCount={counts?.[filter] ?? null}
          hasNext={hasNext}
          disabled={loading || busy}
          onPrevious={() => void changePage(page - 1)}
          onNext={() => void changePage(page + 1)}
        />
      )}
    </div>
  );
}
