import {functions} from "@/lib/firebase";
import {httpsCallable} from "@/lib/serverFunctions";
import {lastStoreData, loadStoreData} from "@/services/store/storeData";
import type {AdminStoreSale, StoreSale, StoreSaleProduct} from "@/types/storeSale";
import type {SaleInput} from "@/utils/storeSales";

async function call<T>(name: string, data?: unknown): Promise<T> {
  return (await httpsCallable<unknown, T>(functions, name)(data)).data;
}

export interface StoreSalesPage {
  sales: StoreSale[];
  loadedAt: number;
}

export interface StoreSaleChoices extends StoreSalesPage {
  products: StoreSaleProduct[];
  categories: Array<{id: string; name: string}>;
}

/** The store's own sales. */
export const getStoreSales = (): Promise<StoreSalesPage> =>
  loadStoreData("sales", async () => ({...await call<StoreSalesPage>("getStoreSales"), loadedAt: Date.now()}));

/** The sales as the page showed them last, with what is on or over by now. */
export function lastStoreSales(): StoreSalesPage | null {
  const last = lastStoreData<StoreSalesPage>("sales");
  return last && {...last, loadedAt: Date.now()};
}

/** The same, with every product to choose from. */
export const getStoreSaleChoices = async (): Promise<StoreSaleChoices> =>
  ({...await call<StoreSaleChoices>("getStoreSales", {products: true}), loadedAt: Date.now()});

/** `leftOut` counts the products that stayed in another sale. */
export const saveStoreSale = (id: string | null, sale: SaleInput) =>
  call<{id: string; leftOut: number}>("saveStoreSale", {id, sale});

export const endStoreSale = (id: string) => call<{success: true}>("endStoreSale", {id});

/** A page of every store's sales, for administrators. `saleId` comes first. */
export const getAdminStoreSales = (input: {search?: string; status?: string; saleId?: string; cursor?: string}) =>
  call<{sales: AdminStoreSale[]; nextCursor: string | null}>("getAdminStoreSales", input);

export const setAdminStoreSale = (id: string, on: boolean) => call<{success: true}>("setAdminStoreSale", {id, on});
