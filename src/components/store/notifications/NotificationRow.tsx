import {Bell, CheckCircle2, Clock, Headphones, Package, RotateCcw, ShoppingBag, Trash2, Truck, Wallet, XCircle, type LucideIcon} from "lucide-react";
import type {Notification} from "@/services/notification/notificationTypes";
import {formatRelativeTime} from "@/utils/formatRelativeTime";
import {formatOrderDate} from "@/utils/orderDisplay";

/* Saved notifications name an icon, or only say what they are about. */
const ICONS: Record<string, LucideIcon> = {
  "shopping-bag": ShoppingBag, package: Package, "package-check": Package, truck: Truck,
  "check-circle": CheckCircle2, "x-circle": XCircle, clock: Clock,
  order: ShoppingBag, delivery: Truck, inventory: Package, product: Package,
  payment: Wallet, transfer: Wallet, refund: RotateCcw, support: Headphones,
};

interface NotificationRowProps {
  notification: Notification;
  isToday: boolean;
  onOpen: () => void;
  onDelete: () => void;
}

export function NotificationRow({notification, isToday, onOpen, onDelete}: NotificationRowProps) {
  const Icon = ICONS[notification.icon] ?? ICONS[notification.type] ?? Bell;
  const unread = !notification.read;

  return (
    <li className={`group flex items-start gap-1 pr-2 transition-colors sm:pr-3 ${unread ? "bg-orange-50/60 hover:bg-orange-50" : "hover:bg-slate-50"}`}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-start gap-3 p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${unread ? "bg-orange-100 text-orange-700" : "bg-slate-100 text-slate-500"}`}>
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
      </button>
      <button type="button" onClick={onDelete} aria-label={`Delete ${notification.title}`} className="mt-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 outline-none transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-orange-500">
        <Trash2 aria-hidden="true" className="h-4 w-4" />
      </button>
    </li>
  );
}
