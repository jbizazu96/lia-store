/* What the clock and calendar say in another time zone. */
interface LocalDateParts {
  weekday: string;
  year: string;
  month: string;
  day: string;
  hour: number;
  minute: number;
}

/* Creating a formatter is slow, and slots need hundreds of answers. */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timezone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "long",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timezone, formatter);
  }
  return formatter;
}

export function localParts(date: Date, timezone: string): LocalDateParts {
  const values = Object.fromEntries(
    formatterFor(timezone).formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    weekday: values.weekday,
    year: values.year,
    month: values.month,
    day: values.day,
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

export function dateKey(date: Date, timezone: string): string {
  const parts = localParts(date, timezone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}
