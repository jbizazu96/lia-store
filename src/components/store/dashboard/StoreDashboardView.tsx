import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle,
  ChevronRight,
  Package,
  Settings,
  ShoppingBag,
  Star,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import {GrowthComparison} from "@/components/store/GrowthBadge";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";
import type {StoreWording} from "@/config/storeWording";
import type {DashboardData, DashboardRecentOrder} from "@/types/dashboard";
import {formatMoney} from "@/utils/formatMoney";
import {formatOrderDate} from "@/utils/orderDisplay";

interface StoreDashboardViewProps {
  data: DashboardData;
  wording: Pick<StoreWording, "Business" | "catalog" | "item" | "items">;
}

const count = new Intl.NumberFormat("en-US");
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";
const cardClass = "rounded-2xl border border-slate-200/80 bg-white";

function todayIn(timeZone: string): string {
  const options = {weekday: "long", month: "long", day: "numeric"} as const;
  try {
    return new Intl.DateTimeFormat("en-US", {...options, timeZone}).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-US", options).format(new Date());
  }
}

function RecentOrderRow({order, wording}: {order: DashboardRecentOrder; wording: StoreDashboardViewProps["wording"]}) {
  const status = ORDER_STATUS_CONFIG[order.status as keyof typeof ORDER_STATUS_CONFIG] ?? ORDER_STATUS_CONFIG.pending;

  return (
    <li>
      <Link
        href={`/store/store-orders/${order.id}`}
        className={`group flex items-center gap-3 rounded-xl px-3 py-3.5 transition-colors hover:bg-slate-50 ${focusRing}`}
      >
        <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-semibold uppercase text-orange-700 sm:flex">
          {order.customerName.trim().charAt(0) || "C"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900">{order.customerName}</span>
          <span className="mt-0.5 block text-xs text-slate-500">
            {formatOrderDate(order.paidAt ? new Date(order.paidAt) : null)} · <span className="whitespace-nowrap">{order.itemCount} {order.itemCount === 1 ? wording.item : wording.items}</span>
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row-reverse sm:items-center sm:gap-4">
          <span className="text-right sm:w-24">
            <span className="block text-sm font-semibold tabular-nums text-slate-900">{formatMoney(order.displayStoreAmount)}</span>
            <span className="block text-xs text-slate-500">{order.amountType === "net" ? "Net" : "Before fees"}</span>
          </span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.color}`}>{status.label}</span>
        </span>
        <ChevronRight aria-hidden="true" className="hidden h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500 sm:block" />
      </Link>
    </li>
  );
}

export function StoreDashboardView({data, wording}: StoreDashboardViewProps) {
  const {timeZone, stats, recentOrders} = data;
  const samePoint = stats.growthBasis === "same_point";
  const hasPending = stats.pendingOrders > 0;

  const metrics = [
    {label: "Paid orders", value: count.format(stats.totalOrders), icon: ShoppingBag, tone: "bg-orange-50 text-orange-600", note: <GrowthComparison value={stats.weeklyGrowth} previous="last week" samePoint={samePoint} noun="orders" />},
    {label: "Open orders", value: count.format(stats.activeOrders), icon: Timer, tone: "bg-orange-50 text-orange-600", note: "New and in progress"},
    {label: "Customers", value: count.format(stats.totalCustomers), icon: Users, tone: "bg-orange-50 text-orange-600", note: "All time"},
    {label: "Rating", value: stats.averageRating > 0 ? stats.averageRating.toFixed(1) : "–", icon: Star, tone: "bg-orange-50 text-orange-600", note: stats.averageRating > 0 ? "Out of 5" : "No ratings yet"},
  ];

  const shortcuts = [
    {label: wording.catalog, note: "Add items and update stock", href: "/store/products", icon: Package},
    {label: "Earnings", note: "Balances and payouts", href: "/store/earnings", icon: Wallet},
    {label: "Analytics", note: "Sales trends and top sellers", href: "/store/analytics", icon: BarChart3},
    {label: "Settings", note: "Hours, pickup and profile", href: "/store/settings", icon: Settings},
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <header>
        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500">{todayIn(timeZone)} · {(timeZone.split("/").pop() ?? timeZone).replaceAll("_", " ")} time</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <section aria-label="Net earnings" className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-orange-600 to-orange-700 p-5 text-white sm:p-7 lg:col-span-2">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-white">Net earnings this week</h3>
              <div className="text-xs text-white">
                <GrowthComparison value={stats.earningsGrowth} previous="last week" samePoint={samePoint} noun="earnings" onDark />
              </div>
            </div>
            <p className="mt-3 break-words text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{formatMoney(stats.currentWeekNetEarnings)}</p>
          </div>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-white/25 pt-5">
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              <div>
                <dt className="text-xs text-white">All-time net</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatMoney(stats.netStoreEarnings)}</dd>
              </div>
              {stats.refundDeductions > 0 && (
                <div>
                  <dt className="text-xs text-white">All-time refunds</dt>
                  <dd className="mt-0.5 text-lg font-semibold tabular-nums">−{formatMoney(stats.refundDeductions)}</dd>
                </div>
              )}
            </dl>
            <Link href="/store/earnings" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-orange-700 outline-none transition-colors hover:bg-orange-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orange-700">
              View earnings <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section aria-label="New orders" className={`flex flex-col justify-between rounded-2xl border p-5 sm:p-6 ${hasPending ? "border-orange-200 bg-orange-50" : "border-slate-200/80 bg-white"}`}>
          <div>
            <h3 className={`text-sm font-medium ${hasPending ? "text-orange-900" : "text-slate-600"}`}>Waiting for you</h3>
            {hasPending ? (
              <>
                <p className="mt-3 text-4xl font-bold tracking-tight tabular-nums text-slate-900">{count.format(stats.pendingOrders)}</p>
                <p className="mt-1 text-sm text-slate-700">{stats.pendingOrders === 1 ? "New order to accept" : "New orders to accept"}</p>
              </>
            ) : (
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                  <CheckCircle aria-hidden="true" className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">You’re all caught up</p>
                  <p className="text-sm text-slate-500">No orders to accept</p>
                </div>
              </div>
            )}
          </div>
          <div className="mt-6">
            <p className="flex items-center justify-between text-sm text-slate-600">
              Paid orders today <span className="font-semibold tabular-nums text-slate-900">{count.format(stats.todayOrders)}</span>
            </p>
            <Link
              href={hasPending ? "/store/store-orders?status=pending" : "/store/store-orders"}
              className={`mt-4 flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${focusRing} ${
                hasPending ? "bg-orange-600 text-white hover:bg-orange-700" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
              }`}
            >
              {hasPending ? "Review new orders" : "View all orders"} <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className={`${cardClass} min-w-0 p-4 sm:p-5`}>
            <dt className="flex items-center justify-between gap-2 text-sm font-medium text-slate-600">
              {metric.label}
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${metric.tone}`}>
                <metric.icon aria-hidden="true" className="h-[18px] w-[18px]" />
              </span>
            </dt>
            <dd className="mt-2">
              <span className="block truncate text-2xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-3xl">{metric.value}</span>
              <span className="mt-1.5 block text-xs text-slate-500">{metric.note}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6">
        <section className={`${cardClass} min-w-0 p-3 sm:p-4 lg:col-span-2`}>
          <div className="flex items-center justify-between px-3 pb-2 pt-2">
            <h3 className="text-base font-semibold text-slate-900">Recent orders</h3>
            <Link href="/store/store-orders" className={`rounded-md text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>View all</Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <ShoppingBag aria-hidden="true" className="h-6 w-6" />
              </span>
              <p className="mt-3 font-semibold text-slate-900">No orders yet</p>
              <p className="mt-1 text-sm text-slate-500">Paid orders will show up here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentOrders.map((order) => <RecentOrderRow key={order.id} order={order} wording={wording} />)}
            </ul>
          )}
        </section>

        <nav aria-label="Shortcuts" className={`${cardClass} p-3 sm:p-4`}>
          <h3 className="px-3 pb-2 pt-2 text-base font-semibold text-slate-900">Manage your {wording.Business.toLowerCase()}</h3>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-1">
            {shortcuts.map((shortcut) => (
              <li key={shortcut.href}>
                <Link href={shortcut.href} className={`group flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-slate-50 ${focusRing}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-orange-50 group-hover:text-orange-600">
                    <shortcut.icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{shortcut.label}</span>
                    <span className="block truncate text-xs text-slate-500">{shortcut.note}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
