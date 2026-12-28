import {describe, expect, it} from "vitest";
import {listPage} from "@/utils/listPage";
import {groupByDay} from "@/utils/notificationDays";

describe("store list pages", () => {
  const items = Array.from({length: 25}, (_, index) => index);

  it("splits a list into pages without gaps or repeats", () => {
    expect([1, 2, 3].flatMap((page) => listPage(items, page, 10).items)).toEqual(items);
    expect(listPage(items, 2, 10).hasNext).toBe(true);
    expect(listPage(items, 3, 10)).toMatchObject({items: [20, 21, 22, 23, 24], hasNext: false});
  });

  it("falls back to the last page when items were removed", () => {
    expect(listPage(items.slice(0, 20), 3, 10)).toMatchObject({page: 2, hasNext: false});
    expect(listPage([], 2, 10)).toEqual({items: [], page: 1, hasNext: false});
  });

  it("groups notifications by calendar day", () => {
    const at = (day: number, hour: number) => ({createdAt: new Date(2026, 11, day, hour)});
    const days = groupByDay([at(28, 1), at(27, 23), at(26, 23), at(1, 9)], new Date(2026, 11, 28, 14));
    expect(days.map((day) => [day.label, day.items.length])).toEqual([["Today", 1], ["Yesterday", 1], ["Earlier", 2]]);
  });
});
