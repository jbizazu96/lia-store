import {describe, expect, it} from "vitest";
import {groupAppProblems} from "@/utils/systemProblems";

describe("app problems", () => {
  it("puts repeats together, most recently seen first", () => {
    const problems = groupAppProblems([
      {id: "1", area: "native.startup", platform: "capacitor-android", createdAt: "2026-12-15T10:00:00.000Z"},
      {id: "2", area: "native.startup", platform: "web", createdAt: "2026-12-16T10:00:00.000Z"},
      {id: "3", area: "native.startup", platform: "capacitor-android", createdAt: "2026-12-17T10:00:00.000Z"},
    ]);
    expect(problems.map(({title, place, reports}) => [title, place, reports.map(({id}) => id)])).toEqual([
      ["The app had trouble starting", "Android app", ["3", "1"]],
      ["The app had trouble starting", "Website", ["2"]],
    ]);
  });

  it("still names problems it does not know", () => {
    const [problem] = groupAppProblems([{id: "1", area: "checkout.new_area", createdAt: null}]);
    expect(problem.title).toBe("Checkout new area");
    expect(problem.place).toBe("Unknown device");
  });
});
