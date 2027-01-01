import {Bike, HandCoins, ReceiptText, RotateCcw} from "lucide-react";
import {cardClass, ShareBar} from "@/components/admin/revenue/RevenueParts";
import type {AdminLiaFinanceReport} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminOrders";
import {revenueParts} from "@/utils/platformRevenue";

export function RevenueSummary({report}: {report: AdminLiaFinanceReport}) {
  const {revenue} = report;
  const paid = revenue.grossCustomerPayments;
  const facts = [
    {label: "Sent to stores and drivers", value: revenue.participantTransfersCompleted, icon: HandCoins},
    {label: "Refunded to customers", value: revenue.refundAmount, icon: RotateCcw},
    {label: "Sales tax passed to stores", value: revenue.salesTaxCollected, icon: ReceiptText},
    {label: "Tips passed to drivers", value: revenue.driverTipsCollected, icon: Bike},
  ];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-5 lg:gap-5">
      <section aria-labelledby="goes-heading" className={`${cardClass} p-5 sm:p-6 lg:col-span-3`}>
        <h2 id="goes-heading" className="text-lg font-semibold text-slate-900">Where the money went</h2>
        <p className="mt-1 text-sm text-slate-600">Customers paid <span className="font-semibold tabular-nums text-slate-900">{formatCents(paid)}</span></p>
        <dl className="mt-5 space-y-5">
          {revenueParts(report).map(({label, note, amount, lia}) => (
            <div key={label}>
              <div className="flex items-start justify-between gap-4">
                <dt className="min-w-0">
                  <span className={`block font-semibold ${lia ? "text-orange-700" : "text-slate-900"}`}>{label}</span>
                  <span className="block text-sm text-slate-600">{note}</span>
                </dt>
                <dd className="shrink-0 text-right">
                  <span className={`block font-semibold tabular-nums ${lia ? "text-orange-700" : "text-slate-900"}`}>{formatCents(amount)}</span>
                  {paid > 0 && <span className="block text-sm tabular-nums text-slate-600">{formatCents(amount / paid * 10_000)} of $100</span>}
                </dd>
              </div>
              <div className="mt-2"><ShareBar share={paid > 0 ? amount / paid : 0} lia={lia === true} /></div>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-xs leading-5 text-slate-500">Each order keeps the commission it was sold with, so changing the commission never changes these numbers.</p>
      </section>
      <section aria-labelledby="passed-heading" className={`${cardClass} p-5 sm:p-6 lg:col-span-2`}>
        <h2 id="passed-heading" className="text-lg font-semibold text-slate-900">Money that isn’t LIA’s</h2>
        <ul className="mt-2 divide-y divide-slate-100">
          {facts.map(({label, value, icon: Icon}) => (
            <li key={label} className="flex items-center gap-3 py-3.5">
              <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><Icon className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1 text-sm text-slate-700">{label}</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">{formatCents(value)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
