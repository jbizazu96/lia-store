import type {CartItem} from "../types/cart";
import type {OrderItem} from "../types/order";

/*
 * What a line costs. With "Buy 1, get 1 free", every second one of the line
 * is free; a restaurant's extras are still paid on each. Checkout counts the
 * same way (functions/src/payment/pricing/productSale.ts; a test compares).
 */

type PricedLine = Pick<CartItem, "price" | "quantity" | "buyOneGetOne"> & {choices?: Array<{price: number}>};

const cents = (dollars: number) => Math.round(dollars * 100);

export function freeQuantity({quantity, buyOneGetOne}: Pick<CartItem, "quantity" | "buyOneGetOne">): number {
  return buyOneGetOne ? Math.floor(quantity / 2) : 0;
}

/* One more costs nothing: the paid one is in the cart, its free one isn't yet. */
export function nextIsFree(line: Pick<CartItem, "quantity" | "buyOneGetOne" | "stock">): boolean {
  return line.buyOneGetOne === true
    && line.quantity % 2 === 1
    && line.quantity < Math.min(line.stock ?? 99, 99);
}

export function lineTotalCents(line: PricedLine): number {
  const extras = (line.choices ?? []).reduce((total, choice) => total + cents(choice.price), 0);
  return cents(line.price) * line.quantity - Math.max(cents(line.price) - extras, 0) * freeQuantity(line);
}

export const lineTotal = (line: PricedLine): number => lineTotalCents(line) / 100;

/* The line at its usual price, before any sale. */
export function usualLineTotalCents(line: PricedLine & {originalPrice?: number}): number {
  return Math.max(cents(line.originalPrice ?? 0), cents(line.price)) * line.quantity;
}

/* What was charged for an ordered line. Old orders didn't save it. */
export function orderLineTotal(item: Pick<OrderItem, "price" | "quantity" | "lineTotalAmount">): number {
  return typeof item.lineTotalAmount === "number"
    ? item.lineTotalAmount / 100
    : (item.price || 0) * item.quantity;
}
