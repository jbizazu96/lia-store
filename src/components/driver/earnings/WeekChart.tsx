import {focusRing} from "@/components/store/StoreFormFields";
import type {DriverEarningsDay} from "@/types/driverWorkspace";
import {dayName, shortWeekday, wholeDollars} from "@/utils/driverEarningsWeek";
import {formatMoney} from "@/utils/formatMoney";

interface WeekChartProps {
  days: DriverEarningsDay[];
  selected: string | null;
  onSelect: (day: string | null) => void;
}

/** A column for each day, with its amount on top. Tapping one shows only that day's deliveries. */
export function WeekChart({days, selected, onSelect}: WeekChartProps) {
  const highest = Math.max(...days.map(({amount}) => amount));

  return (
    <div role="group" aria-label="Pay for each day" className="relative flex">
      <span aria-hidden="true" className="absolute inset-x-0 bottom-6 h-px bg-slate-300" />
      {days.map(({day, amount, deliveries}) => {
        const chosen = selected === day;
        return (
          <button
            key={day}
            type="button"
            disabled={deliveries === 0}
            aria-pressed={chosen}
            aria-label={`${dayName(day)}: ${formatMoney(amount)}, ${deliveries} ${deliveries === 1 ? "delivery" : "deliveries"}`}
            onClick={() => onSelect(chosen ? null : day)}
            className={`group flex min-w-0 flex-1 flex-col items-center rounded-lg enabled:cursor-pointer enabled:hover:bg-slate-900/5 ${chosen ? "bg-slate-900/5" : ""} ${focusRing}`}
          >
            <span className="flex h-40 w-full flex-col items-center justify-end">
              <span className={`mb-1 text-xs tabular-nums ${deliveries > 0 ? "font-semibold text-slate-900" : "text-slate-500"}`}>{wholeDollars(amount)}</span>
              {amount > 0 && (
                <span
                  className={`w-6 rounded-t transition-colors ${selected && !chosen ? "bg-orange-300" : "bg-orange-600"}`}
                  /* Room for the amount above the highest column. */
                  style={{height: `${Math.max(2, (amount / highest) * 84)}%`}}
                />
              )}
            </span>
            <span className={`flex h-6 items-end text-xs ${chosen ? "font-semibold text-slate-900" : "text-slate-500"}`}>{shortWeekday(day)}</span>
          </button>
        );
      })}
    </div>
  );
}
