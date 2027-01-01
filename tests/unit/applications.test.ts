import {describe, expect, it} from "vitest";
import {applicationStep, byTurn} from "../../functions/src/admin/applicationSteps";
import {expiryWarning, isLiasTurn, nextStepWords, turnHeading} from "@/utils/applications";

const paper = (reviewStatus: "pending" | "approved" | "rejected" = "approved", uploaded = true, required = true) => ({reviewStatus, uploaded, required});
const store = (change: Partial<Parameters<typeof applicationStep>[0]> = {}) => applicationStep({
  sent: true, isApproved: false, documents: [paper(), paper()], agreed: true, bankReady: false,
  approvalNeeds: {documents: true, bank: false}, marketplace: {isActive: false, needsDocuments: true}, ...change,
});
const driver = (change: Partial<Parameters<typeof applicationStep>[0]> = {}) => applicationStep({
  sent: true, isApproved: false, documents: [paper()], agreed: true, bankReady: true, approvalNeeds: {documents: true, bank: true}, ...change,
});

describe("what a store or driver waits for", () => {
  it("leads a store from its application to its customers", () => {
    expect(store({sent: false, documents: [paper("pending")]}).step).toBe("unsent");
    expect(store({documents: [paper("pending"), paper("pending"), paper("pending", true, false)]})).toMatchObject({step: "check", toCheck: 2, canApprove: false});
    expect(store({documents: [paper("rejected")]}).step).toBe("documents");
    expect(store({documents: [paper("pending", false)]})).toMatchObject({step: "documents", toCheck: 0});
    expect(store({agreed: false}).step).toBe("agreement");
    expect(store()).toMatchObject({step: "approve", canApprove: true, canShow: false});
    expect(store({isApproved: true}).step).toBe("bank");
    expect(store({isApproved: true, bankReady: true})).toMatchObject({step: "show", canShow: true});
    expect(store({isApproved: true, bankReady: true, marketplace: {isActive: true, needsDocuments: true}}).step).toBe("done");
  });
  it("lets a store be approved before its documents when the settings allow it", () => {
    const early = {approvalNeeds: {documents: false, bank: false}};
    expect(store({...early, documents: [paper("pending")]})).toMatchObject({step: "check", canApprove: true});
    expect(store({...early, documents: [paper("rejected")]})).toMatchObject({step: "documents", canApprove: true});
  });
  it("asks a driver for a bank account only when the settings do", () => {
    expect(driver({bankReady: false})).toMatchObject({step: "bank", canApprove: false});
    expect(driver({bankReady: false, approvalNeeds: {documents: true, bank: false}})).toMatchObject({step: "approve", canApprove: true});
    expect(driver({isApproved: true})).toMatchObject({step: "done", canShow: false});
  });
  it("puts LIA's turn first, then the longest wait", () => {
    const rows = [["d", "unsent", null], ["c", "documents", "2026-01-01"], ["b", "approve", "2026-03-01"], ["a", "check", "2026-02-01"]] as const;
    expect(rows.map(([id, step, submittedAt]) => ({id, step, submittedAt})).sort(byTurn).map(({id}) => id)).toEqual(["a", "b", "c", "d"]);
  });
  it("says it in plain words", () => {
    expect(nextStepWords({step: "check", toCheck: 1})).toBe("1 document to check");
    expect([isLiasTurn("approve"), isLiasTurn("bank")]).toEqual([true, false]);
    expect([turnHeading("driver", "check"), turnHeading("driver", "bank"), turnHeading("store", "unsent")]).toEqual(["Your turn", "Waiting for the driver", "Not sent yet"]);
  });
  it("warns about a document in its last month", () => {
    const now = new Date("2026-06-01T12:00:00");
    const warn = (date: string) => expiryWarning({label: "Driver license (front and back)", date}, now);
    expect(warn("2026-06-11")).toEqual({text: "Driver license expires in 10 days", expired: false});
    expect(warn("2026-06-01")?.text).toBe("Driver license expires today");
    expect(warn("2026-05-31")).toEqual({text: "Driver license expired", expired: true});
    expect(warn("2026-09-01")).toBeNull();
  });
});
