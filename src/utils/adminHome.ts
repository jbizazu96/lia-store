import {Headphones, CreditCard, MapPin, RotateCcw, Store, Truck, UserRoundX, type LucideIcon} from "lucide-react";
import type {AdminPermission} from "@/types/adminAccess";
import type {AdminHome, AdminWorkspaceOverview} from "@/types/adminWorkspace";

export interface AdminTodo {
  id: keyof AdminWorkspaceOverview["reviewQueue"];
  title: string;
  /** What is waiting, said for one or for many. */
  note: string;
  count: number;
  href: string;
  icon: LucideIcon;
  /** Money that should have moved and didn't. */
  urgent: boolean;
}

type Rule = Omit<AdminTodo, "note" | "count" | "urgent"> & {one: string; many: string; permission: AdminPermission; urgent?: boolean};

/* In the order they should be done: money first, then people waiting for an answer, then new accounts. */
const RULES: Rule[] = [
  {id: "failedTransfers", title: "Failed payouts", one: "A store or driver didn’t get their money", many: "Stores or drivers didn’t get their money", href: "/finance?status=failed", icon: CreditCard, permission: "finance", urgent: true},
  {id: "failedRefunds", title: "Failed refunds", one: "A customer didn’t get their money back", many: "Customers didn’t get their money back", href: "/finance?view=refunds&status=failed", icon: CreditCard, permission: "finance", urgent: true},
  {id: "refundClaims", title: "Refund claims", one: "A customer asks for their money back", many: "Customers ask for their money back", href: "/requests?type=refund", icon: RotateCcw, permission: "refunds"},
  {id: "supportRequests", title: "Support", one: "Someone is waiting for your answer", many: "People are waiting for your answer", href: "/requests?type=support", icon: Headphones, permission: "support"},
  {id: "areaRequests", title: "Order from farther away", one: "A customer asks to order from another area", many: "Customers ask to order from another area", href: "/customers", icon: MapPin, permission: "customers"},
  {id: "pendingStoreApplications", title: "New stores", one: "A store wants to join LIA", many: "Stores want to join LIA", href: "/store-applications?status=pending_review", icon: Store, permission: "stores"},
  {id: "pendingDriverApplications", title: "New drivers", one: "A driver wants to join LIA", many: "Drivers want to join LIA", href: "/driver-applications?status=pending_review", icon: Truck, permission: "drivers"},
  {id: "pendingDeletionRequests", title: "Account deletions", one: "Someone asks to delete their account", many: "People ask to delete their account", href: "/requests?type=deletion", icon: UserRoundX, permission: "deletion_requests"},
];

/** What waits for this administrator. Leaves out what is done, and what they can't open. */
export function adminTodos(queue: AdminWorkspaceOverview["reviewQueue"], can: (permission: AdminPermission) => boolean): AdminTodo[] {
  return RULES.filter(({id, permission}) => queue[id] > 0 && can(permission)).map(({id, title, one, many, href, icon, urgent = false}) => (
    {id, title, note: queue[id] === 1 ? one : many, count: queue[id], href, icon, urgent}
  ));
}

/** The steps an order goes through, as in Orders. */
export const ORDER_STEPS: Array<{status: keyof AdminHome["orders"]; label: string; note: string}> = [
  {status: "pending", label: "New", note: "Waiting for the store"},
  {status: "accepted", label: "Accepted", note: "The store said yes"},
  {status: "preparing", label: "Preparing", note: "Being packed or cooked"},
  {status: "ready_for_pickup", label: "Ready", note: "Waiting to be picked up"},
  {status: "out_for_delivery", label: "On the way", note: "With the driver"},
];

export function greeting(hour: number): string {
  if (hour >= 4 && hour < 12) return "Good morning";
  return hour >= 12 && hour < 18 ? "Good afternoon" : "Good evening";
}
