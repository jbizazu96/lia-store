import {promotionService} from "@shared/product/promotionService";
import type {Product} from "@shared/types/product";
import type {StoreCategory} from "@/services/catalog";
import {isPurchasable} from "@/utils/cart";
import {mixedProducts} from "@/utils/home";

const ROW_LENGTH = 12;
/* One product alone doesn't make a row. */
const SHORTEST_ROW = 2;

export interface SuggestionRow {
  id: string;
  title: string;
  products: Product[];
  /* The category that "See all" opens. Without it, the store. */
  category?: {id: string; name: string};
}

/*
 * Up to three rows below a product, from the same store because an order can
 * only come from one: its category, what is on sale, then a bit of
 * everything. The store's fullest categories fill in for a missing row. No
 * product comes twice, and nothing that is sold out.
 */
export function suggestionRows(product: Pick<Product, "id" | "category">, categories: StoreCategory[]): SuggestionRow[] {
  const used = new Set([product.id]);
  const rows: SuggestionRow[] = [];
  const add = (row: SuggestionRow) => {
    const products = [...new Map(row.products.map((item) => [item.id, item])).values()]
      .filter((item) => !used.has(item.id) && isPurchasable(item))
      .slice(0, ROW_LENGTH);
    if (products.length < SHORTEST_ROW) return;
    products.forEach(({id}) => used.add(id));
    rows.push({...row, products});
  };

  const own = categories.find(({id, products}) => id === product.category || products.some((item) => item.id === product.id));
  if (own) add({id: "category", title: `More in ${own.name}`, products: own.products, category: own});
  add({
    id: "sale",
    title: "On sale at this store",
    products: categories.flatMap(({products}) => products).filter(({price, promotion}) => promotionService.getDiscountedPrice(price, promotion) < price),
  });
  const others = categories.filter((category) => category !== own).sort((first, second) => second.productCount - first.productCount);
  for (const category of others) {
    if (rows.length >= 2) break;
    add({id: category.id, title: category.name, products: category.products, category});
  }
  add({id: "store", title: "More from this store", products: mixedProducts(categories)});
  return rows;
}
