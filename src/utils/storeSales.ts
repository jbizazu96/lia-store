import type {StoreKind} from "@/config/storeKinds";
import {promotionService} from "@/services/promotion/promotionService";
import {STORE_SALE_LIMITS, type StoreSale, type StoreSaleProduct, type StoreSaleStatus, type StoreSaleType} from "@/types/storeSale";
import {formatOrderDate} from "@/utils/orderDisplay";
import {around, forDays, nth, weekend, type PromotionDates} from "@/utils/promotionIdeas";

export interface SaleInput {
  name: string;
  type: StoreSaleType;
  discountPercentage: number | null;
  discountAmount: number | null;
  productIds: string[];
  /** Null starts it now. */
  startsAt: string | null;
  /** Null keeps it on until the store ends it. */
  endsAt: string | null;
  tellCustomers: boolean;
}

/** It is planned, not on right away. */
export const startsLater = ({startsAt}: Pick<SaleInput, "startsAt">, now = Date.now()) => startsAt !== null && Date.parse(startsAt) > now;

/** What customers get: a part of the price off, dollars off, or every second one free. */
export type SaleOffer = "percent" | "dollars" | "bogo";

export interface SaleIdea {
  name: string;
  offer: SaleOffer;
  value?: string;
  dates: (now: Date) => PromotionDates;
  /** Only for this kind of business. */
  only?: StoreKind;
}

const tonight = (now: Date): PromotionDates => ({starts: null, ends: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59)});

export const SALE_IDEAS: SaleIdea[] = [
  {name: "Weekend sale", offer: "percent", value: "15", dates: weekend},
  {name: "Today only", offer: "percent", value: "20", dates: tonight},
  {name: "Buy 1, get 1 free", offer: "bogo", dates: forDays(7)},
  {name: "Clear old stock", offer: "percent", value: "40", dates: forDays(14), only: "grocery"},
  {name: "Dish of the week", offer: "percent", value: "15", dates: forDays(7), only: "restaurant"},
  {name: "New on our shelves", offer: "percent", value: "10", dates: forDays(14), only: "grocery"},
  {name: "New on our menu", offer: "percent", value: "10", dates: forDays(14), only: "restaurant"},
  {name: "New Year sale", offer: "percent", value: "15", dates: around(3, () => [0, 2])},
  {name: "Summer sale", offer: "percent", value: "15", dates: forDays(14)},
  {name: "Thanksgiving sale", offer: "percent", value: "15", dates: around(7, (year) => [10, nth(year, 10, 4, 4)])},
  {name: "Christmas sale", offer: "percent", value: "15", dates: around(10, () => [11, 24])},
];

export const saleIdeas = (kind: StoreKind) => SALE_IDEAS.filter(({only}) => !only || only === kind);

export const offerOf = (sale: Pick<StoreSale, "type" | "discountAmount">): SaleOffer =>
  sale.type === "bogo" ? "bogo" : sale.discountAmount === null ? "percent" : "dollars";

export function saleOfferText(sale: Pick<StoreSale, "type" | "discountAmount" | "discountPercentage">): string {
  if (sale.type === "bogo") return "Buy 1, get 1 free";
  return sale.discountAmount === null ? `${sale.discountPercentage}% off` : `$${sale.discountAmount.toFixed(2)} off`;
}

export function saleDatesText({startsAt, endsAt, stoppedAt}: Pick<StoreSale, "startsAt" | "endsAt" | "stoppedAt">, status: StoreSaleStatus): string {
  const show = (value: string) => formatOrderDate(new Date(value));
  if (status === "stopped" && stoppedAt) return `Turned off ${show(stoppedAt)}`;
  if (status === "ended" && endsAt) return `Ended ${show(endsAt)}`;
  if (status === "scheduled") return `Starts ${show(startsAt)}${endsAt ? `, ends ${show(endsAt)}` : ""}`;
  return endsAt ? `Ends ${show(endsAt)}` : "On until it is ended";
}

/** What happened with the message to customers, or null when the store didn't want one. */
export function saleNewsText({news, newsSentTo}: Pick<StoreSale, "news" | "newsSentTo">): string | null {
  switch (news) {
    case "waiting": return "Customers nearby get one message after it starts";
    case "sent": return `${newsSentTo.toLocaleString("en-US")} ${newsSentTo === 1 ? "customer" : "customers"} nearby got a message`;
    case "skipped": return `No message sent: only one goes out every ${STORE_SALE_LIMITS.newsEveryDays} days`;
    case "nobody": return "No message sent: no customer lives near enough yet";
    default: return null;
  }
}

/** What is wrong with the discount typed, or null. */
export function offerProblem(offer: SaleOffer, value: string): string | null {
  if (offer === "bogo") return null;
  const number = Number(value);
  const [least, most] = STORE_SALE_LIMITS.percentage;
  if (offer === "percent") {
    return value.trim() && Number.isInteger(number) && number >= least && number <= most ? null : `Enter a whole number from ${least} to ${most}.`;
  }
  return value.trim() && Number.isFinite(number) && Math.round(number * 100) > 0 ? null : "Enter how many dollars are taken off, like 2.50.";
}

/** What one costs in this sale. The usual price when the offer is not filled in yet. */
export function salePrice(price: number, offer: SaleOffer, value: string): number {
  if (offer === "bogo" || offerProblem(offer, value)) return price;
  return promotionService.getDiscountedPrice(price, {
    id: "", title: "", description: "", imageUrl: "", type: "discount",
    ...(offer === "percent" ? {discountPercentage: Number(value)} : {discountAmount: Number(value)}),
  });
}

/** A chosen product that costs no more than the dollars taken off. */
export const tooCheapFor = (products: StoreSaleProduct[], offer: SaleOffer, value: string) =>
  offer === "dollars" && !offerProblem(offer, value) ? products.find(({price}) => salePrice(price, offer, value) >= price) : undefined;
