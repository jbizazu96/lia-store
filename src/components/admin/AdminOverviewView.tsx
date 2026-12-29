import Link from "next/link";
import {
  CheckCircle,
  ChevronRight,
  CreditCard,
  FileWarning,
  RotateCcw,
  ShoppingBag,
  Store,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type {AdminPermission} from "@/types/adminAccess";
import type {AdminWorkspaceOverview} from "@/types/adminWorkspace";

interface AdminOverviewViewProps {
  overview: AdminWorkspaceOverview;
  firstName: string;
  can: (permission: AdminPermission) => boolean;
}

interface OverviewRow {
  label: string;
  value: number;
  href: string;
  icon: LucideIcon;
  permission: AdminPermission;
}

const count = new Intl.NumberFormat("en-US");
const cardClass = "rounded-2xl border border-slate-200/80 bg-white";
const rowClass = "flex items-center gap-3 rounded-xl px-3 sm:gap-4";
const rowLinkClass = "group transition-colors hover:bg-slate-50 outline-none focus-visible:ring-2 focus-visible:ring-orange-500";

/** Links to the page only when this administrator can open it. */
function Row({href, linked, className, children}: {href: string; linked: boolean; className: string; children: React.ReactNode}) {
  return linked
    ? <Link href={href} className={`${rowClass} ${rowLinkClass} ${className}`}>{children}<ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" /></Link>
    : <div className={`${rowClass} ${className}`}>{children}</div>;
}

export function AdminOverviewView({overview: {reviewQueue}, firstName, can}: AdminOverviewViewProps) {
  const queue: Array<OverviewRow & {note: string; urgent?: boolean}> = [
    {label: "Store applications", note: "New stores to approve or reject", value: reviewQueue.pendingStoreApplications, href: "/admin/store-applications?status=pending_review", icon: Store, permission: "stores"},
    {label: "Driver applications", note: "New drivers to approve or reject", value: reviewQueue.pendingDriverApplications, href: "/admin/driver-applications?status=pending_review", icon: Truck, permission: "drivers"},
    {label: "Failed transfers", note: "Payments that did not go through", value: reviewQueue.failedTransfers, href: "/admin/finance?status=failed", icon: CreditCard, permission: "finance", urgent: true},
    {label: "Pending refunds", note: "Waiting to be sent to the customer", value: reviewQueue.pendingRefunds, href: "/admin/finance?view=refunds", icon: RotateCcw, permission: "finance"},
    {label: "Deletion requests", note: "Accounts asking to be deleted", value: reviewQueue.pendingDeletionRequests, href: "/admin/deletion-requests?status=pending_review", icon: FileWarning, permission: "deletion_requests"},
  ];
  const totals: OverviewRow[] = [
    {label: "Orders", value: reviewQueue.totalOrders, href: "/admin/orders", icon: ShoppingBag, permission: "orders"},
    {label: "Customers", value: reviewQueue.totalCustomers, href: "/admin/customers", icon: Users, permission: "customers"},
    {label: "Stores", value: reviewQueue.totalStores, href: "/admin/store-applications", icon: Store, permission: "stores"},
    {label: "Drivers", value: reviewQueue.totalDrivers, href: "/admin/driver-applications", icon: Truck, permission: "drivers"},
  ];
  const waiting = queue.reduce((sum, row) => sum + row.value, 0);
  const today = new Intl.DateTimeFormat("en-US", {weekday: "long", month: "long", day: "numeric"}).format(new Date());

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <header>
        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Welcome back{firstName && `, ${firstName}`}</h1>
        <p className="mt-1 text-sm text-slate-500">{today}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <section aria-labelledby="review-heading" className={`${cardClass} overflow-hidden lg:col-span-2`}>
          <div className="flex items-center justify-between gap-4 bg-gradient-to-br from-orange-600 to-orange-700 p-5 text-white sm:p-7">
            <div>
              <h2 id="review-heading" className="text-sm font-medium">Waiting for you</h2>
              {waiting > 0 ? (
                <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
                  <span className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{count.format(waiting)}</span>
                  <span className="text-sm">{waiting === 1 ? "item needs attention" : "items need attention"}</span>
                </p>
              ) : (
                <p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">You’re all caught up</p>
              )}
            </div>
            {waiting === 0 && <CheckCircle aria-hidden="true" className="h-10 w-10 shrink-0" />}
          </div>
          <ul className="divide-y divide-slate-100 p-2 sm:p-3">
            {queue.map((row) => (
              <li key={row.label}>
                <Row href={row.href} linked={can(row.permission)} className="py-3.5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${row.value === 0 ? "bg-slate-100 text-slate-500" : row.urgent ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-600"}`}>
                    <row.icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{row.label}</span>
                    <span className="block text-xs text-slate-500">{row.note}</span>
                  </span>
                  {row.value > 0
                    ? <span className={`rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums text-white ${row.urgent ? "bg-red-600" : "bg-orange-700"}`}>{count.format(row.value)}</span>
                    : <span className="text-sm text-slate-500">None</span>}
                </Row>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="totals-heading" className={`${cardClass} flex flex-col p-2 sm:p-3`}>
          <h2 id="totals-heading" className="px-3 pb-2 pt-3 text-base font-semibold text-slate-900">On LIA so far</h2>
          <ul className="grid flex-1 auto-rows-fr divide-y divide-slate-100">
            {totals.map((row) => (
              <li key={row.label} className="flex">
                <Row href={row.href} linked={can(row.permission)} className="w-full py-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <row.icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium text-slate-600">{row.label}</span>
                  <span className="text-2xl font-bold tracking-tight tabular-nums text-slate-900">{count.format(row.value)}</span>
                </Row>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
