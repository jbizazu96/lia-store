import {describe, expect, it} from "vitest";
import {
  localDateKey,
  localHour,
  percentageGrowth,
  storeAnalyticsRange,
} from "../../functions/src/reporting/storeAnalyticsPeriod";

describe("store analytics calendar periods", () => {
  const now = new Date("2026-08-13T17:00:00.000Z");

  it("uses a Monday-to-Monday calendar week in the store timezone", () => {
    const range = storeAnalyticsRange("week", "America/Chicago", now);
    expect(range.start.toISOString()).toBe("2026-08-10T05:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-08-17T05:00:00.000Z");
    expect(range.previousStart.toISOString()).toBe("2026-08-03T05:00:00.000Z");
    expect(range.previousEnd.toISOString()).toBe(range.start.toISOString());
  });

  it("uses real calendar months instead of rolling 30-day windows", () => {
    const range = storeAnalyticsRange("month", "America/Chicago", now);
    expect(range.start.toISOString()).toBe("2026-08-01T05:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-09-01T05:00:00.000Z");
    expect(range.previousStart.toISOString()).toBe("2026-07-01T05:00:00.000Z");
  });

  it("honors daylight-saving offsets at year boundaries", () => {
    const range = storeAnalyticsRange("year", "America/Chicago", now);
    expect(range.start.toISOString()).toBe("2026-01-01T06:00:00.000Z");
    expect(range.end.toISOString()).toBe("2027-01-01T06:00:00.000Z");
  });

  it("groups timestamps by the store's local date and hour", () => {
    const timestamp = new Date("2026-08-14T04:30:00.000Z");
    expect(localDateKey(timestamp, "America/Chicago", false)).toBe("2026-08-13");
    expect(localHour(timestamp, "America/Chicago")).toBe(23);
    expect(localDateKey(timestamp, "America/New_York", false)).toBe("2026-08-14");
    expect(localHour(timestamp, "America/New_York")).toBe(0);
  });
});

describe("comparison with the previous period", () => {
  const comparable = (period: "week" | "month" | "year", now: string) =>
    storeAnalyticsRange(period, "America/Chicago", new Date(now)).previousComparableEnd.toISOString();

  it("stops at the same day and time of day", () => {
    const now = "2026-08-13T17:30:00.000Z"; /* Thursday 12:30 PM */
    expect(comparable("week", now)).toBe("2026-08-06T17:30:00.000Z");
    expect(comparable("month", now)).toBe("2026-07-13T17:30:00.000Z");
    expect(comparable("year", now)).toBe("2025-08-13T17:30:00.000Z");
  });

  it("keeps the store's clock time when daylight saving changed in between", () => {
    /* Monday 9 AM after clocks moved forward on March 8, 2026. */
    expect(comparable("week", "2026-03-09T14:00:00.000Z")).toBe("2026-03-02T15:00:00.000Z");
  });

  it("compares with the whole previous month when it has no such day", () => {
    const range = storeAnalyticsRange("month", "America/Chicago", new Date("2026-03-31T17:00:00.000Z"));
    expect(range.previousComparableEnd.toISOString()).toBe(range.previousEnd.toISOString());
  });

  it("compares February 29 with the end of the previous February", () => {
    expect(comparable("year", "2028-02-29T18:00:00.000Z")).toBe("2027-03-01T06:00:00.000Z");
  });

  it("starts at zero at the first moment of a period", () => {
    const range = storeAnalyticsRange("week", "America/Chicago", new Date("2026-08-10T05:00:00.000Z"));
    expect(range.previousComparableEnd.toISOString()).toBe(range.previousStart.toISOString());
  });

  it("gives no percentage when there is nothing to compare with", () => {
    expect(percentageGrowth(5, 0)).toBeNull();
    expect(percentageGrowth(0, 0)).toBeNull();
    expect(percentageGrowth(0, 4)).toBe(-100);
    expect(percentageGrowth(6, 4)).toBe(50);
  });
});
