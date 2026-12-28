import type {StoreAnalyticsPeriod} from "@/services/store/storeWorkspaceClientService";

export interface ChartColumn {
  key: string;
  /** Full name, shown when the column is pointed at. */
  label: string;
  /** Short name under the column, or an empty string for none. */
  tick: string;
  /** Hidden on phones, where there is no room for every name. */
  minorTick?: boolean;
  value: number;
}

/** The smallest round, even number of orders that fits every column. */
export function chartAxisMax(values: number[]): number {
  const highest = Math.max(0, ...values);
  for (let unit = 1; ; unit *= 10) {
    const top = [1.2, 1.6, 2, 4, 6, 8, 10].map((step) => step * unit).find((candidate) => candidate % 2 === 0 && candidate >= highest);
    if (top) return top;
  }
}

export function formatHour(hour: number): string {
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

/** Server keys are store-local days (2026-12-28), or months (2026-12) for a year. */
export function orderColumns(series: Array<{label: string; value: number}>, period: StoreAnalyticsPeriod): ChartColumn[] {
  return series.map((entry, index) => {
    const date = new Date(period === "year" ? `${entry.label}-01T12:00:00Z` : `${entry.label}T12:00:00Z`);
    const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", {...options, timeZone: "UTC"}).format(date);
    if (period === "year") return {key: entry.label, label: format({month: "long", year: "numeric"}), tick: format({month: "short"}), minorTick: index % 2 === 1, value: entry.value};
    return {
      key: entry.label,
      label: format({weekday: "short", month: "short", day: "numeric"}),
      tick: period === "week" ? format({weekday: "short"}) : index % 7 === 0 ? String(date.getUTCDate()) : "",
      value: entry.value,
    };
  });
}

export function hourColumns(peakHours: number[]): ChartColumn[] {
  return peakHours.map((value, hour) => ({
    key: String(hour),
    label: `${formatHour(hour)} – ${formatHour((hour + 1) % 24)}`,
    tick: hour % 6 === 0 ? formatHour(hour) : "",
    value,
  }));
}

/** "Dec 28 – Jan 3, 2027": the end is the first moment after the period. */
export function formatPeriodRange(start: string, end: string, timeZone: string): string {
  const first = new Date(start);
  const last = new Date(new Date(end).getTime() - 1);
  if (Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) return "";
  const format = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", {...options, timeZone}).format(date);
  return `${format(first, {month: "short", day: "numeric"})} – ${format(last, {month: "short", day: "numeric", year: "numeric"})}`;
}
