import {resolveStoreKind} from "@shared/config/storeKinds";
import {getProductImageUrl} from "@shared/product/productImageSelector";
import {promotionService} from "@shared/product/promotionService";
import {getStoreStatus} from "@shared/store/storeSchedule";
import type {HomePromotion} from "@shared/types/homePromotion";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatProductName} from "@shared/utils/productDisplay";
import {useMemo} from "react";
import type {Slide} from "@/components/Banner";
import {useLoad} from "@/hooks/useLoad";
import {getHomePromotions, getProduct} from "@/services/catalog";
import {storePicks, type StoreCatalog} from "@/utils/home";
import {linkTarget} from "@/utils/links";

/* Promotions have no picture of their own; borrow the product's. */
async function promotionSlide(promotion: HomePromotion): Promise<Slide> {
  const productId = promotion.targetPath?.match(/^\/product\/([\w-]+)$/)?.[1];
  const product = productId ? await getProduct(productId).catch(() => null) : null;
  return {
    id: promotion.id,
    title: promotion.title,
    subtitle: promotion.subtitle,
    action: promotion.ctaLabel,
    target: linkTarget(promotion.targetPath),
    imageUrl: product ? getProductImageUrl(product, "details") : undefined,
    isDish: product?.storeKind === "restaurant",
  };
}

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
 * The admin's promotions, then every store with the products it shows in
 * turn. Undefined while loading.
 */
export function useBanner(catalogs: StoreCatalog[] | undefined) {
  const {data, failed, reload} = useLoad("home banner", async () =>
    Promise.all((await getHomePromotions()).map(promotionSlide)));
  const slides = useMemo(
    () => catalogs && (data || failed) ? spread([...(data ?? []).map((slide) => [slide]), ...storeSlides(catalogs)]) : undefined,
    [catalogs, data, failed],
  );
  return {slides, reload};
}
