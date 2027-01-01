import type {AdminHome} from "@/types/adminWorkspace";
import {ORDER_STEPS} from "@/utils/adminHome";

interface OrderStopsProps {
  /** How many orders are at each stop, or nothing while it loads or for someone who can't see it. */
  orders?: AdminHome["orders"];
  value: string;
  onChange: (status: string) => void;
}

/** The orders under way, as five stops on the road. Pressing a stop lists its orders. */
export function OrderStops({orders, value, onChange}: OrderStopsProps) {
  const last = ORDER_STEPS.length - 1;

  return (
    <section aria-labelledby="stops-heading" className="rounded-3xl border border-slate-200/80 bg-white px-2 py-5 sm:px-6">
      <h2 id="stops-heading" className="px-2 text-base font-semibold text-slate-900 sm:px-0">Orders right now</h2>
      <ol className="mt-4 grid grid-cols-5">
        {ORDER_STEPS.map(({status, label, note}, index) => {
          const count = orders?.[status];
          const chosen = status === value;
          return (
            <li key={status} className="relative min-w-0">
              {/* Each stop draws its own piece of the road, so the stops always fit. */}
              <span aria-hidden="true" className={`absolute top-3 h-4 sm:top-4 bg-orange-600 ${index === 0 ? "left-1/2 right-0" : index === last ? "left-0 right-1/2" : "inset-x-0"}`}><span className="absolute inset-x-0 top-[7px] border-t-2 border-dashed border-orange-200" /></span>
              <button
                data-admin-read-action
                type="button"
                aria-pressed={chosen}
                onClick={() => onChange(status)}
                className="group relative flex w-full flex-col items-center rounded-2xl pb-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              >
                <span className={`flex h-10 min-w-10 items-center justify-center rounded-full border-4 px-1 text-sm font-bold tabular-nums transition-colors sm:h-12 sm:min-w-12 sm:text-base ${
                  chosen ? "border-orange-200 bg-orange-700 text-white" : count ? "border-orange-700 bg-white text-orange-700 group-hover:bg-orange-50" : "border-white bg-slate-100 text-slate-500 group-hover:bg-orange-50"
                }`}>{count === undefined ? "–" : count > 99 ? "99+" : count}</span>
                <span className={`mt-1.5 text-[11px] leading-4 tracking-tight sm:text-sm sm:tracking-normal ${chosen ? "font-bold text-orange-700" : "font-semibold text-slate-900"}`}>{label}</span>
                <span className="hidden text-xs text-slate-500 md:block">{note}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
