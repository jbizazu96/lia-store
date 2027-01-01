import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {formatCents} from "@/utils/adminOrders";
import type {MoneyLine} from "@/utils/platformRevenue";

export const cardClass = requestCardClass;

/** Amounts that add up to a result at the bottom. */
export function MoneyBreakdown({lines, result}: {lines: MoneyLine[]; result: {label: string; amount: number}}) {
  return (
    <>
      <dl className="divide-y divide-slate-100">
        {lines.map(({label, note, amount}) => (
          <div key={label} className="flex items-start justify-between gap-4 py-3 text-sm text-slate-700">
            <dt className="min-w-0">
              {label}
              {note && <span className="mt-0.5 block text-xs text-slate-500">{note}</span>}
            </dt>
            <dd className="shrink-0 font-medium tabular-nums text-slate-900">{amount < 0 ? `−${formatCents(-amount)}` : formatCents(Math.abs(amount))}</dd>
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

/** How much one amount is of another. The number is always written beside it. */
export function ShareBar({share, lia = true}: {share: number; lia?: boolean}) {
  const width = Math.min(1, Math.max(0, share)) * 100;
  return (
    <span aria-hidden="true" className="block h-2.5 overflow-hidden rounded-full bg-slate-100">
      <span className={`block h-full rounded-full ${lia ? "bg-orange-600" : "bg-slate-400"}`} style={{width: `${width}%`, minWidth: width > 0 ? 4 : 0}} />
    </span>
  );
}
