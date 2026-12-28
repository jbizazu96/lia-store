interface EarningsTotals {
  grossMerchandiseSales: number;
  salesTax: number;
  storeCommission: number;
  grossStoreEarnings: number;
}

/**
 * Paid orders count in sales right away, but in commission and earnings only
 * once settled. This is the amount still waiting, so the breakdown adds up:
 * sales + tax − commission − unsettled − refunds = net earnings.
 */
export function unsettledOrderAmount(totals: EarningsTotals): number {
  const cents = (value: number) => Math.round(value * 100);
  return Math.max(0, cents(totals.grossMerchandiseSales) + cents(totals.salesTax) - cents(totals.storeCommission) - cents(totals.grossStoreEarnings)) / 100;
}
