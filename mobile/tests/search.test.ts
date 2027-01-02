import {afterEach, describe, expect, it, vi} from "vitest";
import type {Product} from "@shared/types/product";
import {RECENT_SEARCHES, unpackSearches, withSearch} from "@/utils/recentSearches";
import {saleEnd} from "@/utils/saleEnd";

describe("recent searches", () => {
  it("keeps the newest first and each one once", () => {
    expect(withSearch(["rice", "Gaï"], "  gai ")).toEqual(["gai", "rice"]);
    expect(withSearch(["rice"], "palm   oil")).toEqual(["palm oil", "rice"]);
  });

  it("ignores one letter and keeps only the last few", () => {
    expect(withSearch(["rice"], "r")).toEqual(["rice"]);
    const many = Array.from({length: 9}, (_, index) => `word ${index}`).reduce(withSearch, [] as string[]);
    expect(many).toHaveLength(RECENT_SEARCHES);
    expect(many[0]).toBe("word 8");
  });

  it("survives a broken file", () => {
    expect(unpackSearches(null)).toEqual([]);
    expect(unpackSearches("{")).toEqual([]);
    expect(unpackSearches('{"a":1}')).toEqual([]);
    expect(unpackSearches('["rice",4]')).toEqual(["rice"]);
  });
});

describe("when a sale ends", () => {
  /* Local time on purpose: customers read it on their own phone. */
  const now = new Date(2027, 0, 15, 10, 0);
  const sale = (endsAt: Date | null, more = {}) => ({
    price: 10,
    promotion: {type: "discount", discountPercentage: 20, endsAt: endsAt?.toISOString() ?? null, ...more},
  }) as unknown as Product;
  afterEach(() => { vi.useRealTimers(); });
  const at = (endsAt: Date | null, more = {}) => {
    vi.useFakeTimers({now});
    return saleEnd(sale(endsAt, more), now).replace(/\u202f/g, " ");
  };

  it("says the day, and the time when it is close", () => {
    expect(at(new Date(2027, 0, 15, 18, 0))).toBe("Sale ends today at 6:00 PM");
    expect(at(new Date(2027, 0, 16, 9, 30))).toBe("Sale ends tomorrow at 9:30 AM");
    expect(at(new Date(2027, 0, 20, 23, 59))).toBe("Sale ends Wednesday, January 20");
    expect(at(new Date(2028, 0, 3, 12, 0))).toBe("Sale ends Monday, January 3, 2028");
  });

  it("counts midnight as the end of the day before", () => {
    expect(at(new Date(2027, 0, 16))).toBe("Sale ends today");
    expect(at(new Date(2027, 0, 17))).toBe("Sale ends tomorrow");
  });

  it("says nothing without an end or a running sale", () => {
    expect(at(null)).toBe("");
    expect(at(new Date(2027, 0, 14))).toBe("");
    expect(at(new Date(2027, 0, 20), {startsAt: new Date(2027, 0, 18).toISOString()})).toBe("");
    expect(at(new Date(2027, 0, 20), {isActive: false})).toBe("");
  });
});
