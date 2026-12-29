"use client";

import Link from "next/link";
import {BellRing, ChevronRight, CircleDollarSign, Clock, FileCheck, History, IdCard, Percent, SearchCheck, ShieldAlert, Truck, type LucideIcon} from "lucide-react";
import {SETTINGS_HREF} from "@/components/admin/settings/SettingsParts";
import {useAdminAccess} from "@/context/AdminAccessContext";

interface SettingsLink {
  name: string;
  note: string;
  path: string;
  icon: LucideIcon;
  masterOnly?: boolean;
}

const GROUPS: {title: string; links: SettingsLink[]}[] = [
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

export function AdminSettingsView() {
  const {isMaster} = useAdminAccess();
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Platform settings</h1>
        <p className="mt-1 text-sm text-slate-500">How LIA works for every store, driver and customer</p>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {GROUPS.map(({title, links}) => (
          <section key={title} aria-label={title} className="rounded-2xl border border-slate-200/80 bg-white p-2">
            <h2 className="px-3 pb-1 pt-3 text-base font-semibold text-slate-900">{title}</h2>
            <ul>
              {links.filter(({masterOnly}) => !masterOnly || isMaster).map(({name, note, path, icon: Icon}) => (
                <li key={path}>
                  <Link href={`${SETTINGS_HREF}/${path}`} className="group flex items-center gap-3 rounded-xl px-3 py-3 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-orange-500">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{name}</span>
                      <span className="mt-0.5 block text-sm text-slate-500">{note}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
