/** One message, as a chat shows it. */
export interface ChatLine {
  id: string;
  /** "mine" is on the right, "theirs" on the left, and a note only administrators see. */
  side: "mine" | "theirs" | "note";
  /** Shown above the bubble when it isn't clear who wrote. */
  sender: string;
  text: string;
  /** Null while it is being sent. */
  at: string | null;
  state?: "sending" | "failed";
}

export interface ChatGroup {
  key: string;
  side: ChatLine["side"];
  sender: string;
  lines: ChatLine[];
}

export interface ChatDay {
  key: string;
  label: string;
  groups: ChatGroup[];
}

/** Messages from one person within this time stand together. */
const TOGETHER_MS = 5 * 60_000;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

function dayLabel(date: Date, now: Date): string {
  const days = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", {weekday: "long", month: "long", day: "numeric", ...(date.getFullYear() === now.getFullYear() ? {} : {year: "numeric"})}).format(date);
}

/** Messages under the day they were written, with one person's messages in a row together. */
export function chatDays(lines: ChatLine[], now = new Date()): ChatDay[] {
  const days: ChatDay[] = [];
  let last: ChatLine | null = null;
  const time = (line: ChatLine) => line.at ? new Date(line.at) : now;
  for (const line of lines) {
    const key = startOfDay(time(line)).toDateString();
    let day = days.at(-1);
    if (day?.key !== key) {
      days.push(day = {key, label: dayLabel(time(line), now), groups: []});
      last = null;
    }
    const group = day.groups.at(-1);
    const together = group && last && last.side === line.side && last.sender === line.sender && time(line).getTime() - time(last).getTime() < TOGETHER_MS;
    if (together) group.lines.push(line);
    else day.groups.push({key: line.id, side: line.side, sender: line.sender, lines: [line]});
    last = line;
  }
  return days;
}

/** A message on its way to the server. */
export interface PendingLine {
  id: string;
  text: string;
  side: "mine" | "note";
  state: "sending" | "sent" | "failed";
  /** The newest message there was when it was written. */
  after: number;
}

const sentAt = ({at}: ChatLine) => at ? new Date(at).getTime() : 0;

/** When the newest message was written. Private notes don't count, because nobody is told about them. */
export const newestAt = (lines: ChatLine[]): number =>
  lines.reduce((newest, line) => line.side === "note" ? newest : Math.max(newest, sentAt(line)), 0);

/**
 * The messages that aren't saved yet. One that the server already has is left
 * out, also when its answer got lost on the way, so nobody sends it twice.
 */
export function unsavedLines(pending: PendingLine[], saved: ChatLine[]): PendingLine[] {
  const used = new Set<string>();
  return pending.filter(({text, side, after}) => {
    const found = saved.find((line) => !used.has(line.id) && line.side === side && line.text === text && sentAt(line) > after);
    if (found) used.add(found.id);
    return !found;
  });
}
