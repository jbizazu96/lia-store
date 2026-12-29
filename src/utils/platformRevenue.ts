import type {AdminDailyFinanceReport, AdminLiaFinanceReport} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";

export type StoreRevenue = AdminLiaFinanceReport["stores"][number];
export type DayFilter = "orders" | "check" | "all";

export interface MoneyLine {
  label: string;
  note?: string;
  /** In cents. */
  amount: number;
  /** A running result, shown stronger. */
  total?: boolean;
}

/** From what customers paid down to what LIA keeps. Every line adds up to the next total. */
export function revenueLines({revenue}: AdminLiaFinanceReport): MoneyLine[] {
  return [
    {label: "Customers paid", amount: revenue.grossCustomerPayments},
    {
      label: "Stores and drivers",
      note: `Includes ${formatCents(revenue.salesTaxCollected)} sales tax and ${formatCents(revenue.driverTipsCollected)} tips`,
      amount: revenue.grossPlatformRevenue - revenue.grossCustomerPayments,
    },
    {label: "LIA’s share", amount: revenue.grossPlatformRevenue, total: true},
    {label: "Stripe fees", amount: -revenue.stripeProcessingFees},
    {label: "Refunds", note: "LIA’s part only", amount: -revenue.platformRefundImpact},
  ];
}

/**
 * A store always gets its sales, minus commission, plus sales tax. The commission is worked out
 * from that, because the server's own `storeCommission` misses orders saved without a rate.
 */
export function storeLines(store: StoreRevenue): MoneyLine[] {
  const commission = store.grossProductSales + store.salesTaxCollected - store.storeAllocation;
  return [
    {label: "Product sales", amount: store.grossProductSales},
    {label: "LIA commission", amount: -commission},
    {label: "Sales tax", amount: store.salesTaxCollected},
    ...(store.storeRefundReversals > 0 ? [{label: "Refunds", amount: -store.storeRefundReversals}] : []),
  ];
}

export function liaLines(store: StoreRevenue): MoneyLine[] {
  return [
    {label: "LIA’s share", note: "Commission and fees", amount: store.liaRevenue},
    {label: "Stripe fees", amount: -store.stripeProcessingFees},
    ...(store.liaRefundImpact > 0 ? [{label: "Refunds", amount: -store.liaRefundImpact}] : []),
  ];
}

export function filterDays(days: AdminDailyFinanceReport[], filter: DayFilter): AdminDailyFinanceReport[] {
  if (filter === "orders") return days.filter((day) => day.orderCount > 0);
  if (filter === "check") return days.filter((day) => !day.reconciled);
  return days;
}

/** The server's difference is positive when stores and drivers are still owed money. */
export function dayResult(day: Pick<AdminDailyFinanceReport, "discrepancyAmount">): string {
  if (day.discrepancyAmount > 0) return `${formatCents(day.discrepancyAmount)} not paid out yet`;
  if (day.discrepancyAmount < 0) return `${formatCents(-day.discrepancyAmount)} more paid out than expected`;
  return "Matches";
}

/** Reports use UTC days. */
export function reportDayLabel(date: string): string {
  return new Intl.DateTimeFormat("en-US", {weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC"}).format(new Date(`${date}T00:00:00Z`));
}

/** The last day that is over, as YYYY-MM-DD in UTC. */
export function lastFullDay(now: number): string {
  return new Date(now - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** A spreadsheet of the days, with amounts in dollars. */
export function daysCsv(days: AdminDailyFinanceReport[]): string {
  const dollars = (cents: number) => (cents / 100).toFixed(2);
  const rows = days.map((day) => [
    day.date, day.orderCount, dollars(day.totals.customerPayments), dollars(day.totals.platformRevenue), dollars(day.totals.stripeFees), dollars(day.totals.refunds),
    dollars(day.expectedTransfers), dollars(day.totals.transfersCompleted), dollars(day.discrepancyAmount), day.reconciled ? "yes" : "no",
  ]);
  return [["Date (UTC)", "Orders", "Customers paid", "LIA share", "Stripe fees", "Refunds", "Should be paid out", "Paid out", "Difference", "Matches"], ...rows].map((row) => row.join(",")).join("\n");
}
