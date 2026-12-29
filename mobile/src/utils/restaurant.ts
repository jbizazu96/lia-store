import type {Product} from "@shared/types/product";
import type {StoreCategory} from "@/services/catalog";

const MOST_ORDERED = 8;

export interface MenuSection {
  id: string;
  title: string;
  products: Product[];
  /* The category to open for the rest of its dishes. */
  more?: {categoryId: string; count: number};
  /* One row to swipe instead of a grid. */
  rail?: boolean;
}

/*
 * A restaurant's menu: what is on sale, what it features, what is ordered most, then its
 * categories. We only get a sample of a large category, and can't say what is
 * ordered most without seeing every dish, so that part is then left out.
 */
export function menuSections(categories: StoreCategory[], onSale: Product[] = []): MenuSection[] {
  const dishes = [...new Map(categories.flatMap(({products}) =>
    products.map((product) => [product.id, product] as const))).values()];
  const complete = categories.every(({products, productCount}) => products.length >= productCount);
  const ordered = dishes
    .filter(({soldCount}) => (soldCount ?? 0) > 0)
    .sort((first, second) => (second.soldCount ?? 0) - (first.soldCount ?? 0))
    .slice(0, MOST_ORDERED);
  const featured = dishes.filter((dish) => dish.featured);
  return [
    ...(onSale.length ? [{id: "on-sale", title: "On sale", products: onSale, rail: true}] : []),
    ...(featured.length ? [{id: "featured", title: "Featured", products: featured}] : []),
    ...(complete && ordered.length > 1
      ? [{id: "most-ordered", title: "Most ordered", products: ordered, rail: true}]
      : []),
    ...categories.filter(({products}) => products.length).map(({id, name, products, productCount}) => ({
      id: `category-${id}`,
      title: name,
      products,
      ...(productCount > products.length ? {more: {categoryId: id, count: productCount}} : {}),
    })),
  ];
}
