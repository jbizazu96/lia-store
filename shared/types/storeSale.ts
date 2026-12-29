/*
 * A store's promotion on its own products, which the store pays for. The
 * server copies it to each product as `promotion`, so the product's price
 * changes at the sale's dates (functions/src/services/storeSales.ts).
 */

export type StoreSaleType = "discount" | "bogo";
export type StoreSaleStatus = "live" | "scheduled" | "ended" | "stopped";

/*
 * Telling customers nearby that it started: "waiting" for the start, "sent",
 * "skipped" because the store's last message is less than a week old,
 * "nobody" lives near enough, or "off" because the store chose so.
 */
export type StoreSaleNews = "waiting" | "sent" | "skipped" | "nobody" | "off";

export interface StoreSale {
  id: string;
  name: string;
  type: StoreSaleType;
  discountPercentage: number | null;
  discountAmount: number | null;
  productIds: string[];
  startsAt: string;
  /* Null means until the store ends it. */
  endsAt: string | null;
  /* When LIA turned it off. */
  stoppedAt: string | null;
  news: StoreSaleNews;
  newsSentTo: number;
}

export interface StoreSaleProduct {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  /* The other running or coming sale it is in. A product has one at a time. */
  saleId: string | null;
}

/* What a store or admin page shows of a sale. */
export interface AdminStoreSale extends StoreSale {
  storeId: string;
  storeName: string;
  /* The first few. */
  productNames: string[];
}

export const STORE_SALE_LIMITS = {
  name: 60,
  products: 300,
  percentage: [5, 90],
  /* Days between two messages to customers from one store. */
  newsEveryDays: 7,
} as const;

export function storeSaleStatus(sale: Pick<StoreSale, "startsAt" | "endsAt" | "stoppedAt">, now = Date.now()): StoreSaleStatus {
  if (sale.stoppedAt) return "stopped";
  if (sale.endsAt && Date.parse(sale.endsAt) <= now) return "ended";
  return Date.parse(sale.startsAt) > now ? "scheduled" : "live";
}
