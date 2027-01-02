import {describe, expect, it} from "vitest";
import {RECENT_SEARCHES, unpackSearches, withSearch} from "../../shared/utils/recentSearches";

describe("recent searches", () => {
  it("puts the newest first, and each one once however it was typed", () => {
    expect(withSearch(["Okra", "rice"], " RICE ")).toEqual(["RICE", "Okra"]);
  });
  it("keeps only the last ones, and nothing too short to search", () => {
    const many = Array.from({length: RECENT_SEARCHES}, (_, index) => `search ${index}`);
    expect(withSearch(many, "new")).toHaveLength(RECENT_SEARCHES);
    expect(withSearch(["okra"], "a")).toEqual(["okra"]);
  });
  it("reads what was kept, and survives what is broken", () => {
    expect(unpackSearches(JSON.stringify(["okra", 4, "rice"]))).toEqual(["okra", "rice"]);
    expect(unpackSearches("{oops")).toEqual([]);
    expect(unpackSearches(null)).toEqual([]);
  });
});
