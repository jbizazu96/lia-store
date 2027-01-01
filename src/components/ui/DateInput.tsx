import {CalendarDays, Clock} from "lucide-react";
import type {ComponentProps} from "react";

const KINDS = {
  date: {what: " a date", Icon: CalendarDays},
  "datetime-local": {what: " a date and time", Icon: CalendarDays},
  time: {what: " a time", Icon: Clock},
} as const;

export type DateInputType = keyof typeof KINDS;

export const isDateInputType = (type: string | undefined): type is DateInputType => type !== undefined && type in KINDS;

/**
 * The browser's own date and time field, with an icon and words while it is empty:
 * an iPhone shows nothing there, and lets the field grow out of its card.
 * The rest of its look is `.date-input` in globals.css.
 */
export function DateInput({type, wrapperClassName = "", ...input}: Omit<ComponentProps<"input">, "type" | "value"> & {
  type: DateInputType;
  value: string;
  /** For the field's place and width. Beside something else it needs a width. */
  wrapperClassName?: string;
}) {
  const {what, Icon} = KINDS[type];
  return (
    <span className={`date-input ${type === "time" ? "date-input-time" : ""} relative block min-w-0 ${wrapperClassName}`}>
      <input {...input} type={type} data-empty={input.value ? undefined : ""} />
      {!input.value && <span aria-hidden="true" className="date-input-empty">Choose<span>{what}</span></span>}
      <Icon aria-hidden="true" className="date-input-icon" />
    </span>
  );
}
