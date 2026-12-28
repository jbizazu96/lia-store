import type {StoreWording} from "@/config/storeWording";
import {formatMoney} from "@/utils/formatMoney";
import {unsettledOrderAmount} from "@/utils/storeEarnings";

interface EarningsBreakdownProps {
  totals: {grossMerchandiseSales: number; salesTax: number; storeCommission: number; grossStoreEarnings: number};
  refunds: number;
  net: number;
  caption: string;
  wording: Pick<StoreWording, "kind" | "business">;
}

/** Card that goes from sales down to net earnings. */
export function EarningsBreakdown({totals, refunds, net, caption, wording}: EarningsBreakdownProps) {
  const unsettled = unsettledOrderAmount(totals);
  const rows = [
    {label: wording.kind === "restaurant" ? "Food sales" : "Product sales", value: formatMoney(totals.grossMerchandiseSales)},
    {label: "Sales tax", note: `Collected and passed to your ${wording.business}`, value: `+${formatMoney(totals.salesTax)}`},
    ...(unsettled > 0 ? [{label: "Orders not settled yet", note: "Paid orders still open, or cancelled before settling", value: `−${formatMoney(unsettled)}`}] : []),
    {label: "LIA commission", value: `−${formatMoney(totals.storeCommission)}`},
    ...(refunds > 0 ? [{label: "Refunds", value: `−${formatMoney(refunds)}`}] : []),
  ];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <h3 className="text-base font-semibold text-slate-900">How it adds up</h3>
      <p className="mt-1 text-sm text-slate-500">{caption}</p>
      <dl className="mt-4 divide-y divide-slate-100">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4 py-3 text-sm">
            <dt className="min-w-0 text-slate-700">
              {row.label}
              {row.note && <span className="mt-0.5 block text-xs text-slate-500">{row.note}</span>}
            </dt>
            <dd className="shrink-0 font-medium tabular-nums text-slate-900">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 flex items-center justify-between gap-4 rounded-xl bg-orange-50 px-4 py-3">
        <span className="text-sm font-semibold text-orange-900">Net earnings</span>
        <span className="text-xl font-bold tabular-nums text-orange-700">{formatMoney(net)}</span>
      </p>
    </section>
  );
}
