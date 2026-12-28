import {TrendingDown, TrendingUp} from "lucide-react";

interface GrowthComparisonProps {
  /** Null when the earlier period had nothing to compare with. */
  value: number | null;
  /** The earlier period, such as "last week". */
  previous: string;
  /** Whether the server compared up to the same day and time. */
  samePoint: boolean;
  /** What is counted, such as "orders". */
  noun: string;
  onDark?: boolean;
}

export function GrowthComparison({value, previous, samePoint, noun, onDark}: GrowthComparisonProps) {
  if (value === null) return <span>No {noun} by this point {previous}</span>;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <GrowthBadge value={value} onDark={onDark} /> vs {samePoint ? "same point " : ""}{previous}
    </span>
  );
}

function GrowthBadge({value, onDark = false}: {value: number; onDark?: boolean}) {
  const Icon = value < 0 ? TrendingDown : TrendingUp;
  const tone = onDark
    ? "bg-white/20 text-white"
    : value < 0
      ? "bg-red-50 text-red-700"
      : value > 0
        ? "bg-green-50 text-green-700"
        : "bg-slate-100 text-slate-600";

  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${tone}`}>
      {value !== 0 && <Icon aria-hidden="true" className="h-3.5 w-3.5" />}
      {value > 0 ? "+" : ""}{value.toFixed(1)}%
    </span>
  );
}
