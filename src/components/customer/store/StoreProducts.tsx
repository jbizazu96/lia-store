import {DishTile, ProductTile} from "@/components/customer/ui/ProductTile";
import type {useStoreCart} from "@/hooks/useStoreCart";
import type {Product} from "@/types/product";

/** A store's products: in a row, which gives the place around them, or as a grid. */
export function StoreProducts({products, cart, inRow = false}: {products: Product[]; cart: ReturnType<typeof useStoreCart>; inRow?: boolean}) {
  const dishes = products[0]?.storeKind === "restaurant";
  const tiles = products.map((product) => dishes
    ? <DishTile key={product.id} product={product} className={inRow ? "w-[300px] shrink-0 snap-start sm:w-[340px]" : ""} />
    : <ProductTile key={product.id} product={product} quantity={cart.quantityOf(product.id)} onAdd={cart.add} onQuantity={cart.setQuantity} className={inRow ? "w-[146px] shrink-0 snap-start sm:w-[172px]" : ""} />);
  if (inRow) return tiles;
  return <div className={dishes ? "grid gap-4 md:grid-cols-2" : "grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]"}>{tiles}</div>;
}
