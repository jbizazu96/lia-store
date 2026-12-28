import {describe, expect, it} from "vitest";
import {chartAxisMax, formatPeriodRange, hourColumns, orderColumns} from "@/utils/storeAnalyticsChart";

describe("chartAxisMax", () => {
  it.each([[[], 2], [[0, 1], 2], [[3], 4], [[7], 8], [[10], 10], [[11], 12], [[19], 20], [[61], 80], [[101], 120]])("%j → %i", (values, expected) => {
    expect(chartAxisMax(values)).toBe(expected);
  });
});

describe("orderColumns", () => {
  it("keeps the store's own day, whatever the viewer's time zone", () => {
    expect(orderColumns([{label: "2026-12-28", value: 2}], "week")[0]).toMatchObject({label: "Mon, Dec 28", tick: "Mon", value: 2});
  });

  it("names every seventh day of a month and each month of a year", () => {
    const month = Array.from({length: 31}, (_, index) => ({label: `2026-12-${String(index + 1).padStart(2, "0")}`, value: 0}));
    expect(orderColumns(month, "month").map((column) => column.tick).filter(Boolean)).toEqual(["1", "8", "15", "22", "29"]);
    expect(orderColumns([{label: "2026-08", value: 1}], "year")[0]).toMatchObject({label: "August 2026", tick: "Aug"});
  });
});

it("names hours on a 12-hour clock", () => {
  const hours = hourColumns(Array(24).fill(0));
  expect(hours[0]).toMatchObject({label: "12 AM – 1 AM", tick: "12 AM"});
  expect(hours[23].label).toBe("11 PM – 12 AM");
});

it("ends the range on the last day inside the period", () => {
  expect(formatPeriodRange("2026-12-28T06:00:00.000Z", "2027-01-04T06:00:00.000Z", "America/Chicago")).toBe("Dec 28 – Jan 3, 2027");
});
