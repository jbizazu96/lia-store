import {formatCents} from "@/utils/adminOrders";
import type {MoneyLine} from "@/utils/platformRevenue";

export const cardClass = "rounded-2xl border border-slate-200/80 bg-white";

/** Amounts that add up to a result at the bottom. */
export function MoneyBreakdown({lines, result}: {lines: MoneyLine[]; result: {label: string; amount: number}}) {
  return (
    <>
      <dl className="divide-y divide-slate-100">
        {lines.map(({label, note, amount, total}) => (
          <div key={label} className={`flex items-start justify-between gap-4 py-3 text-sm ${total ? "font-semibold text-slate-900" : "text-slate-700"}`}>
            <dt className="min-w-0">
              {label}
              {note && <span className="mt-0.5 block text-xs font-normal text-slate-500">{note}</span>}
            </dt>
            <dd className={`shrink-0 tabular-nums text-slate-900 ${total ? "" : "font-medium"}`}>{amount < 0 ? `−${formatCents(-amount)}` : formatCents(Math.abs(amount))}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 flex items-center justify-between gap-4 rounded-xl bg-orange-50 px-4 py-3">
        <span className="text-sm font-semibold text-orange-900">{result.label}</span>
        <span className="text-lg font-bold tabular-nums text-orange-700">{formatCents(result.amount)}</span>
      </p>
    </>
  );
}
