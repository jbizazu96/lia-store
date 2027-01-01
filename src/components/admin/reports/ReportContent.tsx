"use client";

import {useCallback} from "react";
import Link from "next/link";
import {BarChart3, Bike, CheckCircle, ChevronRight, CircleOff, MapPin, Route, Store, UserPlus, type LucideIcon} from "lucide-react";
import {ReportList} from "@/components/admin/reports/ReportList";
import {ColumnChart} from "@/components/store/analytics/ColumnChart";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminPlatformReport} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";
import {activeDays, averageDeliveryMiles, isPickupZone, nameZones, reportColumns, reportDate, zoneLabel, type ReportPeriod} from "@/utils/platformReports";

const cardClass = "min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6";
const count = (value: number) => value.toLocaleString("en-US");
const many = (value: number, one: string, more = `${one}s`) => `${count(value)} ${value === 1 ? one : more}`;

function Tile({label, value, note, icon: Icon}: {label: string; value: string; note: string; icon: LucideIcon}) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <dt className="flex items-center justify-between gap-2 text-sm font-medium text-slate-600">
        {label}
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></span>
      </dt>
      <dd className="mt-2">
        <span className="block break-words text-xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-3xl">{value}</span>
        <span className="mt-1.5 block text-xs text-slate-500">{note}</span>
      </dd>
    </div>
  );
}

