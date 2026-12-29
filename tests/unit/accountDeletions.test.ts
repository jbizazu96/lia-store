import {describe, expect, it} from "vitest";
import {deletionDateLimits, deletionReason, deletionStatus, deletionStatusFrom, mayBePartlyDeleted} from "@/utils/accountDeletions";

describe("account deletions", () => {
  it("offers only the days the server accepts", () => {
    expect(deletionDateLimits(new Date("2026-12-28T23:30:00Z"))).toEqual({first: "2026-12-29", usual: "2027-01-27", last: "2027-03-28"});
  });
  it("only says nothing was deleted when the first try stopped at a check", () => {
    expect(mayBePartlyDeleted({failedStep: "checking_active_orders", attemptCount: 1})).toBe(false);
    expect(mayBePartlyDeleted({failedStep: "checking_active_orders", attemptCount: 2})).toBe(true);
    expect(mayBePartlyDeleted({failedStep: "deleting_storage", attemptCount: 1})).toBe(true);
    expect(mayBePartlyDeleted({failedStep: null, attemptCount: 1})).toBe(true);
  });
  it("names every status, and filters only by the ones with a list", () => {
    expect(["approved", "processing", "cancelled"].map((status) => deletionStatus(status).label)).toEqual(["Scheduled", "Deleting now", "Account kept"]);
    expect([deletionStatusFrom("failed"), deletionStatusFrom("cancelled"), deletionStatusFrom(null)]).toEqual(["failed", null, null]);
  });
  it("names reasons in plain words", () => {
    expect(["no_longer_needed", "new_reason"].map(deletionReason)).toEqual(["No longer needs it", "New reason"]);
  });
});
