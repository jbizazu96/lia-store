"use client";

import { useEffect, useState } from "react";
import {withoutSitePrefix} from "@/config/sites";
import {useRouter} from "next/navigation";
import { Bell, CheckCircle2, Trash2 } from "lucide-react";
import { BrandedLoader } from "@/components/ui/BrandedLoader";
import { useAuth } from "@/context/AuthContext";
import { notificationService } from "@/services/notification/notificationService";
import type { DriverNotification } from "@/types/driverWorkspace";

export default function DriverNotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<DriverNotification[] | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const { user } = useAuth();
  useEffect(() => {
    if (!user) {
      queueMicrotask(() => setNotifications([]));
      return;
    }

    return notificationService.listenForNotifications(
      user.uid,
      (items) => {setHasMore(items.length === 50); setNotifications(items.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        type: item.type,
        read: item.read,
        createdAt: item.createdAt.toISOString(),
        ...(item.deepLink ? { deepLink: item.deepLink } : {}),
      })));},
      () => setNotifications([]),
    );
  }, [user]);
  if (!notifications) return <BrandedLoader message="Loading notifications" />;
  const unread = notifications.filter((notification) => !notification.read).length;
  return <section className="mx-auto max-w-3xl"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-orange-600">DRIVER NOTIFICATIONS</p><h1 className="mt-1 text-3xl font-bold">Updates</h1></div>{notifications.length > 0 && user && <div className="flex flex-wrap gap-2">{unread > 0 && <button disabled={markingAll} onClick={() => {setMarkingAll(true); setNotifications((current) => current?.map((item) => ({...item, read: true})) ?? []); void notificationService.markAllAsRead(user.uid).finally(() => setMarkingAll(false));}} className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 disabled:opacity-50"><CheckCircle2 className="h-4 w-4" />{markingAll ? "Marking..." : "Mark all as read"}</button>}<button onClick={() => {setNotifications([]); void notificationService.clearAllNotifications(user.uid);}} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600"><Trash2 className="h-4 w-4" />Clear all</button></div>}</div>{notifications.length === 0 ? <div className="mt-6 rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-100"><Bell className="mx-auto h-9 w-9 text-orange-500" /><p className="mt-3 font-semibold">You&apos;re all caught up</p><p className="mt-1 text-sm text-slate-500">Driver approvals, Stripe updates, payments, and document reminders will appear here.</p></div> : <><div className="mt-6 space-y-3">{notifications.map((notification) => <button key={notification.id} onClick={() => {if (user && !notification.read) {setNotifications((current) => current?.map((item) => item.id === notification.id ? {...item, read: true} : item) ?? []); void notificationService.markAsRead(user.uid, notification.id);} if (notification.deepLink?.startsWith("/driver/")) router.push(withoutSitePrefix(notification.deepLink));}} className={`w-full cursor-pointer rounded-2xl p-4 text-left shadow-sm ring-1 transition ${notification.read ? "bg-white ring-slate-100" : "bg-orange-50 ring-orange-100"}`}><div className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" /><div><p className="font-semibold">{notification.title}</p><p className="mt-1 text-sm text-slate-600">{notification.body}</p>{notification.createdAt && <p className="mt-2 text-xs text-slate-400">{new Date(notification.createdAt).toLocaleString()}</p>}</div></div></button>)}</div>{hasMore && user && <button disabled={loadingMore} onClick={() => {const last = notifications.at(-1); if (!last?.createdAt) return; setLoadingMore(true); void notificationService.getNotifications(user.uid, {pageSize: 50, cursor: {createdAt: new Date(last.createdAt), id: last.id}}).then((page) => {setNotifications((current) => [...(current ?? []), ...page.notifications.map((item) => ({id: item.id, title: item.title, body: item.body, type: item.type, read: item.read, createdAt: item.createdAt.toISOString(), ...(item.deepLink ? {deepLink: item.deepLink} : {})}))]); setHasMore(page.hasMore);}).finally(() => setLoadingMore(false));}} className="mx-auto mt-5 block rounded-xl border border-slate-200 px-5 py-2 text-sm font-bold disabled:opacity-50">{loadingMore ? "Loading…" : "Load older notifications"}</button>}</>}</section>;
}
