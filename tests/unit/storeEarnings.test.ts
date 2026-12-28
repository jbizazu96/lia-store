import {describe, expect, it} from "vitest";
import {unsettledOrderAmount} from "@/utils/storeEarnings";

describe("unsettledOrderAmount", () => {
  it("returns the sales and tax of orders that are not settled", () => {
    /* One settled order (100 + 5 tax, 10 commission) and one open order (20 + 1 tax). */
    expect(unsettledOrderAmount({grossMerchandiseSales: 120, salesTax: 6, storeCommission: 10, grossStoreEarnings: 95})).toBe(21);
  });

  it("is zero when every order is settled, without rounding noise", () => {
    expect(unsettledOrderAmount({grossMerchandiseSales: 0.1, salesTax: 0.2, storeCommission: 0, grossStoreEarnings: 0.3})).toBe(0);
  });

  it("never goes below zero", () => {
    expect(unsettledOrderAmount({grossMerchandiseSales: 10, salesTax: 0, storeCommission: 1, grossStoreEarnings: 12})).toBe(0);
  });
});
