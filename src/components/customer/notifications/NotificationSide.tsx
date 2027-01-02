"use client";

import {useState} from "react";
import Image from "next/image";
import {useRouter} from "next/navigation";
import {Bell, Trash2} from "lucide-react";
import {CustomerPageState} from "@/components/customer/ui/CustomerPageState";
import {mainButton} from "@/components/customer/ui/Dialog";
import {NotificationDeals} from "@/components/customer/notifications/NotificationDeals";
import {StoreLogo} from "@/components/customer/search/StoreLogo";
import {SidePanel} from "@/components/customer/ui/SidePanel";
import {useAuth} from "@/context/AuthContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useCustomerAddress} from "@/context/CustomerAddressContext";
import {useNotificationStores} from "@/hooks/useNotificationStores";
import {usePages} from "@/hooks/usePages";
import {signInLink} from "@/services/auth/nextPage";
import {customerDestination, isCustomerPath} from "@/services/navigation/customerRoutes";
import {customerNotificationPath} from "@/services/notification/notificationDeepLink";
import {notificationService} from "@/services/notification/notificationService";
import type {Notification} from "@/services/notification/notificationTypes";
import type {Store} from "@/types/store";
import {notificationTime} from "../../../../shared/notification/notificationRow";

const PAGE_SIZE = 20;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-orange-600";
const action = `rounded-full px-3 py-1.5 text-sm font-semibold text-slate-900 transition hover:bg-stone-100 disabled:opacity-50 ${ring}`;

