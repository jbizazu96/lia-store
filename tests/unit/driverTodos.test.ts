import {describe, expect, it} from "vitest";
import {daysUntil, driverTodos} from "@/utils/driverTodos";
import type {DriverDocumentStatus} from "@/types/driverWorkspace";

const now = new Date(2026, 11, 31, 22, 30);
const ready = {status: "complete", transfersEnabled: true, payoutsEnabled: true, requiresAction: false};
const insurance = (reviewStatus: DriverDocumentStatus["reviewStatus"], expirationDate?: string) => ({label: "Vehicle insurance", reviewStatus, expirationDate});
const titles = (documents: DriverDocumentStatus[], stripe = ready) => driverTodos({documents, stripe}, now).map(({kind, title}) => `${kind}: ${title}`);

describe("what a driver has to do", () => {
  it("is nothing when documents are approved and good for more than a month", () => {
    expect(titles([insurance("approved", "2027-02-15"), insurance("approved")])).toEqual([]);
  });

  it("counts days from the driver's own date, also late in the evening", () => {
    expect(daysUntil("2027-01-01", now)).toBe(1);
    expect(titles([insurance("approved", "2026-12-31")])).toEqual(["soon: Your insurance ends today"]);
    expect(titles([insurance("approved", "2027-01-12")])).toEqual(["soon: Your insurance ends in 12 days"]);
  });

  it("asks for a new document once the date has passed, even when it was approved", () => {
    expect(titles([insurance("approved", "2026-12-30")])).toEqual(["fix: Your insurance has ended"]);
  });

  it("puts what must be fixed first and what LIA is checking last", () => {
    expect(titles([insurance("pending"), insurance("approved", "2027-01-05"), insurance("rejected")], {...ready, status: "not_started", payoutsEnabled: false})).toEqual([
      "fix: Send your insurance again",
      "fix: Connect your bank",
      "soon: Your insurance ends in 5 days",
      "wait: LIA is checking your insurance",
    ]);
  });
});
