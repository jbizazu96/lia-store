import Link from "next/link";
import {Bell, CalendarClock, ChevronRight, CreditCard, FileText, Headphones, Package, PackageMinus, RotateCcw, Store, Truck, UserRound, UserX, type LucideIcon} from "lucide-react";
import type {AdminNotification} from "@/types/adminNotification";
import {formatRelativeTime} from "@/utils/formatRelativeTime";
import {formatOrderDate} from "@/utils/orderDisplay";

const TYPE_ICONS: Record<string, LucideIcon> = {
  application: Store, document: FileText, expiration: CalendarClock, customer: UserRound,
  product: Package, inventory: PackageMinus, payment: CreditCard, refund: RotateCcw,
};
/* These say more than the type, which is often just "account" or "customer". */
const SUBJECT_ICONS: Record<string, LucideIcon> = {
  "account-support": Headphones, order_support_request: Headphones, "account-deletion-request": UserX,
};

interface AdminNotificationRowProps {
  notification: Omit<AdminNotification, "createdAt"> & {createdAt: Date};
  isToday: boolean;
  /** The page it leads to, if there is one. */
  path: string | null;
  onRead: () => void;
}

export function AdminNotificationRow({notification, isToday, path, onRead}: AdminNotificationRowProps) {
  const {type, subject} = notification;
  const Icon = type === "application" && subject.type === "driver" ? Truck : SUBJECT_ICONS[subject.type ?? ""] ?? TYPE_ICONS[type] ?? Bell;
  const unread = !notification.read;
  /* Payment notifications are only sent when a payment or payout fails. */
  const urgent = type === "payment";
  const rowClass = `flex w-full items-start gap-3 p-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5 ${unread ? "bg-orange-50/60" : ""}`;
  const hoverClass = unread ? "hover:bg-orange-50" : "hover:bg-slate-50";

  const content = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${!unread ? "bg-slate-100 text-slate-500" : urgent ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"}`}>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`min-w-0 break-words text-sm text-slate-900 ${unread ? "font-semibold" : "font-medium"}`}>{notification.title}</span>
          {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-orange-600"><span className="sr-only">Unread</span></span>}
        </span>
        <span className="mt-0.5 block break-words text-sm text-slate-600">{notification.body}</span>
        <time dateTime={notification.createdAt.toISOString()} className="mt-1.5 block text-xs text-slate-500">{isToday ? formatRelativeTime(notification.createdAt) : formatOrderDate(notification.createdAt)}</time>
      </span>
    </>
  );

  if (path) {
    return (
      <li>
        <Link href={path} onClick={() => { if (unread) onRead(); }} className={`${rowClass} ${hoverClass}`}>
          {content}
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 self-center text-slate-400" />
        </Link>
      </li>
    );
  }
  return (
    <li>
      {unread
        ? <button type="button" title="Mark as read" onClick={onRead} className={`${rowClass} ${hoverClass}`}>{content}</button>
        : <div className={rowClass}>{content}</div>}
    </li>
  );
}
