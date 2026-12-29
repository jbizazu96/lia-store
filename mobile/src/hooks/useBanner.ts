import {resolveStoreKind} from "@shared/config/storeKinds";
import {getProductImageUrl} from "@shared/product/productImageSelector";
import {promotionService} from "@shared/product/promotionService";
import {getStoreStatus} from "@shared/store/storeSchedule";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatProductName} from "@shared/utils/productDisplay";
import {useMemo} from "react";
import type {Slide} from "@/components/Banner";
import {storePicks, type StoreCatalog} from "@/utils/home";

/* Another order each time the app starts. */
const SEED = String(Math.random());

function storeSlides(catalogs: StoreCatalog[]): Slide[][] {
  return storePicks(catalogs, SEED).map(({store, products}) => {
    const {isOpen} = getStoreStatus(store.schedule, store.isOpen);
    return products.map((product) => ({
      id: store.id,
      title: formatProductName(product.name),
      subtitle: store.name,
      price: formatMoney(promotionService.getDiscountedPrice(product.price, product.promotion)),
      action: isOpen ? "Order now" : "Take a look",
      target: {pathname: "/product/[productId]", params: {productId: product.id}},
      imageUrl: getProductImageUrl(product, "details"),
      isDish: resolveStoreKind(store.storeKind) === "restaurant",
    }));
  });
}

/* With only one store, its products take turns instead. */
function spread(slides: Slide[][]): Slide[][] {
  return slides.length === 1
    ? slides[0].slice(0, 6).map((slide, index) => [{...slide, id: `${slide.id}-${index}`}])
    : slides;
}

/*
 * The card at the top of Home: the nearest stores the admin shows there, with
 * their products in turn. Undefined while loading.
 */
export function useBanner(catalogs: StoreCatalog[] | undefined, hiddenStoreIds: string[] | undefined, most: number): Slide[][] | undefined {
  return useMemo(
    () => catalogs && hiddenStoreIds
      ? spread(storeSlides(catalogs.filter(({store}) => !hiddenStoreIds.includes(store.id))).slice(0, most))
      : undefined,
    [catalogs, hiddenStoreIds, most],
  );
}
