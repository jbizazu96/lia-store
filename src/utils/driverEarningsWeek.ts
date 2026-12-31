import type {DriverEarnings} from "@/types/driverWorkspace";

type WeekPayment = DriverEarnings["payments"][number];

/* Days come as "2026-12-31", already where the driver works. */
const dayFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-US", {...options, timeZone: "UTC"});
  return (day: string) => format.format(new Date(`${day}T00:00:00Z`));
};

export const shortWeekday = dayFormat({weekday: "short"});
export const dayName = dayFormat({weekday: "long", month: "short", day: "numeric"});
const monthDay = dayFormat({month: "short", day: "numeric"});

/** "Dec 25 – 31", or "Dec 29 – Jan 4" across two months. */
export function weekRange(days: Array<{day: string}>): string {
  const first = days[0].day;
  const last = days[days.length - 1].day;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${monthDay(first)} – ${sameMonth ? Number(last.slice(8)) : monthDay(last)}`;
}

/** Whole dollars above a column; the exact amounts are in the list. */
export const wholeDollars = (amount: number): string => `$${Math.round(amount).toLocaleString("en-US")}`;

export function weekTotal({days}: Pick<DriverEarnings, "days">): number {
  return days.reduce((total, {amount}) => total + Math.round(amount * 100), 0) / 100;
}

/** Keeps the order of the list, newest day first. */
export function paymentsByDay(payments: WeekPayment[]): Array<{day: string; payments: WeekPayment[]}> {
  const groups: Array<{day: string; payments: WeekPayment[]}> = [];
  for (const payment of payments) {
    const last = groups[groups.length - 1];
    if (last?.day === payment.day) last.payments.push(payment);
    else groups.push({day: payment.day, payments: [payment]});
  }
  return groups;
}
