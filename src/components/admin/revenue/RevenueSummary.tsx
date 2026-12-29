import {Bike, HandCoins, ReceiptText, RotateCcw} from "lucide-react";
import {cardClass, MoneyBreakdown} from "@/components/admin/revenue/RevenueParts";
import type {AdminLiaFinanceReport} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";
import {revenueLines} from "@/utils/platformRevenue";

export function RevenueSummary({report}: {report: AdminLiaFinanceReport}) {
  const {revenue, window: {allocationCount: orders}} = report;
  const share = revenue.grossCustomerPayments > 0 ? revenue.netPlatformRevenue / revenue.grossCustomerPayments : 0;
  const facts = [
    {label: "Sent to stores and drivers", value: revenue.participantTransfersCompleted, icon: HandCoins},
    {label: "Refunded to customers", value: revenue.refundAmount, icon: RotateCcw},
    {label: "Sales tax passed to stores", value: revenue.salesTaxCollected, icon: ReceiptText},
    {label: "Tips passed to drivers", value: revenue.driverTipsCollected, icon: Bike},
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
      <div className="flex flex-col gap-4 lg:gap-5">
        <section aria-labelledby="kept-heading" className="rounded-2xl bg-gradient-to-br from-orange-600 to-orange-700 p-5 text-white sm:p-7">
          <h2 id="kept-heading" className="text-sm font-medium">LIA has kept</h2>
          <p className="mt-2 break-words text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{formatCents(revenue.netPlatformRevenue)}</p>
          <p className="mt-3 text-sm">
            {orders === 0 ? "No finished orders in this period" : `${new Intl.NumberFormat("en-US", {style: "percent", maximumFractionDigits: 1}).format(share)} of what customers paid, from ${orders.toLocaleString("en-US")} ${orders === 1 ? "order" : "orders"}`}
          </p>
        </section>
        <section aria-labelledby="passed-heading" className={`${cardClass} flex-1 p-5 sm:p-6`}>
          <h2 id="passed-heading" className="text-base font-semibold text-slate-900">Money that isn’t LIA’s</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {facts.map(({label, value, icon: Icon}) => (
              <li key={label} className="flex items-center gap-3 py-3">
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Icon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1 text-sm text-slate-700">{label}</span>
                <span className="text-sm font-semibold tabular-nums text-slate-900">{formatCents(value)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section aria-labelledby="adds-heading" className={`${cardClass} p-5 sm:p-6`}>
        <h2 id="adds-heading" className="text-base font-semibold text-slate-900">How it adds up</h2>
        <div className="mt-2"><MoneyBreakdown lines={revenueLines(report)} result={{label: "LIA keeps", amount: revenue.netPlatformRevenue}} /></div>
        <p className="mt-4 text-xs leading-5 text-slate-500">Each order keeps the commission it was sold with, so changing the commission never changes these numbers.</p>
      </section>
    </div>
  );
}
