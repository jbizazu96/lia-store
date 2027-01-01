import {describe, expect, it} from "vitest";
import {activeDays, averageDeliveryMiles, nameZones, reportColumns, zoneLabel, type ReportDay, type ReportZone} from "@/utils/platformReports";

const days = (length: number): ReportDay[] => Array.from({length}, (_, index) => ({date: new Date(Date.UTC(2026, 11, 29 - (length - 1 - index))).toISOString().slice(0, 10), orders: 1, customers: 0, grossSalesAmount: 100}));
const zone = (pricingZoneId: string | null, orders: number, averageRouteMiles: number): ReportZone => ({pricingZoneId, pricingZoneName: "Des Moines", orders, averageRouteMiles, revenueAmount: 0, orderZoneExceptions: 0, crossZoneDeliveries: 0, peakSurchargeAmount: 0});

describe("platform reports", () => {
  it("shows a column per day, and per 7 days for 90 days", () => {
    expect(reportColumns(days(7)).map(({tick}) => tick)).toEqual(["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"]);
    expect(reportColumns(days(30))).toHaveLength(30);
    const weeks = reportColumns(days(90));
    expect(weeks).toHaveLength(13);
    expect(weeks.reduce((total, {value}) => total + value, 0)).toBe(90);
    expect(weeks[0].value).toBe(6);
    expect(reportColumns(days(90), "grossSalesAmount")[0].value).toBe(600);
    expect(weeks.at(-1)?.label).toBe("Dec 23 – Dec 29");
  });
  it("leaves pickups out of the average trip", () => {
    expect(averageDeliveryMiles([zone("a", 1, 4), zone(null, 3, 8), zone("pickup", 10, 0)])).toBe(7);
    expect(averageDeliveryMiles([zone("pickup", 2, 0)])).toBeNull();
  });
  it("names zones and lists busy days newest first", () => {
    expect([zone("a", 1, 1), zone(null, 1, 1), zone("pickup", 1, 0)].map(zoneLabel)).toEqual(["Des Moines", "Standard prices", "Pickup"]);
    expect(nameZones([zone("a", 1, 1), zone("gone", 1, 1), zone("pickup", 1, 0)], [{id: "a", name: "Ames"}]).map(zoneLabel)).toEqual(["Ames", "Des Moines", "Pickup"]);
    const list = days(3);
    list[1].orders = 0;
    expect(activeDays(list).map(({date}) => date)).toEqual(["2026-12-29", "2026-12-27"]);
  });
});
