/*
 * What a product's sale does to its price, from the saved product. Carts
 * count the same way (shared/product/promotionService.ts and lineTotal.ts;
 * a test compares them).
 */

export interface ProductSale {
  /* The price of one, in cents. */
  unitAmount: number;
  /* Every second one of a line is free. */
  buyOneGetOne: boolean;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

/* On and between its dates. A date that can't be read turns it off. */
export function isSaleOn(promotion: unknown, now = Date.now()): boolean {
  const sale = record(promotion);
  if ((sale.type !== "discount" && sale.type !== "bogo") || sale.isActive === false) return false;
  const time = (value: unknown) => typeof value === "string" ? Date.parse(value) : NaN;
  const isEmpty = (value: unknown) => value === null || value === undefined || value === "";
  return (isEmpty(sale.startsAt) || now >= time(sale.startsAt))
    && (isEmpty(sale.endsAt) || now <= time(sale.endsAt));
}

const positive = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/* The discounted price in cents. A discount as large as the price is a mistake, so it is ignored. */
export function discountedAmount(price: number, sale: {discountPercentage?: unknown; discountAmount?: unknown}): number {
  const usual = Math.round(price * 100);
  const discounted = positive(sale.discountPercentage)
    ? price * (1 - sale.discountPercentage / 100)
    : positive(sale.discountAmount) ? price - sale.discountAmount : price;
  const amount = Math.round(discounted * 100);
  return amount > 0 ? amount : usual;
}

export function productSale(price: number, promotion: unknown, now = Date.now()): ProductSale {
  const unitAmount = Math.round(price * 100);
  if (!isSaleOn(promotion, now)) return {unitAmount, buyOneGetOne: false};
  const sale = record(promotion);
  return sale.type === "bogo"
    ? {unitAmount, buyOneGetOne: true}
    : {unitAmount: discountedAmount(price, sale), buyOneGetOne: false};
}

/* The extras a customer picks are paid on each one, the free ones too. */
export function saleLine(sale: ProductSale, extraAmount: number, quantity: number) {
  const freeQuantity = sale.buyOneGetOne ? Math.floor(quantity / 2) : 0;
  return {
    freeQuantity,
    lineTotalAmount: sale.unitAmount * (quantity - freeQuantity) + extraAmount * quantity,
  };
}
