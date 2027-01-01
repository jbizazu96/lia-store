import type {AdminPlatformReport} from "@/types/adminWorkspace";
import type {ChartColumn} from "@/utils/storeAnalyticsChart";

export const REPORT_PERIODS = [7, 30, 90] as const;
export type ReportPeriod = typeof REPORT_PERIODS[number];
export type ReportDay = AdminPlatformReport["daily"][number];
export type ReportZone = AdminPlatformReport["zones"][number];

const PICKUP_ZONE = "pickup";

/** Report days are UTC days such as 2026-12-28. */
export function reportDate(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", {...options, timeZone: "UTC"}).format(new Date(`${day}T00:00:00Z`));
}

/** One column per day, or per 7 days for 90 days so the columns stay readable on phones. */
export function reportColumns(days: ReportDay[], amount: "orders" | "grossSalesAmount" = "orders"): ChartColumn[] {
  if (days.length <= 31) return days.map((day, index) => {
    const fromEnd = days.length - 1 - index;
    return {
      key: day.date,
      label: reportDate(day.date, {weekday: "short", month: "short", day: "numeric"}),
      tick: days.length <= 7 ? reportDate(day.date, {weekday: "short"}) : fromEnd % 7 === 3 ? reportDate(day.date, {month: "short", day: "numeric"}) : "",
      value: day[amount],
    };
  });

  const columns: ChartColumn[] = [];
  /* Counted from today, so only the oldest column can be short. */
  for (let end = days.length; end > 0; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), end);
    const position = (days.length - end) / 7;
    const name = (day: ReportDay) => reportDate(day.date, {month: "short", day: "numeric"});
    columns.unshift({
      key: week[0].date,
      label: `${name(week[0])} – ${name(week[week.length - 1])}`,
      tick: position % 3 === 1 ? name(week[0]) : "",
      minorTick: position % 2 === 0,
      value: week.reduce((total, day) => total + day[amount], 0),
    });
  }
  return columns;
}

export function zoneLabel(zone: Pick<ReportZone, "pricingZoneId" | "pricingZoneName">): string {
  if (zone.pricingZoneId === PICKUP_ZONE) return "Pickup";
  if (!zone.pricingZoneId) return "Standard prices";
  return zone.pricingZoneName;
}

/** Orders save which zone they used but not its name, so the names come from the zones themselves. */
export function nameZones(zones: ReportZone[], saved: Array<{id: string; name: string}>): ReportZone[] {
  const names = new Map(saved.map(({id, name}) => [id, name]));
  return zones.map((zone) => ({...zone, pricingZoneName: names.get(zone.pricingZoneId ?? "") || zone.pricingZoneName}));
}

export function isPickupZone(zone: Pick<ReportZone, "pricingZoneId">): boolean {
  return zone.pricingZoneId === PICKUP_ZONE;
}

/** The server's own average counts pickups as 0 miles, which makes deliveries look shorter. */
export function averageDeliveryMiles(zones: ReportZone[]): number | null {
  const deliveries = zones.filter((zone) => !isPickupZone(zone));
  const orders = deliveries.reduce((total, zone) => total + zone.orders, 0);
  return orders > 0 ? deliveries.reduce((total, zone) => total + zone.averageRouteMiles * zone.orders, 0) / orders : null;
}

/** Newest first, without the days when nothing happened. */
export function activeDays(days: ReportDay[]): ReportDay[] {
  return days.filter((day) => day.orders > 0 || day.customers > 0).reverse();
}
