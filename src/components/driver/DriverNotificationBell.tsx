"use client";
/* eslint-disable react-hooks/set-state-in-effect -- authentication changes intentionally clear owner-scoped notifications */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { notificationService } from "@/services/notification/notificationService";
import type { DriverNotification } from "@/types/driverWorkspace";
import {withoutSitePrefix} from "@/config/sites";
import {listenForNotificationMutations} from "@/services/notification/notificationSync";
import {useRouter} from "next/navigation";

export function DriverNotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<DriverNotification[]>([]);
  const reference = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    /* People can read their own notifications and mark them as read. */
    return notificationService.listenForNotifications(
      user.uid,
      (items) => setNotifications(items.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        type: item.type,
        read: item.read,
        createdAt: item.createdAt.toISOString(),
        ...(item.deepLink ? { deepLink: item.deepLink } : {}),
      }))),
      () => setNotifications([]),
    );
  }, [user]);
  useEffect(() => listenForNotificationMutations("user", (mutation) => {
    setNotifications((current) => mutation.action === "read-one"
      ? current.map((item) => item.id === mutation.notificationId ? {...item, read: true} : item)
      : mutation.action === "clear-all"
        ? []
        : current.map((item) => ({...item, read: true})));
  }), []);
  useEffect(() => { const close = (event: MouseEvent) => { if (reference.current && !reference.current.contains(event.target as Node)) setOpen(false); }; const scroll = () => setOpen(false); document.addEventListener("mousedown", close); window.addEventListener("scroll", scroll, true); return () => { document.removeEventListener("mousedown", close); window.removeEventListener("scroll", scroll, true); }; }, []);
  const unread = notifications.filter((notification) => !notification.read);
  return <div ref={reference} className="relative"><button onClick={() => setOpen((value) => !value)} className="relative rounded-xl p-2 text-slate-700 hover:bg-orange-50" aria-label="Open notifications"><Bell className="h-5 w-5" />{unread.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">{unread.length > 9 ? "9+" : unread.length}</span>}</button>{open && <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl"><div className="flex items-center justify-between border-b border-slate-100 p-3"><p className="font-bold">Notifications</p><Link onClick={() => setOpen(false)} href="/notifications" className="text-xs font-bold text-orange-600">View all</Link></div>{unread.length === 0 ? <p className="p-5 text-center text-sm text-slate-500">You&apos;re all caught up.</p> : <div>{unread.slice(0, 4).map((notification) => <button key={notification.id} onClick={() => {setNotifications((current) => current.map((item) => item.id === notification.id ? {...item, read: true} : item)); if (user) void notificationService.markAsRead(user.uid, notification.id); setOpen(false); if (notification.deepLink?.startsWith("/driver/")) router.push(withoutSitePrefix(notification.deepLink));}} className="block w-full cursor-pointer border-b border-slate-100 p-3 text-left hover:bg-orange-50"><p className="text-sm font-semibold">{notification.title}</p><p className="mt-1 line-clamp-2 text-xs text-slate-500">{notification.body}</p></button>)}</div>}</div>}</div>;
}
