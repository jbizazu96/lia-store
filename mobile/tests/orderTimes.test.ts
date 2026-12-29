import {describe, expect, it} from "vitest";
import {orderDays, slotName, slotTime} from "../src/utils/orderTimes";

const timezone = "America/Chicago";
/* Chicago is six hours behind in December. */
const slot = (start: string, minutes = 30) => ({
  start: new Date(start).toISOString(),
  end: new Date(Date.parse(start) + minutes * 60_000).toISOString(),
  timezone,
});
const now = Date.parse("2026-12-28T15:00:00Z");

describe("order times", () => {
  it("groups times by the store's day and part of the day", () => {
    const days = orderDays([
      slot("2026-12-28T17:30:00Z"),
      slot("2026-12-28T18:00:00Z"),
      /* Already the 29th in UTC, still the 28th at the store. */
      slot("2026-12-29T01:00:00Z"),
      slot("2026-12-29T16:00:00Z"),
      slot("2026-12-30T23:00:00Z"),
    ], timezone, now);
    expect(days.map(({name, date}) => [name, date])).toEqual([
      ["Today", "Dec 28"], ["Tomorrow", "Dec 29"], ["Wednesday", "Dec 30"],
    ]);
    expect(days[0].parts.map(({title, slots}) => [title, slots.length])).toEqual([
      ["Morning", 1], ["Afternoon", 1], ["Evening", 1],
    ]);
    expect(days[2].parts.map(({title}) => title)).toEqual(["Evening"]);
  });

  it("has no days without times", () => {
    expect(orderDays([], timezone, now)).toEqual([]);
  });

  it("writes a time in the store's local time", () => {
    expect(slotTime(slot("2026-12-30T20:00:00Z"), timezone)).toBe("2:00 – 2:30 PM");
    expect(slotTime(slot("2026-12-30T17:30:00Z"), timezone)).toBe("11:30 AM – 12:00 PM");
    expect(slotName(slot("2026-12-30T20:00:00Z"), timezone)).toBe("Wed, Dec 30 · 2:00 – 2:30 PM");
  });
});
