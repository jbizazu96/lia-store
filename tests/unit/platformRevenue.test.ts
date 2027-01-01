import {describe, expect, it} from "vitest";
import type {AdminDailyFinanceReport} from "@/types/adminWorkspace";
import {dayResult, daysCsv, filterDays, lastFullDay, liaLines, reportDayLabel, revenueParts, storeLines, type StoreRevenue} from "@/utils/platformRevenue";

const sum = (lines: Array<{amount: number}>) => lines.reduce((all, {amount}) => all + amount, 0);
const store: StoreRevenue = {
  storeId: "s", storeName: "S", orderCount: 2, grossCustomerPayments: 12000, grossProductSales: 10000, salesTaxCollected: 600, storeCommission: 1500, storeAllocation: 9000,
  storeRefundReversals: 800, netStoreAllocation: 8200, driverAllocation: 900, driverTips: 200, customerRefunds: 1000, liaRevenue: 2100, liaRefundImpact: 200, stripeProcessingFees: 380, netLiaRevenue: 1520,
};
const day = (date: string, orderCount: number, discrepancyAmount: number): AdminDailyFinanceReport => ({
  id: date, date, orderCount, discrepancyAmount, reconciled: discrepancyAmount === 0, expectedTransfers: 5000, ledgerEventCount: 0, generatedAt: null,
  totals: {customerPayments: 6050, platformRevenue: 1050, stripeFees: 205, refunds: 0, storeAllocated: 4500, driverAllocated: 500, transfersCompleted: 5000 - discrepancyAmount},
});

describe("platform revenue", () => {
  it("adds up to what LIA and the store keep", () => {
    const revenue = {grossCustomerPayments: 110334, grossPlatformRevenue: 19899, refundAmount: 0, platformRefundImpact: 0, stripeProcessingFees: 3731, netPlatformRevenue: 16168, salesTaxCollected: 5127, driverTipsCollected: 3200, participantTransfersCompleted: 90435};
    const parts = revenueParts({window: {allocationCount: 22, limited: false}, revenue, stores: []});
    expect(sum(parts)).toBe(revenue.grossCustomerPayments);
    expect(parts[0].amount).toBe(revenue.participantTransfersCompleted);
    expect(parts.find(({lia}) => lia)?.amount).toBe(revenue.netPlatformRevenue);
    expect(sum(storeLines(store))).toBe(store.netStoreAllocation);
    expect(storeLines(store)[1]).toEqual({label: "LIA commission", amount: -1600});
    expect(sum(liaLines(store))).toBe(store.netLiaRevenue);
  });
  it("explains and filters days", () => {
    const days = [day("2026-12-27", 0, 0), day("2026-12-26", 2, 1250), day("2026-12-25", 1, -300)];
    expect(days.map(dayResult)).toEqual(["Matches", "$12.50 not paid out yet", "$3.00 more paid out than expected"]);
    expect(filterDays(days, "orders")).toHaveLength(2);
    expect(filterDays(days, "check")).toHaveLength(2);
    expect(reportDayLabel("2026-12-27")).toBe("Sun, Dec 27, 2026");
    expect(lastFullDay(Date.parse("2026-12-29T03:00:00Z"))).toBe("2026-12-28");
  });
  it("downloads amounts in dollars", () => {
    expect(daysCsv([day("2026-12-26", 2, 1250)]).split("\n")[1]).toBe("2026-12-26,2,60.50,10.50,2.05,0.00,50.00,37.50,12.50,no");
  });
});
