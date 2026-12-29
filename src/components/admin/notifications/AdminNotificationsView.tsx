"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {Bell, CheckCheck, Settings, Trash2} from "lucide-react";
import {AdminNotificationRow} from "@/components/admin/notifications/AdminNotificationRow";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useListBatches} from "@/hooks/useListBatches";
import {adminNotificationClientService} from "@/services/admin/adminNotificationClientService";
import {adminNotificationPath} from "@/utils/adminNotifications";
import {listPage} from "@/utils/listPage";
import {groupByDay} from "@/utils/notificationDays";

const PAGE_SIZE = 15;
const actionButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors disabled:opacity-50 ${focusRing}`;

export function AdminNotificationsView() {
  const access = useAdminAccess();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const [filter, setFilter] = useState("all");
  const [requestedPage, setRequestedPage] = useState(1);
  const [unread, setUnread] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const topRef = useRef<HTMLDivElement>(null);

  const {items, setItems, loading, failed, hasMore, loadMore, reload} = useListBatches(useCallback(async (cursor?: string) => {
    const result = await adminNotificationClientService.getNotifications(cursor);
    setUnread(result.unreadCount);
    return {items: result.notifications, nextCursor: result.nextCursor};
  }, []));

  const unreadOnly = filter === "unread";
  const shown = unreadOnly ? items.filter(({read}) => !read) : items;
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  /* Unread ones can sit among older notifications, so look further back until this page is full. */
  const lookingBack = unreadOnly && hasMore && !failed && shown.length < Math.min(unread, requestedPage * PAGE_SIZE);
  const total = unreadOnly ? Math.max(unread, shown.length) : hasMore ? null : shown.length;
  const hasNext = current.hasNext || (hasMore && (!unreadOnly || shown.length < unread));

  const latest = useRef({loadMore, reload, page: requestedPage});
  useEffect(() => {
    latest.current = {loadMore, reload, page: requestedPage};
  });

  useEffect(() => {
    if (lookingBack && !loading) queueMicrotask(() => void latest.current.loadMore());
  }, [loading, lookingBack]);

  /* Show new notifications on return, unless that would lose the reader's place. */
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && latest.current.page === 1) void latest.current.reload();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const goToPage = async (page: number) => {
    if (!unreadOnly && page * PAGE_SIZE > shown.length && hasMore && !await loadMore()) return;
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const markRead = async (id: string) => {
    try {
      await adminNotificationClientService.markRead(id);
      setItems((list) => list.map((item) => item.id === id ? {...item, read: true} : item));
      setUnread((count) => Math.max(0, count - 1));
    } catch (error) {
      console.error("Failed to mark a notification as read:", error);
      setActionError("The notification could not be marked as read. Please try again.");
    }
  };

  const run = async (change: () => Promise<void>, failure: string, success: string) => {
    setBusy(true);
    setActionError("");
    try {
      await change();
      showSuccess(success);
    } catch (error) {
      console.error(failure, error);
      setActionError(failure);
    }
    setRequestedPage(1);
    await reload();
    setBusy(false);
  };

  const markAllRead = () => run(
    async () => { await adminNotificationClientService.markAllRead(); },
    "Some notifications could not be marked as read. Please try again.",
    "All notifications marked as read.",
  );

  const clearAll = async () => {
    if (!await confirm({title: "Clear all notifications?", message: "All your admin notifications will be permanently removed. Other administrators keep theirs.", confirmLabel: "Clear all", cancelLabel: "Keep notifications", destructive: true})) return;
    await run(
      async () => {
        /* The server removes a few hundred at a time. */
        while ((await adminNotificationClientService.clear()).hasMore);
      },
      "Some notifications could not be cleared. Please try again.",
      "All notifications cleared.",
    );
  };

  if (loading && items.length === 0 && !busy) return <PageContentSkeleton />;

  return (
    <div ref={topRef} className="mx-auto max-w-4xl scroll-mt-20 space-y-5 md:scroll-mt-8">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Notifications</h1>
          {!failed && <p className="mt-1 text-sm text-slate-500">{unread > 0 ? `${unread.toLocaleString("en-US")} unread` : "You’re all caught up"}</p>}
        </div>
        {items.length > 0 && (
          <div className="order-last flex w-full gap-2 lg:order-none lg:w-auto">
            {unread > 0 && <button type="button" disabled={busy} onClick={() => void markAllRead()} className={`${actionButton} flex-1 whitespace-nowrap hover:bg-slate-50 lg:flex-none`}><CheckCheck aria-hidden="true" className="h-4 w-4" /> Mark all read</button>}
            <button type="button" disabled={busy} onClick={() => void clearAll()} className={`${actionButton} flex-1 whitespace-nowrap hover:border-red-200 hover:bg-red-50 hover:text-red-700 lg:flex-none`}><Trash2 aria-hidden="true" className="h-4 w-4" /> Clear all</button>
          </div>
        )}
        {access.can("settings") && <Link href="/admin/settings/notifications" aria-label="Notification settings" title="Notification settings" className={`${actionButton} w-11 shrink-0 !px-0 hover:bg-slate-50`}><Settings aria-hidden="true" className="h-4 w-4" /></Link>}
      </header>

      <FilterTabs
        label="Filter notifications"
        tabs={[{value: "all", label: "All"}, {value: "unread", label: "Unread", count: unread, color: "bg-orange-100 text-orange-800"}]}
        value={filter}
        onChange={(value) => {
          setFilter(value);
          setRequestedPage(1);
        }}
      />

      {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{actionError}</p>}
      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          <p>{items.length > 0 ? "Older notifications didn’t load." : "Notifications didn’t load."}</p>
          <button type="button" disabled={loading} onClick={() => void (items.length > 0 && hasMore ? loadMore() : reload())} className={`h-11 rounded-xl bg-white px-4 font-semibold hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}

      {current.items.length > 0 ? (
        <div aria-busy={loading} className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {groupByDay(current.items.map((item) => ({...item, createdAt: new Date(item.createdAt)})), new Date()).map((day) => (
            <section key={day.label} aria-label={day.label}>
              <h2 className="mb-2 px-1 text-sm font-semibold text-slate-700">{day.label}</h2>
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                {day.items.map((notification) => (
                  <AdminNotificationRow
                    key={notification.id}
                    notification={notification}
                    isToday={day.label === "Today"}
                    path={adminNotificationPath(notification, access)}
                    onRead={() => void markRead(notification.id)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : loading || lookingBack ? <PageContentSkeleton cards={0} rows={5} /> : !failed && (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Bell aria-hidden="true" className="h-7 w-7" /></span>
          <h2 className="mt-4 font-semibold text-slate-900">{unreadOnly ? "Nothing unread" : "No notifications yet"}</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">{unreadOnly ? "New notifications will show up here." : "New applications, support requests, refunds and payment problems will show up here."}</p>
        </section>
      )}

      {current.items.length > 0 && (current.page > 1 || hasNext) && (
        <StorePagination
          label="Notification pages"
          page={current.page}
          pageSize={PAGE_SIZE}
          visibleCount={current.items.length}
          totalCount={total}
          hasNext={hasNext}
          disabled={loading || busy}
          onPrevious={() => void goToPage(current.page - 1)}
          onNext={() => void goToPage(current.page + 1)}
        />
      )}
    </div>
  );
}
