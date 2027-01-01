import type {AdminCommissionSettings, AdminDriverApplicationPolicy, AdminOrderDeliveryPolicy, AdminStoreApplicationPolicy} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminPrices";
import {numberToText} from "@/utils/settingsNumbers";

/* How LIA is set now, in a few words, for the page with all settings. */

export interface SavedSettings {
  prices?: Record<string, number | boolean> | null;
  commission?: AdminCommissionSettings;
  times?: AdminOrderDeliveryPolicy;
  stores?: AdminStoreApplicationPolicy;
  drivers?: AdminDriverApplicationPolicy;
}

export interface SettingNow {
  /** The number that matters most, for a large card. */
  value?: string;
  text: string;
}

const percent = (basisPoints: number) => `${numberToText(basisPoints, {kind: "basisPoints"})}%`;
const miles = (count: number) => `${count} ${count === 1 ? "mile" : "miles"}`;
const turnedOn = (documents: Record<string, boolean>) => Object.values(documents).filter(Boolean).length;
const documentsText = (count: number) => count === 0 ? "No documents" : `${count} ${count === 1 ? "document" : "documents"}`;

/** By the page's path. What didn't load is left out. */
export function settingsNow({prices, commission, times, stores, drivers}: SavedSettings): Record<string, SettingNow> {
  const fee = prices?.baseDeliveryFeeCents;
  const covers = prices?.baseDistanceMiles;
  const free = prices?.freeDeliveryMinimumCents;
  return {
    ...(typeof fee === "number" && typeof covers === "number" ? {"customer-pricing": {
      value: formatCents(fee),
      text: `delivery up to ${miles(covers)}${typeof free === "number" ? `, free from ${formatCents(free).replace(/\.00$/, "")}` : ""}`,
    }} : {}),
    ...(commission ? {
      commissions: {value: percent(commission.defaultStoreCommissionBasisPoints), text: "of what a store sells goes to LIA"},
      "driver-payout": {value: percent(commission.defaultDriverCommissionBasisPoints), text: "of a delivery fee goes to LIA"},
    } : {}),
    ...(times ? {"order-delivery": {text: `${times.defaultPreparationMinutes} minutes to prepare, ${times.minutesPerMile} to drive each mile`}} : {}),
    ...(stores ? {"store-applications": {text: `${turnedOn(stores.requiredDocuments)} photos and documents${stores.requireStripeAccount ? " and a Stripe account" : ""}`}} : {}),
    ...(drivers ? {"driver-applications": {text: `${drivers.minimumAge} or older, ${documentsText(turnedOn(drivers.requiredDocuments)).toLowerCase()}${drivers.requireStripeAccount ? " and a Stripe account" : ""}`}} : {}),
  };
}
