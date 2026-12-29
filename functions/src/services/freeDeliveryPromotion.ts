import {getFirestore} from "firebase-admin/firestore";
import {freeDeliveryAmount} from "../common/promotionOffer";
import {isFirstOrder} from "../payment/checkout/firstOrderDelivery";

const words = (value: unknown) => typeof value === "string" ? value : "";

/* Until an admin chooses, a promotion about the first order is only for customers without one. */
export function isFirstOrderOnly(promotion: Record<string, unknown>): boolean {
  return typeof promotion.firstOrderOnly === "boolean"
    ? promotion.firstOrderOnly
    : /\bfirst[ -]order/i.test(words(promotion.title));
}

/* The order amount a promotion gives free delivery from. Null means it is only a message. */
export function freeDeliveryFromCents(promotion: Record<string, unknown>): number | null {
  const saved = promotion.freeDeliveryFromCents;
  if (saved === null || typeof saved === "number") return saved;
  return freeDeliveryAmount(`${words(promotion.title)}. ${words(promotion.subtitle)}`);
}

export function isShowing(promotion: Record<string, unknown>, now = Date.now()): boolean {
  return promotion.isActive === true
    && (!promotion.startsAt || Date.parse(words(promotion.startsAt)) <= now)
    && (!promotion.endsAt || Date.parse(words(promotion.endsAt)) > now);
}

/*
 * While a free delivery promotion shows, its amount replaces the usual one,
 * higher or lower, so customers are charged what they read. With several,
 * the lowest counts.
 */
export async function promotedFreeDelivery(uid: string | undefined): Promise<{freeDeliveryMinimumCents?: number}> {
  const active = await getFirestore("default").collection("homePromotions").where("isActive", "==", true).get();
  const offers = active.docs.map((promotion) => promotion.data())
    .filter((promotion) => isShowing(promotion) && freeDeliveryFromCents(promotion) !== null);
  const newCustomer = !uid || !offers.some(isFirstOrderOnly) || await isFirstOrder(uid);
  const amounts = offers.filter((promotion) => newCustomer || !isFirstOrderOnly(promotion))
    .map((promotion) => freeDeliveryFromCents(promotion) ?? 0);
  return amounts.length ? {freeDeliveryMinimumCents: Math.min(...amounts)} : {};
}
