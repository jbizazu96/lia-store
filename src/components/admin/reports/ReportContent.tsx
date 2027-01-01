"use client";

import {useCallback, useState, type ReactNode} from "react";
import Link from "next/link";
import {BarChart3, Bike, CheckCircle, ChevronRight, CircleOff, MapPin, Route, Store, UserPlus, type LucideIcon} from "lucide-react";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {ReportList} from "@/components/admin/reports/ReportList";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {ShareBar} from "@/components/admin/revenue/RevenueParts";
import {Segments} from "@/components/admin/Segments";
import {ColumnChart} from "@/components/store/analytics/ColumnChart";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminPlatformReport} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";
import {activeDays, averageDeliveryMiles, isPickupZone, nameZones, reportColumns, reportDate, zoneLabel, type ReportPeriod} from "@/utils/platformReports";

const cardClass = `min-w-0 p-5 sm:p-6 ${requestCardClass}`;
const count = (value: number) => value.toLocaleString("en-US");
const many = (value: number, one: string, more = `${one}s`) => `${count(value)} ${value === 1 ? one : more}`;

function Tile({label, value, note, icon: Icon}: {label: string; value: string; note: string; icon: LucideIcon}) {
  return (
    <div className={`min-w-0 p-4 sm:p-5 ${requestCardClass}`}>
      <dt className="flex items-center justify-between gap-2 text-sm font-medium text-slate-600">
        {label}
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></span>
      </dt>
      <dd className="mt-2">
        <span className="block break-words text-xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-3xl">{value}</span>
        <span className="mt-1.5 block text-sm text-slate-600">{note}</span>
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
      <h2 id="now-heading" className="text-lg font-semibold text-slate-900">Right now</h2>
      <p className="mt-0.5 text-sm text-slate-600">These don’t change with the days you choose</p>
      <ul className="mt-3 divide-y divide-slate-100">
        {rows.map(({label, value, icon: Icon, href, allowed}) => {
          const content = (
            <>
              <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><Icon className="h-4 w-4" /></span>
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

const CHARTS = [{value: "orders", label: "Orders"}, {value: "money", label: "Money"}] as const;

/** Orders or money over time, and how the orders left the store. */
function OverTime({report: {metrics, daily}, days}: {report: AdminPlatformReport; days: ReportPeriod}) {
  const [shown, setShown] = useState<typeof CHARTS[number]["value"]>("orders");
  const orders = metrics.confirmedOrders;
  const money = shown === "money";
  const ways = [{label: "Delivery", value: metrics.deliveryOrders}, {label: "Pickup", value: metrics.pickupOrders}];

  return (
    <section aria-labelledby="time-heading" className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id="time-heading" className="text-lg font-semibold text-slate-900">{money ? "Money customers paid" : "Paid orders"}</h2>
          <p className="mt-0.5 text-sm text-slate-600">{days === 90 ? "Every column is 7 days" : "Every column is one day"}</p>
        </div>
        <Segments label="What the chart shows" options={CHARTS} value={shown} onChange={setShown} />
      </div>
      {orders > 0 ? (
        <>
          <div className="mt-12"><ColumnChart key={shown} title={`${money ? "Money customers paid" : "Paid orders"} per ${days === 90 ? "7 days" : "day"}, last ${days} days`} columns={reportColumns(daily, money ? "grossSalesAmount" : "orders")} money={money} className="h-56" /></div>
          <dl className="mt-7 grid gap-x-6 gap-y-5 border-t border-slate-100 pt-5 sm:grid-cols-3">
            {ways.map(({label, value}) => (
              <div key={label}>
                <dt className="text-sm text-slate-600">{label}</dt>
                <dd className="mt-0.5">
                  <span className="text-xl font-bold tabular-nums text-slate-900">{count(value)}</span> <span className="text-sm text-slate-600">of {many(orders, "order")}</span>
                  <span className="mt-2 block"><ShareBar share={value / orders} /></span>
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-sm text-slate-600">Average order</dt>
              <dd className="mt-0.5 text-xl font-bold tabular-nums text-slate-900">{formatCents(metrics.grossSalesAmount / orders)}</dd>
            </div>
          </dl>
        </>
      ) : (
        <div className="flex min-h-48 flex-col items-center justify-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><BarChart3 aria-hidden="true" className="h-7 w-7" /></span>
          <p className="mt-3 text-sm text-slate-600">No paid orders in the last {days} days</p>
        </div>
      )}
    </section>
  );
}

/** Mount again (with a key) when the period changes. */
export function ReportContent({days, children}: {days: ReportPeriod; /** The choice of days. */ children: ReactNode}) {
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

  const paidOrders = report?.metrics.confirmedOrders;
  const top = (
    <>
      <OrangeTop
        label="Reports"
        title={paidOrders === undefined ? "How LIA is doing" : paidOrders === 0 ? "No paid orders" : many(paidOrders, "paid order")}
        text={report && paidOrders ? `In the last ${days} days customers paid ${formatCents(report.metrics.grossSalesAmount)}, with tax, fees and tips, before refunds.` : `In the last ${days} days.`}
      />
      {children}
      {failed && <LoadFailed text={report ? "This page couldn’t refresh, so it may be out of date." : "The report didn’t load. Check your connection and try again."} onRetry={() => void reload()} />}
    </>
  );

  if (!report) return (
    <>
      {top}
      {!failed && (
        <div role="status" aria-label="Loading report" className="animate-pulse space-y-5 motion-reduce:animate-none">
          <div className="h-96 rounded-3xl bg-slate-200/60" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{Array.from({length: 4}, (_, index) => <div key={index} className="h-32 rounded-3xl bg-slate-200/50" />)}</div>
        </div>
      )}
    </>
  );

  const {metrics, daily, zones} = report;
  const most = Math.max(0, ...zones.map(({revenueAmount}) => revenueAmount));
  const miles = averageDeliveryMiles(zones);
  const extras = [
    metrics.crossZoneDeliveries > 0 && `${many(metrics.crossZoneDeliveries, "delivery", "deliveries")} went from one zone to another`,
    metrics.orderZoneExceptions > 0 && `${many(metrics.orderZoneExceptions, "order")} used a customer’s extra zone`,
    metrics.peakSurchargeAmount > 0 && `${formatCents(metrics.peakSurchargeAmount)} came from busy-time fees`,
  ].filter(Boolean);

  return (
    <>
      {top}
      <OverTime report={report} days={days} />

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Tile label="Completed" value={count(metrics.deliveredOrders)} note="Orders finished in these days" icon={CheckCircle} />
        <Tile label="Cancelled" value={count(metrics.cancelledOrders)} note="Paid orders cancelled in these days" icon={CircleOff} />
        <Tile label="New customers" value={count(metrics.newCustomers)} note="Accounts created" icon={UserPlus} />
        <Tile label="Average trip" value={miles === null ? "–" : `${miles.toFixed(1)} mi`} note="From store to customer" icon={Route} />
      </dl>

      <div className="grid items-start gap-4 xl:grid-cols-2 xl:gap-5">
        <div className="min-w-0 space-y-4 xl:space-y-5">
          <ReportList title="By delivery zone" note={extras.length > 0 ? `${extras.join(". ")}.` : "Where the paid orders came from"} empty={`No paid orders in the last ${days} days`} items={zones} itemKey={(zone) => zone.pricingZoneId ?? "standard"}>
            {(zone) => (
              <div className="min-w-0 flex-1">
                <p className="flex items-start justify-between gap-4 text-sm font-semibold text-slate-900">
                  <span className="min-w-0 break-words">{zoneLabel(zone)}</span>
                  <span className="shrink-0 tabular-nums">{formatCents(zone.revenueAmount)}</span>
                </p>
                <p className="mt-0.5 text-sm text-slate-600">{many(zone.orders, "order")}{!isPickupZone(zone) && ` · ${zone.averageRouteMiles.toFixed(1)} miles on average`}</p>
                {!isPickupZone(zone) && (zone.crossZoneDeliveries > 0 || zone.orderZoneExceptions > 0 || zone.peakSurchargeAmount > 0) && (
                  <p className="mt-0.5 text-sm text-slate-600">
                    {[zone.crossZoneDeliveries > 0 && `${count(zone.crossZoneDeliveries)} between zones`, zone.orderZoneExceptions > 0 && `${count(zone.orderZoneExceptions)} with an extra zone`, zone.peakSurchargeAmount > 0 && `${formatCents(zone.peakSurchargeAmount)} busy-time fees`].filter(Boolean).join(" · ")}
                  </p>
                )}
                <div className="mt-2"><ShareBar share={most > 0 ? zone.revenueAmount / most : 0} /></div>
              </div>
            )}
          </ReportList>
          <RightNow metrics={metrics} />
        </div>
        <ReportList title="Day by day" note="Only days with an order or a new customer. Days follow UTC time, so an evening order can count on the next day." empty={`Nothing happened in the last ${days} days`} items={activeDays(daily)} itemKey={(day) => day.date}>
          {(day) => (
            <>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">{reportDate(day.date, {weekday: "short", month: "short", day: "numeric", year: "numeric"})}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{[day.orders > 0 && many(day.orders, "order"), day.customers > 0 && many(day.customers, "new customer")].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{formatCents(day.grossSalesAmount)}</span>
            </>
          )}
        </ReportList>
      </div>
    </>
  );
}