function RightNow({metrics}: {metrics: AdminPlatformReport["metrics"]}) {
  const {can} = useAdminAccess();
  const rows = [
    {label: "Open stores", value: metrics.activeStores, icon: Store, href: "/store-applications", allowed: can("stores")},
    {label: "Approved drivers", value: metrics.approvedDrivers, icon: Bike, href: "/driver-applications", allowed: can("drivers")},
    {label: "Customers without a zone", value: metrics.customersWithoutZone, icon: MapPin, href: "/customers", allowed: can("customers")},
    {label: "Stores without a zone", value: metrics.storesWithoutHomeZone, icon: MapPin, href: "/store-applications", allowed: can("stores")},
  ];
  const rowClass = "flex min-h-14 items-center gap-3 py-2.5";

  return (
    <section aria-labelledby="now-heading" className={cardClass}>
      <h2 id="now-heading" className="text-base font-semibold text-slate-900">Right now</h2>
      <p className="mt-0.5 text-sm text-slate-500">These don’t change with the days you choose</p>
      <ul className="mt-3 divide-y divide-slate-100">
        {rows.map(({label, value, icon: Icon, href, allowed}) => {
          const content = (
            <>
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1 text-sm text-slate-700">{label}</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">{count(value)}</span>
              {allowed && <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />}
            </>
          );
          return <li key={label}>{allowed ? <Link href={href} className={`group rounded-lg ${rowClass} ${focusRing}`}>{content}</Link> : <div className={rowClass}>{content}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

/** Mount again (with a key) when the period changes. */
export function ReportContent({days}: {days: ReportPeriod}) {
  const seesZones = useAdminAccess().can("delivery_zones");
  const {application: report, failed, reload} = useApplicationReview(useCallback(async () => {
    const [loaded, saved] = await Promise.all([
      adminWorkspaceClientService.getPlatformReport(days),
      /* Only for the names, so the report still opens without them. */
      seesZones ? adminWorkspaceClientService.getDeliveryZones().then(({zones}) => zones).catch(() => []) : [],
    ]);
    return {...loaded, zones: nameZones(loaded.zones, saved)};
  }, [days, seesZones]), useCallback(() => {
    const last = adminWorkspaceClientService.getPlatformReport.last(days);
    return last && {...last, zones: nameZones(last.zones, adminWorkspaceClientService.getDeliveryZones.last()?.zones ?? [])};
  }, [days]));

  if (!report) return failed ? (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">The report didn’t load. Check your connection and try again.</p>
      <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
    </div>
  ) : (
    <div role="status" aria-label="Loading report" className="animate-pulse space-y-4 lg:space-y-6">
      <div className="grid gap-4 lg:grid-cols-5 lg:gap-6"><div className="h-52 rounded-2xl bg-slate-200/70 lg:col-span-2 lg:h-80" /><div className="h-80 rounded-2xl bg-slate-200/50 lg:col-span-3" /></div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{Array.from({length: 4}, (_, index) => <div key={index} className="h-32 rounded-2xl bg-slate-200/50" />)}</div>
    </div>
  );

  const {metrics, daily, zones} = report;
  const orders = metrics.confirmedOrders;
  const miles = averageDeliveryMiles(zones);
  const extras = [
    metrics.crossZoneDeliveries > 0 && `${many(metrics.crossZoneDeliveries, "delivery", "deliveries")} went from one zone to another`,
    metrics.orderZoneExceptions > 0 && `${many(metrics.orderZoneExceptions, "order")} used a customer’s extra zone`,
    metrics.peakSurchargeAmount > 0 && `${formatCents(metrics.peakSurchargeAmount)} came from busy-time fees`,
  ].filter(Boolean);

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="grid gap-4 lg:grid-cols-5 lg:gap-6">
        <section aria-labelledby="paid-heading" className="flex min-w-0 flex-col justify-between rounded-2xl bg-gradient-to-br from-orange-600 to-orange-700 p-5 text-white sm:p-7 lg:col-span-2">
          <div>
            <h2 id="paid-heading" className="text-sm font-medium">Customers paid</h2>
            <p className="mt-2 break-words text-4xl font-bold tracking-tight tabular-nums">{formatCents(metrics.grossSalesAmount)}</p>
            <p className="mt-2 text-sm">With tax, fees and tips, before refunds</p>
          </div>
          <dl className="mt-6 border-t border-white/25 pt-4">
            <dt className="text-sm">Average order</dt>
            <dd className="mt-0.5 text-xl font-semibold tabular-nums sm:text-2xl">{orders > 0 ? formatCents(metrics.grossSalesAmount / orders) : "–"}</dd>
          </dl>
        </section>
        <section aria-labelledby="orders-heading" className={`${cardClass} lg:col-span-3`}>
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div>
              <h2 id="orders-heading" className="text-base font-semibold text-slate-900">Paid orders</h2>
              <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums text-slate-900">{count(orders)}</p>
            </div>
            <dl className="flex gap-5">
              {[["Delivery", metrics.deliveryOrders], ["Pickup", metrics.pickupOrders]].map(([label, value]) => (
                <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{count(Number(value))}</dd></div>
              ))}
            </dl>
          </div>
          {orders > 0 ? <div className="mt-10"><ColumnChart title={`Paid orders per ${days === 90 ? "7 days" : "day"}, last ${days} days`} columns={reportColumns(daily)} /></div> : (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><BarChart3 aria-hidden="true" className="h-6 w-6" /></span>
              <p className="mt-3 text-sm text-slate-500">No paid orders in the last {days} days</p>
            </div>
          )}
        </section>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Tile label="Completed" value={count(metrics.deliveredOrders)} note="Orders finished in these days" icon={CheckCircle} />
        <Tile label="Cancelled" value={count(metrics.cancelledOrders)} note="Paid orders cancelled in these days" icon={CircleOff} />
        <Tile label="New customers" value={count(metrics.newCustomers)} note="Accounts created" icon={UserPlus} />
        <Tile label="Average trip" value={miles === null ? "–" : `${miles.toFixed(1)} mi`} note="From store to customer" icon={Route} />
      </dl>

      <div className="grid items-start gap-4 xl:grid-cols-2 xl:gap-6">
        <div className="min-w-0 space-y-4 xl:space-y-6">
          <ReportList title="By delivery zone" note={extras.length > 0 ? `${extras.join(". ")}.` : "Where the paid orders came from"} empty={`No paid orders in the last ${days} days`} items={zones} itemKey={(zone) => zone.pricingZoneId ?? "standard"}>
            {(zone) => (
              <>
                <span className="min-w-0">
                  <span className="block break-words text-sm font-semibold text-slate-900">{zoneLabel(zone)}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{many(zone.orders, "order")}{!isPickupZone(zone) && ` · ${zone.averageRouteMiles.toFixed(1)} miles on average`}</span>
                  {!isPickupZone(zone) && (zone.crossZoneDeliveries > 0 || zone.orderZoneExceptions > 0 || zone.peakSurchargeAmount > 0) && (
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {[zone.crossZoneDeliveries > 0 && `${count(zone.crossZoneDeliveries)} between zones`, zone.orderZoneExceptions > 0 && `${count(zone.orderZoneExceptions)} with an extra zone`, zone.peakSurchargeAmount > 0 && `${formatCents(zone.peakSurchargeAmount)} busy-time fees`].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{formatCents(zone.revenueAmount)}</span>
              </>
            )}
          </ReportList>
          <RightNow metrics={metrics} />
        </div>
        <ReportList title="Day by day" note="Only days with an order or a new customer. Days follow UTC time, so an evening order can count on the next day." empty={`Nothing happened in the last ${days} days`} items={activeDays(daily)} itemKey={(day) => day.date}>
          {(day) => (
            <>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">{reportDate(day.date, {weekday: "short", month: "short", day: "numeric", year: "numeric"})}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{[day.orders > 0 && many(day.orders, "order"), day.customers > 0 && many(day.customers, "new customer")].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{formatCents(day.grossSalesAmount)}</span>
            </>
          )}
        </ReportList>
      </div>
    </div>
  );
}
