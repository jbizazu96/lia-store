import {ChevronLeft, ChevronRight} from "lucide-react";

interface StorePaginationProps {
  label: string;
  page: number;
  pageSize: number;
  visibleCount: number;
  /** Null when the total is unknown. */
  totalCount: number | null;
  hasNext: boolean;
  disabled: boolean;
  /** Keeps the phone layout on wide screens, for narrow columns. */
  stacked?: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

const buttonClass = "inline-flex h-11 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 sm:px-4 text-sm font-semibold text-slate-800 outline-none transition-colors hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 focus-visible:ring-2 focus-visible:ring-orange-500 disabled:pointer-events-none disabled:opacity-40";

export function StorePagination({label, page, pageSize, visibleCount, totalCount, hasNext, disabled, stacked = false, onPrevious, onNext}: StorePaginationProps) {
  const first = (page - 1) * pageSize + 1;
  const last = first + visibleCount - 1;
  const total = totalCount === null ? null : Math.max(totalCount, last);
  const format = (value: number) => value.toLocaleString("en-US");

  return (
    <nav aria-label={label} className={`flex flex-col items-center gap-3 ${stacked ? "" : "sm:flex-row sm:justify-between"}`}>
      <p className="text-sm tabular-nums text-slate-500">
        Showing {format(first)}–{format(last)}{total === null ? "" : ` of ${format(total)}`}
      </p>
      <div className={`flex w-full items-center justify-between gap-2 sm:gap-3 ${stacked ? "" : "sm:w-auto"}`}>
        <button data-admin-read-action type="button" onClick={onPrevious} disabled={disabled || page === 1} className={buttonClass}>
          <ChevronLeft aria-hidden="true" className="h-4 w-4" /> Previous
        </button>
        <span aria-live="polite" className="whitespace-nowrap text-sm font-medium tabular-nums text-slate-700">
          Page {format(page)}{total === null ? "" : ` of ${format(Math.max(page, Math.ceil(total / pageSize)))}`}
        </span>
        <button data-admin-read-action type="button" onClick={onNext} disabled={disabled || !hasNext} className={buttonClass}>
          Next <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
