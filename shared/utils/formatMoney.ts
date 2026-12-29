const usd = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD"});

/** Formats a dollar amount with thousands separators, such as $48,210.40. */
export function formatMoney(value: number): string {
  return usd.format(Number.isFinite(value) ? value : 0);
}
