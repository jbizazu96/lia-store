import {promotionService} from "./promotionService";
import type {Product} from "../types/product";

const sameDay = (first: Date, second: Date) => first.toDateString() === second.toDateString();

/* When a product's sale is over, in the device's own time. Empty without a sale or an end. */
export function saleEnd(product: Pick<Product, "price" | "promotion">, now = new Date()): string {
  const endsAt = product.promotion?.endsAt;
  if (!endsAt || !promotionService.getOffer(product)) return "";
  const end = new Date(endsAt);
  const midnight = end.getHours() === 0 && end.getMinutes() === 0;
  /* A sale until midnight ends with the day before. */
  const day = midnight ? new Date(end.getTime() - 1) : end;
  const time = midnight ? "" : ` at ${end.toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"})}`;
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (sameDay(day, now)) return `Sale ends today${time}`;
  if (sameDay(day, tomorrow)) return `Sale ends tomorrow${time}`;
  return `Sale ends ${day.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", ...(day.getFullYear() === now.getFullYear() ? {} : {year: "numeric"}),
  })}`;
}
