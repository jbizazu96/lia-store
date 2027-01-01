import {BellRing, CircleDollarSign, Clock, FileCheck, History, IdCard, Percent, SearchCheck, ShieldAlert, Truck, type LucideIcon} from "lucide-react";

export interface AdminSettingsPage {
  name: string;
  note: string;
  path: string;
  icon: LucideIcon;
  masterOnly?: boolean;
}

/** The pages under /settings, for Platform settings and the search at the top. */
export const ADMIN_SETTINGS_PAGES: {title: string; links: AdminSettingsPage[]}[] = [
  {title: "Money", links: [
    {name: "Customer prices", note: "Delivery, service and pickup fees", path: "customer-pricing", icon: CircleDollarSign},
    {name: "Store commission", note: "What LIA keeps from each store’s sales", path: "commissions", icon: Percent},
    {name: "Driver pay", note: "What LIA keeps from delivery fees", path: "driver-payout", icon: Truck},
  ]},
  {title: "System", links: [
    {name: "Alerts on this device", note: "Get admin notifications here", path: "notifications", icon: BellRing},
    {name: "Store and product search", note: "Refresh what customers can find", path: "catalog-search", icon: SearchCheck},
    {name: "Activity log", note: "What each admin changed, and when", path: "audit-logs", icon: History, masterOnly: true},
  ]},
  {title: "New stores and drivers", links: [
    {name: "Store requirements", note: "What a store needs to join", path: "store-applications", icon: FileCheck},
    {name: "Driver requirements", note: "What a driver needs to join", path: "driver-applications", icon: IdCard},
  ]},
  {title: "Orders", links: [
    {name: "Order times", note: "Estimates, scheduled orders and reminders", path: "order-delivery", icon: Clock},
    {name: "Emergency controls", note: "Pause checkout or payouts", path: "operations", icon: ShieldAlert},
  ]},
];
