/* Numbers in admin settings: how they are saved, typed and checked. */

export interface NumberRule {
  label: string;
  /** Money is saved in cents, "percent" as a fraction, and "basisPoints" as hundredths of a percent. */
  kind: "money" | "percent" | "basisPoints" | "miles" | "minutes" | "days" | "years" | "orders";
  min: number;
  max?: number;
}

const SCALE: Partial<Record<NumberRule["kind"], number>> = {money: 100, percent: 0.01, basisPoints: 100};

/** What the text box shows. Limits in a rule are in the same units as the box. */
export function numberToText(saved: unknown, {kind}: Pick<NumberRule, "kind">): string {
  if (typeof saved !== "number" || !Number.isFinite(saved)) return "";
  if (kind === "money") return (saved / 100).toFixed(2);
  if (kind === "percent" || kind === "basisPoints") return String(Number((saved / SCALE[kind]!).toFixed(2)));
  return String(saved);
}

const typedAmount = (text: string) => /^\d+(\.\d+)?$|^\.\d+$/.test(text.trim().replace(/,/g, "")) ? Number(text.trim().replace(/,/g, "")) : null;

/** The number to save. Only call it with text that has no problem. */
export function textToNumber(text: string, {kind}: Pick<NumberRule, "kind">): number {
  const amount = typedAmount(text) ?? 0;
  if (kind === "money" || kind === "basisPoints") return Math.round(amount * 100);
  if (kind === "percent") return Math.round(amount * 100) / 10_000;
  return amount;
}

export function numberProblem(text: string, {kind, min, max}: NumberRule): string | null {
  const amount = typedAmount(text);
  const hasCents = kind === "money" || kind === "percent" || kind === "basisPoints";
  const show = (value: number) => kind === "money" ? `$${value}` : kind === "percent" || kind === "basisPoints" ? `${value}%` : String(value);
  if (!text.trim() || amount === null) return kind === "money" ? "Enter an amount." : "Enter a number.";
  if (hasCents ? Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6 : !Number.isInteger(amount)) return hasCents ? "Use at most two decimals." : "Use a whole number.";
  if (amount < min || (max !== undefined && amount > max)) return max === undefined ? `Use ${show(min)} or more.` : `Use ${show(min)} to ${show(max)}.`;
  return null;
}
