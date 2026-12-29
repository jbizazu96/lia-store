import {describe, expect, it} from "vitest";
import {matchesMoneySearch, moneyRecords, moneyStatus} from "@/utils/moneyRecords";

const now = Date.parse("2026-12-28T12:00:00Z");

describe("money records", () => {
  it("calls money stuck only when it is unsent and unchanged for a day", () => {
    expect(moneyStatus("eligible", "2026-08-13T19:43:00Z", now)).toBe("stuck");
    expect(moneyStatus("processing", "2026-12-26T12:00:00Z", now)).toBe("stuck");
    expect(moneyStatus("eligible", "2026-12-28T11:50:00Z", now)).toBe("waiting");
    expect(moneyStatus("completed", "2026-08-13T19:43:00Z", now)).toBe("done");
    expect(moneyStatus("failed", "2026-08-13T19:43:00Z", now)).toBe("failed");
    expect(moneyStatus("pending", null, now)).toBe("waiting");
  });
  it("names, prices and finds each kind of record", () => {
    const {payouts, orders, refunds} = moneyRecords({
      metrics: {completedTransferAmount: 0, pendingTransferAmount: 0, failedTransfers: 0, pendingRefunds: 0},
      transfers: [{id: "t", orderId: "o", orderNumber: "LIA-1", recipientType: "driver", recipientId: "d", amount: 419, currency: "usd", status: "completed", attemptCount: 1, lastError: null, updatedAt: null, completedAt: null}],
      settlements: [{id: "s", orderId: "o", orderNumber: "LIA-1", storeAmount: 4925, driverAmount: 419, currency: "usd", status: "pending", createdAt: "2026-08-01T00:00:00Z", completedAt: null}],
      refunds: [{id: "r", orderId: "o", orderNumber: null, scope: "partial", reason: "missing_items", amount: 1099, currency: "usd", status: "partially_completed", lastError: null, updatedAt: null, completedAt: null}],
    }, now);
    expect(payouts[0]).toMatchObject({title: "Driver payout", amount: "$4.19", status: "done"});
    expect(orders[0]).toMatchObject({amount: "$53.44", detail: "Store $49.25 + driver $4.19", status: "waiting"});
    expect(refunds[0]).toMatchObject({title: "Partial refund", detail: "Missing items", status: "partial"});
    expect(matchesMoneySearch(payouts[0], "lia-1")).toBe(true);
    expect(matchesMoneySearch(refunds[0], "10.99")).toBe(true);
    expect(matchesMoneySearch(refunds[0], "lia-1")).toBe(false);
  });
});
