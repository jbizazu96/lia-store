import type {Product} from "../types/product";

const MOST_ORDERED = 8;

export interface MenuPart {
  id: "featured" | "most-ordered" | "build-your-own" | "all";
  title: string;
  dishes: Product[];
  /* One row to swipe; only "All items" is a grid. */
  row: boolean;
}

/*
 * A restaurant has a menu, not LIA's categories (the owner's choice). Until
 * restaurants can make parts of their own, these come from the dishes: what
 * the restaurant features, real sales, and dishes with something to choose.
 * A part with the whole menu in it says nothing, so it is left out.
 */
export function restaurantMenu(dishes: Product[]): MenuPart[] {
  const ready = dishes.filter(({stock}) => stock > 0);
  const ordered = ready
    .filter(({soldCount}) => (soldCount ?? 0) > 0)
    .sort((first, second) => (second.soldCount ?? 0) - (first.soldCount ?? 0))
    .slice(0, MOST_ORDERED);
  const parts: MenuPart[] = [
    {id: "featured", title: "Featured", dishes: ready.filter(({featured}) => featured), row: true},
    {id: "most-ordered", title: "Most ordered", dishes: ordered.length > 1 ? ordered : [], row: true},
    {id: "build-your-own", title: "Build your own", dishes: ready.filter(({hasChoices}) => hasChoices), row: true},
  ];
  return [
    ...parts.filter((part) => part.dishes.length > 0 && part.dishes.length < dishes.length),
    ...(dishes.length ? [{id: "all" as const, title: "All items", dishes, row: false}] : []),
  ];
}