/* Where it leads, if it leads anywhere. */
function pathOf({deepLink, orderId}: Notification): string {
  const path = customerNotificationPath(deepLink, orderId);
  if (!path) return "";
  const pathname = path.split(/[?#]/)[0];
  return pathname !== "/notifications" && isCustomerPath(pathname) ? customerDestination(path) : "";
}

interface RowProps {
  notification: Notification;
  /* Undefined until it is known, null for news from LIA itself. */
  store?: Store | null;
  onOpen: () => void;
  onDelete: () => void;
}

function NotificationRow({notification, store, onOpen, onDelete}: RowProps) {
  const {title, body, read} = notification;
  const circle = "h-14 w-14";
  return (
    <li className="group relative border-b border-slate-200 transition hover:bg-stone-50">
      <button type="button" onClick={onOpen} className="flex w-full items-start gap-4 py-5 pl-5 pr-14 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-600">
        {store ? <StoreLogo store={store} className={circle} />
          : store === null ? <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white ${circle}`}><Image src="/brand/lia-logo-transparent-256.png" alt="" width={44} height={44} className="h-11 w-11 object-contain" /></span>
            : <span aria-hidden="true" className={`shrink-0 animate-pulse rounded-full bg-stone-100 ${circle}`} />}
        <span className="min-w-0 flex-1">
          <span className="block break-words text-[17px] font-bold leading-6 text-slate-900">{!read && <><span className="sr-only">New. </span><span aria-hidden="true" className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-orange-600 align-[1px]" /></>}{title}</span>
          <span className="mt-0.5 line-clamp-3 break-words text-[15px] leading-[22px] text-slate-800">{body}</span>
          <span className="mt-1.5 block text-sm text-slate-600">{notificationTime(notification.createdAt)}</span>
        </span>
      </button>
      {/* With a mouse, only on the one it is on. */}
      <button type="button" onClick={onDelete} aria-label={`Delete “${title}”`} className={`absolute right-2.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full text-red-600 transition hover:bg-red-50 hover:text-red-700 focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0 ${ring}`}><Trash2 className="h-[18px] w-[18px]" /></button>
    </li>
  );
}

function NotificationList({uid}: {uid: string}) {
  const router = useRouter();
  const {confirm} = useConfirmation();
  const list = usePages<Notification, {createdAt: Date; id: string}>(async (cursor) => {
    const page = await notificationService.getNotifications(uid, {pageSize: PAGE_SIZE, cursor});
    return {items: page.notifications, next: page.hasMore ? page.nextCursor : null};
  });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  /* Opening one doesn't wait for this; it then simply stays new. */
  const read = (notification: Notification) => {
    if (notification.read) return;
    list.change((items) => items.map((item) => item.id === notification.id ? {...item, read: true} : item));
    notificationService.markAsRead(uid, notification.id).catch((error) => console.warn("Unable to mark a notification as read:", error));
  };
  const run = async (change: () => Promise<void>, next: (items: Notification[]) => Notification[], failure: string) => {
    setBusy(true);
    setProblem("");
    try {
      await change();
      list.change(next);
    } catch (error) {
      console.error(failure, error);
      setProblem(failure);
    }
    setBusy(false);
  };
  const readAll = () => run(() => notificationService.markAllAsRead(uid), (items) => items.map((item) => ({...item, read: true})), "They couldn't be marked as read. Please try again.");
  const remove = ({id}: Notification) => run(() => notificationService.deleteNotification(uid, id), (items) => items.filter((item) => item.id !== id), "It couldn't be deleted. Please try again.");
  const [cleared, setCleared] = useState(false);
  const removeAll = async () => {
    if (!await confirm({title: "Delete all notifications?", message: "This can't be undone. Your orders stay.", confirmLabel: "Delete all", cancelLabel: "Keep them", destructive: true})) return;
    await run(async () => {
      await notificationService.clearAllNotifications(uid);
      setCleared(true);
    }, () => [], "Some couldn't be deleted. Please try again.");
  };

  const {items} = list;
  const stores = useNotificationStores((items ?? []).map(pathOf));
  if (!items) {
    if (list.failed) return <CustomerPageState kind="error" title="Your notifications didn't load" description="Check your internet, then try again." action={{label: "Try again", onClick: () => void list.loadMore()}} compact />;
    return (
      <div role="status" aria-label="Loading your notifications" className="animate-pulse space-y-8 px-5 pt-6">
        {Array.from({length: 5}, (_, index) => <div key={index} className="flex gap-3.5"><div className="h-14 w-14 rounded-full bg-stone-100" /><div className="flex-1 space-y-2 pt-1"><div className="h-4 w-2/3 rounded bg-stone-100" /><div className="h-3.5 w-full rounded bg-stone-100" /></div></div>)}
      </div>
    );
  }
  const hasMore = list.hasMore && !cleared;
  if (items.length === 0 && !hasMore) return (
    <>
      <CustomerPageState kind="empty" icon={Bell} title="No notifications" description="News about your orders will show here." compact />
      <NotificationDeals />
    </>
  );

  return (
    <>
      <div className="absolute right-4 top-4 flex gap-1">
        {items.some((item) => !item.read) && <button type="button" disabled={busy} onClick={() => void readAll()} className={action}>Mark all as read</button>}
        <button type="button" disabled={busy} onClick={() => void removeAll()} className={action}>Delete all</button>
      </div>
      {problem && <p role="alert" className="border-b border-slate-200 bg-red-50 px-5 py-3 text-sm font-medium text-red-800">{problem}</p>}
      <ul>
        {items.map((notification) => {
          const path = pathOf(notification);
          return (
            <NotificationRow
              key={notification.id}
              notification={notification}
              store={path ? stores[path] : null}
              onOpen={() => {
                read(notification);
                if (path) router.push(path);
              }}
              onDelete={() => void remove(notification)}
            />
          );
        })}
      </ul>
      {hasMore ? (
        <div className="shrink-0 border-b border-slate-200 py-7 text-center">
          {list.failed && !list.loading && <p role="alert" className="mb-3 text-sm text-slate-600">The older ones didn&apos;t load. Check your internet, then try again.</p>}
          <button type="button" disabled={list.loading} onClick={() => void list.loadMore()} className={`h-11 rounded-full bg-stone-100 px-6 text-sm font-semibold transition hover:bg-stone-200 disabled:opacity-50 ${ring}`}>{list.loading ? "Loading…" : list.failed ? "Try again" : "Show older ones"}</button>
        </div>
      ) : <p className="shrink-0 border-b border-slate-200 bg-stone-100 px-5 py-9 text-center font-bold text-slate-600">You&apos;re all caught up</p>}
      <NotificationDeals />
    </>
  );
}

/** What LIA told someone, at the side of the page, once the bell is pressed. */
export function NotificationSide() {
  const router = useRouter();
  const {user} = useAuth();
  const {name} = useCustomerAddress();
  const firstName = name.trim().split(/\s+/)[0];
  return (
    <SidePanel side="notifications" label="Notifications" closeLabel="Close the notifications" belowTop>
      <h2 className="shrink-0 truncate border-b border-slate-200 px-5 pb-4 pt-2 text-[28px] font-extrabold leading-9 tracking-tight">{firstName ? `Hello, ${firstName}` : "Hello"}</h2>
      {user ? <NotificationList key={user.uid} uid={user.uid} /> : (
        <div className="px-5 pt-5">
          <p className="text-[15px] leading-6 text-slate-600">Sign in to see news about your orders.</p>
          <button type="button" onClick={() => router.push(signInLink())} className={`${mainButton} mt-5 w-full`}>Sign in</button>
        </div>
      )}
      {!user && <NotificationDeals />}
    </SidePanel>
  );
}
