import type {SettingsValues} from "@/hooks/useSettingsForm";
import {numberProblem, textToNumber, type NumberRule} from "@/utils/settingsNumbers";

export const formatCents = (cents: number) => new Intl.NumberFormat("en-US", {style: "currency", currency: "USD"}).format(cents / 100);

/* Every price setting, under the name it is saved with. */
export const PRICE_RULES = {
  baseDeliveryFeeCents: {label: "Delivery fee", kind: "money", min: 0},
  baseDistanceMiles: {label: "Distance it covers", kind: "miles", min: 0},
  costPerMileCents: {label: "Each extra mile", kind: "money", min: 0},
  maxRadiusMiles: {label: "Farthest delivery", kind: "miles", min: 1},
  freeDeliveryMinimumCents: {label: "Free delivery from", kind: "money", min: 0},
  peakSurchargeCents: {label: "Extra at busy times", kind: "money", min: 0},
  serviceFeeRate: {label: "Service fee", kind: "percent", min: 0, max: 100},
  minimumServiceFeeCents: {label: "Lowest service fee", kind: "money", min: 0},
  maximumServiceFeeCents: {label: "Highest service fee", kind: "money", min: 0},
  defaultMinimumOrderCents: {label: "Smallest order", kind: "money", min: 0},
  driverMinimumPayCents: {label: "Lowest pay for a delivery", kind: "money", min: 0},
  freeDeliveryDriverIncentiveWithoutTipCents: {label: "Free delivery, no tip", kind: "money", min: 0},
  freeDeliveryDriverIncentiveWithTipCents: {label: "Free delivery, with a tip", kind: "money", min: 0},
  pickupMinimumOrderCents: {label: "Smallest pickup order", kind: "money", min: 0},
  pickupPreparationMinutes: {label: "Usual preparation time", kind: "minutes", min: 5, max: 240},
  pickupServiceFeeRate: {label: "Service fee", kind: "percent", min: 0, max: 100},
  pickupMinimumServiceFeeCents: {label: "Lowest service fee", kind: "money", min: 0},
  pickupMaximumServiceFeeCents: {label: "Highest service fee", kind: "money", min: 0},
  pickupMaximumDistanceMiles: {label: "Farthest pickup outside their area", kind: "miles", min: 1},
} as const satisfies Record<string, NumberRule>;

export type PriceField = keyof typeof PRICE_RULES;
export const PRICE_FIELDS = Object.keys(PRICE_RULES) as PriceField[];

/** Prices that don't fit together. The server refuses these too, but without saying why. */
export function priceProblems(values: SettingsValues): Record<string, string> {
  const amount = (field: PriceField) => textToNumber(String(values[field]), PRICE_RULES[field]);
  return {
    ...(amount("baseDistanceMiles") > amount("maxRadiusMiles") ? {baseDistanceMiles: `Use ${amount("maxRadiusMiles")} miles or less, the farthest delivery.`} : {}),
    ...(amount("driverMinimumPayCents") > amount("baseDeliveryFeeCents") ? {driverMinimumPayCents: `Use ${formatCents(amount("baseDeliveryFeeCents"))} or less, the delivery fee.`} : {}),
    ...(amount("minimumServiceFeeCents") > amount("maximumServiceFeeCents") ? {maximumServiceFeeCents: "Use at least the lowest service fee."} : {}),
    ...(amount("pickupMinimumServiceFeeCents") > amount("pickupMaximumServiceFeeCents") ? {pickupMaximumServiceFeeCents: "Use at least the lowest service fee."} : {}),
  };
}

export interface PriceExample {
  subtotalCents: number;
  miles: number;
  deliveryCents: number;
  serviceCents: number;
  /** Set when these prices would not allow the order. */
  refused: "distance" | "minimum" | null;
}

/** What a customer would pay for one delivery with the typed prices, or null while a number is missing. */
export function priceExample(values: SettingsValues, subtotalCents: number, miles: number): PriceExample | null {
  const needed: PriceField[] = ["baseDeliveryFeeCents", "baseDistanceMiles", "costPerMileCents", "maxRadiusMiles", "freeDeliveryMinimumCents", "peakSurchargeCents", "serviceFeeRate", "minimumServiceFeeCents", "maximumServiceFeeCents", "defaultMinimumOrderCents"];
  if (needed.some((field) => numberProblem(String(values[field] ?? ""), PRICE_RULES[field]))) return null;
  const amount = (field: PriceField) => textToNumber(String(values[field]), PRICE_RULES[field]);
  const extraMiles = Math.max(0, miles - amount("baseDistanceMiles"));
  const delivery = amount("baseDeliveryFeeCents") + Math.round(extraMiles * amount("costPerMileCents")) + (values.peakSurchargeEnabled === true ? amount("peakSurchargeCents") : 0);
  return {
    subtotalCents,
    miles,
    deliveryCents: subtotalCents >= amount("freeDeliveryMinimumCents") ? 0 : delivery,
    serviceCents: Math.max(amount("minimumServiceFeeCents"), Math.min(Math.round(subtotalCents * amount("serviceFeeRate")), amount("maximumServiceFeeCents"))),
    refused: miles > amount("maxRadiusMiles") ? "distance" : subtotalCents < amount("defaultMinimumOrderCents") ? "minimum" : null,
  };
}
