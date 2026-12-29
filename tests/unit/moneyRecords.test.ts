import {describe, expect, it} from "vitest";
import type {AdminMoneyRecord} from "@/types/adminWorkspace";
import {moneyRecord, moneyStatus} from "@/utils/moneyRecords";

const now = Date.parse("2026-12-28T12:00:00Z");
const saved: AdminMoneyRecord = {
  id: "m", orderId: "o", orderNumber: "LIA-1", storeName: "Sample Market", driverName: "Dan Driver", customerName: "Ada Example",
  currency: "usd", status: "completed", lastError: null, date: null, recipientType: "driver", attemptCount: 1, scope: "partial", reason: "missing_items",
  amount: 419, storeAmount: 4925, driverAmount: 419,
};

describe("money records", () => {
  it("calls money stuck only when it is unsent and unchanged for a day", () => {
    expect(moneyStatus("eligible", "2026-08-13T19:43:00Z", now)).toBe("stuck");
    expect(moneyStatus("processing", "2026-12-26T12:00:00Z", now)).toBe("stuck");
    expect(moneyStatus("eligible", "2026-12-28T11:50:00Z", now)).toBe("waiting");
    expect(moneyStatus("completed", "2026-08-13T19:43:00Z", now)).toBe("done");
    expect(moneyStatus("failed", "2026-08-13T19:43:00Z", now)).toBe("failed");
    expect(moneyStatus("pending", null, now)).toBe("waiting");
  });
  it("names and prices each kind of record", () => {
    expect(moneyRecord("payouts", saved, now)).toMatchObject({title: "Driver payout", detail: "Dan Driver", amount: "$4.19", status: "done"});
    expect(moneyRecord("payouts", {...saved, recipientType: "store"}, now)).toMatchObject({title: "Store payout", detail: "Sample Market"});
    expect(moneyRecord("orders", {...saved, status: "pending", date: "2026-08-01T00:00:00Z"}, now)).toMatchObject({amount: "$53.44", detail: "Sample Market $49.25 + driver $4.19", status: "waiting"});
    expect(moneyRecord("refunds", {...saved, status: "partially_completed"}, now)).toMatchObject({title: "Partial refund", detail: "Ada Example · Missing items", status: "partial"});
  });
});
